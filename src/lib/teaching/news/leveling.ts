import "server-only";

import { chatJson } from "@/lib/gemini/client";
import type { ArticleBlock, ArticleQuestion } from "@/lib/teaching/feedTypes";
import {
  articleDeliveryProfile,
  articleLevelProfile,
  type ArticleLevelProfile,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import { articleWords, validateArticleDraft } from "@/lib/teaching/articleValidation";
import { blocksToParagraphs, cleanStrings, normalizeBlocks } from "./bodyBlocks";
import type { RawNewsItem } from "./provider";

// AI leveling writes an original retelling from publisher facts. Headlines are
// leveled in one batched call; bodies are generated, validated, and cached on
// first open. Every CEFR dimension comes from articleProfiles.ts.

function compactGuidance(profile: ArticleLevelProfile): string {
  return `Vocabulary: ${profile.vocabulary}. Grammar: ${profile.grammar}. Idioms: ${profile.idioms}.`;
}

export interface LeveledHeadline {
  headline: string;
  /** 0..1 interestingness (specific + substantive + fresh; anti-sensational). */
  interest: number;
}

function clamp01(n: unknown): number {
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x)) return 0.5;
  return Math.min(1, Math.max(0, x));
}

/** Level a headline batch and score interest in one call. */
export async function levelHeadlines(
  items: RawNewsItem[],
  level: string,
  language = "English",
  model?: string,
  tuning?: ArticleTuning,
): Promise<LeveledHeadline[]> {
  if (items.length === 0) return [];
  const profile = articleLevelProfile(level, tuning);
  const list = items
    .map(
      (item, index) =>
        `${index + 1}. ${item.title}${item.description ? `\n   (summary: ${item.description.slice(0, 200)})` : ""}`,
    )
    .join("\n");
  const prompt = `For each news item below: (1) rewrite the HEADLINE in clear ${language} at CEFR level ${profile.level} (${compactGuidance(profile)}), and (2) rate how INTERESTING and worth-reading the story is for a curious learner.

HEADLINE rules: KEEP the single most interesting concrete detail: the name, place, number, or surprising fact that makes the story worth reading. Simplify the WORDS to the level, but never flatten a headline into something generic. Keep the claim exactly as strong as the original; never sensationalize and never add facts.

INTEREST score (0.0-1.0) uses specificity, substance, and freshness. Sensational or overstated framing is a strong negative signal.

Return JSON exactly: {"items":[{"headline":"...","interest":0.0}]} with exactly ${items.length} entries in input order.\n\n${list}`;

  try {
    const out = await chatJson<{ items?: { headline?: string; interest?: number }[] }>({
      prompt,
      model,
      temperature: 0.4,
      maxTokens: 1200,
    });
    if (Array.isArray(out.items) && out.items.length === items.length) {
      return out.items.map((value, index) => ({
        headline: String(value?.headline ?? items[index].title).trim() || items[index].title,
        interest: clamp01(value?.interest),
      }));
    }
  } catch (error) {
    console.error("[leveling] levelHeadlines failed", error);
  }
  return items.map((item) => ({ headline: item.title, interest: 0.5 }));
}

export interface LeveledBody {
  title: string;
  /** Canonical flat text used by gloss, harvest, and conversation flows. */
  paragraphs: string[];
  /** Structured layout blocks used by the reader. */
  blocks?: ArticleBlock[];
  keyPoints?: string[];
  tags?: string[];
  questions?: ArticleQuestion[];
}

interface ArticleGenerationOptions {
  tuning?: ArticleTuning;
  /** Transient publisher context fetched on first open; never persisted. */
  sourceContext?: string | null;
}

interface RawLeveledBody {
  title?: string;
  blocks?: unknown;
  paragraphs?: string[];
  keyPoints?: unknown;
  tags?: unknown;
  questions?: unknown;
}

function normalizeQuestions(raw: unknown, max: number): ArticleQuestion[] {
  if (!Array.isArray(raw)) return [];
  const questions: ArticleQuestion[] = [];
  const seen = new Set<string>();
  for (const value of raw) {
    if (!value || typeof value !== "object") continue;
    const object = value as Record<string, unknown>;
    const question = String(object.question ?? "").trim();
    const answer = String(object.answer ?? "").trim();
    const key = question.toLowerCase();
    if (!question || !answer || question.length > 320 || answer.length > 700 || seen.has(key)) continue;
    seen.add(key);
    questions.push({ question, answer });
    if (questions.length >= max) break;
  }
  return questions;
}

function normalizeCandidate(
  out: RawLeveledBody,
  fallbackTitle: string,
  profile: ArticleLevelProfile,
): LeveledBody {
  let blocks = normalizeBlocks(out.blocks);
  if (blocks.length === 0 && Array.isArray(out.paragraphs)) {
    blocks = out.paragraphs
      .map((paragraph) => String(paragraph ?? "").trim())
      .filter(Boolean)
      .map((text) => ({ t: "p", text }) as ArticleBlock);
  }
  const paragraphs = blocksToParagraphs(blocks);
  if (paragraphs.length === 0) throw new Error("Leveling produced no paragraphs.");
  return {
    title: (out.title ?? fallbackTitle).trim(),
    paragraphs,
    blocks,
    keyPoints: cleanStrings(out.keyPoints, 3, 220),
    tags: cleanStrings(out.tags, 6, 40),
    questions: normalizeQuestions(out.questions, profile.questionCount),
  };
}

function generationPrompt(
  item: { title: string; description: string },
  language: string,
  profile: ArticleLevelProfile,
  sourceContext: string | null,
): string {
  const sourceLimits: Record<string, number> = {
    A1: 4_000,
    A2: 6_000,
    B1: 10_000,
    B2: 14_000,
    C1: 18_000,
    C2: 22_000,
  };
  const sourceLimit = sourceLimits[profile.level] ?? 10_000;
  const scopedContext = sourceContext?.slice(0, sourceLimit) ?? null;
  const draftMin = Math.max(profile.minWords, Math.round(profile.targetWords * 0.9));
  const draftMax = Math.min(profile.maxWords, Math.round(profile.targetWords * 1.08));
  const source = [
    `Headline: ${item.title}`,
    item.description.trim() ? `Summary: ${item.description.trim()}` : "",
    scopedContext ? `Source context (facts only; paraphrase deeply):\n${scopedContext}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  return `Write an original, complete news explainer IN ${language} for CEFR ${profile.level}.

LENGTH (independent from difficulty): the hard accepted range is ${profile.minWords}-${profile.maxWords} words of prose inside blocks. Draft between ${draftMin} and ${draftMax} words and aim near ${profile.targetWords}. Count before returning JSON. Select source details proportionate to this budget; you do not need to cover every fact. Add meaningful sections, explanations, examples, contrasting ideas, implications, and a conclusion only when the level's word budget supports them. Never pad, repeat, recap the same point in new words, or split one idea into filler paragraphs.

DIFFICULTY:
- Vocabulary: ${profile.vocabulary}.
- Grammar and sentences: ${profile.grammar}.
- Idioms and natural expression: ${profile.idioms}.
- Topic depth: ${profile.topicDepth}.
- Required inference: ${profile.inference}.
- ${profile.difficultyModifier}

STRUCTURE: ${profile.structure}. Use at least ${profile.minParagraphs} substantive "p" blocks and ${profile.minHeadings} meaningful "h2" blocks. A "ul" list is allowed only when it improves understanding. A "quote" block is allowed only for a statement explicitly present in the source material; never invent a quote.

COMPREHENSION: Write exactly ${profile.questionCount} questions in ${language}. Difficulty: ${profile.questions}. Every answer must be supported by the finished article, but advanced questions may require synthesis or inference. Questions must cover different sections.

ACCURACY: Treat the material below as the source of event-specific facts. You may add stable, non-controversial background explanations needed to understand the topic, but avoid unsupported event-specific names, numbers, dates, quotes, causes, or claims. Stay neutral and preserve uncertainty. Do not copy source sentences.

JSON SAFETY: Do not use quotation-mark characters inside any user-facing string. Write names and cited phrases without quotation marks.
Return JSON exactly: {"title":"...","blocks":[{"t":"p","text":"..."},{"t":"h2","text":"..."},{"t":"ul","items":["..."]},{"t":"quote","text":"...","by":"..."}],"keyPoints":["...","...","..."],"tags":["..."],"questions":[{"question":"...","answer":"..."}]}. All user-facing strings must be in ${language}.

SOURCE MATERIAL:\n${source}`;
}

function repairPrompt(
  previous: LeveledBody,
  issues: string[],
  language: string,
  profile: ArticleLevelProfile,
): string {
  const paragraphCounts: Record<string, number> = {
    A1: 4,
    A2: 5,
    B1: 7,
    B2: 9,
    C1: 12,
    C2: 14,
  };
  const paragraphCount = paragraphCounts[profile.level] ?? profile.minParagraphs;
  const previousWords = articleWords(previous.paragraphs.join(" ")).length;
  const correctionRatio = Math.max(0.62, Math.min(1.3, profile.targetWords / previousWords));
  const paragraphTarget = Math.max(
    32,
    Math.floor(
      ((profile.targetWords - profile.minHeadings * 5) / paragraphCount) * correctionRatio,
    ),
  );
  const paragraphMin = Math.max(24, Math.round(paragraphTarget * 0.85));
  const paragraphMax = paragraphTarget;

  return `Repair this ${language} CEFR ${profile.level} article. Return a complete replacement, not commentary.

FAILURES TO CORRECT:
- ${issues.join("\n- ")}

HARD LENGTH CONTROL: the previous body had ${previousWords} words. The repaired article must contain ${profile.minWords}-${profile.maxWords} total words across headings and body, aiming near ${profile.targetWords}. Use exactly ${paragraphCount} "p" blocks, each about ${paragraphMin}-${paragraphMax} words, and exactly ${profile.minHeadings} short "h2" blocks. Use no list or quote blocks in this repair. Count all prose before returning.

DIFFICULTY: ${profile.vocabulary}. ${profile.grammar}. ${profile.idioms}. ${profile.difficultyModifier}
DEPTH AND INFERENCE: ${profile.topicDepth}. ${profile.inference}
QUESTIONS: Return exactly ${profile.questionCount}; ${profile.questions}. Write them only after finishing the repaired article. Each answer must be stated or defensibly inferable from that finished text, never from omitted source detail.

Preserve verified facts from the previous draft, but remove secondary detail when shortening. Keep a real introduction, development, and substantive conclusion. Do not repeat ideas or add filler. Do not invent facts.

JSON SAFETY: Do not use quotation-mark characters inside any user-facing string. Write names and cited phrases without quotation marks.
Return JSON exactly: {"title":"...","blocks":[{"t":"p","text":"..."},{"t":"h2","text":"..."}],"keyPoints":["...","...","..."],"tags":["..."],"questions":[{"question":"...","answer":"..."}]}. All strings must be in ${language}.

PREVIOUS DRAFT:\n${JSON.stringify(previous)}`;
}

function auditIssueStrings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const values: string[] = [];
  for (const issue of raw) {
    if (typeof issue === "string") values.push(issue);
    else if (issue && typeof issue === "object") {
      const object = issue as Record<string, unknown>;
      const value = object.issue ?? object.message ?? object.reason;
      if (typeof value === "string") values.push(value);
    }
  }
  return cleanStrings(values, 8, 240);
}

async function repairQuestions(
  candidate: LeveledBody,
  issues: string[],
  language: string,
  profile: ArticleLevelProfile,
  model?: string,
): Promise<LeveledBody> {
  const out = await chatJson<{ questions?: unknown }>({
    model,
    temperature: 0.15,
    maxTokens: 1200,
    timeoutMs: 45_000,
    prompt: `Replace only the comprehension questions for this ${language} CEFR ${profile.level} article. Correct these failures: ${issues.join("; ")}. Write exactly ${profile.questionCount} distinct questions following this blueprint exactly: ${profile.questions}. Every answer must be stated or defensibly inferable from the finished article itself. Do not use source facts absent from the article. Do not use quotation-mark characters inside strings. Return JSON exactly: {"questions":[{"question":"...","answer":"..."}]} with all strings in ${language}.\n\nARTICLE:\n${JSON.stringify({ title: candidate.title, blocks: candidate.blocks })}`,
  });
  return { ...candidate, questions: normalizeQuestions(out.questions, profile.questionCount) };
}

async function addMissingHeadings(
  candidate: LeveledBody,
  missingCount: number,
  language: string,
  model?: string,
): Promise<LeveledBody> {
  const blocks = candidate.blocks ?? [];
  const paragraphs = blocks.filter((block): block is Extract<ArticleBlock, { t: "p" }> => block.t === "p");
  if (missingCount <= 0 || paragraphs.length < 3) return candidate;
  const out = await chatJson<{
    headings?: Array<{ beforeParagraph?: number; text?: string }>;
  }>({
    model,
    temperature: 0.1,
    maxTokens: 600,
    timeoutMs: 45_000,
    prompt: `Add exactly ${missingCount} short, meaningful section heading${missingCount === 1 ? "" : "s"} to this ${language} article without changing its prose. Paragraph numbers are 1-based. Each heading must describe the section beginning at its paragraph and must be placed before paragraph 2 through ${paragraphs.length}. Do not reuse an existing heading. Return JSON exactly: {"headings":[{"beforeParagraph":2,"text":"..."}]} with all heading text in ${language}.\n\nARTICLE:\n${JSON.stringify(blocks)}`,
  });
  const additions = new Map<number, string>();
  for (const heading of out.headings ?? []) {
    const before = Number(heading.beforeParagraph);
    const text = String(heading.text ?? "").trim();
    if (!Number.isInteger(before) || before < 2 || before > paragraphs.length || !text || text.length > 100) continue;
    additions.set(before, text);
    if (additions.size >= missingCount) break;
  }
  if (additions.size !== missingCount) return candidate;

  let paragraphIndex = 0;
  const nextBlocks: ArticleBlock[] = [];
  for (const block of blocks) {
    if (block.t === "p") {
      paragraphIndex += 1;
      const heading = additions.get(paragraphIndex);
      if (heading && nextBlocks.at(-1)?.t !== "h2") nextBlocks.push({ t: "h2", text: heading });
    }
    nextBlocks.push(block);
  }
  return { ...candidate, blocks: nextBlocks, paragraphs: blocksToParagraphs(nextBlocks) };
}

async function linguisticIssues(
  candidate: LeveledBody,
  language: string,
  profile: ArticleLevelProfile,
  model?: string,
): Promise<string[]> {
  try {
    const out = await chatJson<{
      requestedLanguage?: boolean;
      complexityMatches?: boolean;
      complete?: boolean;
      nonRepetitive?: boolean;
      questionsGrounded?: boolean;
      questionsAtLevel?: boolean;
      issues?: unknown;
    }>({
      model,
      temperature: 0,
      maxTokens: 900,
      timeoutMs: 45_000,
      prompt: `Audit this learner article. Target language: ${language}. Target CEFR: ${profile.level}. Expected vocabulary and grammar: ${compactGuidance(profile)} Required inference and questions: ${profile.inference}; ${profile.questions}.

Check requested language, broad CEFR complexity, a complete non-padded argument, no repeated ideas, every question answerable from the article, and question difficulty matching the level. Fail only for a clear, material mismatch. An isolated necessary term that is explained in context is acceptable. Put only actual validation failures in issues, never optional improvement suggestions. Return JSON exactly: {"requestedLanguage":true,"complexityMatches":true,"complete":true,"nonRepetitive":true,"questionsGrounded":true,"questionsAtLevel":true,"issues":[]}. Return no extra keys and do not copy article or question text.

ARTICLE:\n${JSON.stringify(candidate)}`,
    });
    const issues = auditIssueStrings(out.issues);
    if (out.requestedLanguage === false) issues.push(`Article is not consistently in ${language}.`);
    if (out.complexityMatches === false) issues.push(`Linguistic complexity does not match CEFR ${profile.level}.`);
    if (out.complete === false) issues.push("Article is incomplete or lacks a meaningful conclusion.");
    if (out.nonRepetitive === false) issues.push("Article repeats or pads ideas.");
    if (out.questionsGrounded === false) issues.push("One or more questions are not grounded in the article.");
    if (out.questionsAtLevel === false) issues.push(`Questions do not match CEFR ${profile.level}.`);
    return [...new Set(issues)];
  } catch (error) {
    // Deterministic validation still enforces language signals, range,
    // structure, questions, and repetition when the audit call is unavailable.
    console.error("[leveling] linguistic validation unavailable", error);
    return [];
  }
}

function languageCode(language: string): string {
  if (language === "Spanish") return "es";
  if (language === "French") return "fr";
  if (language === "German") return "de";
  return "en";
}

async function validationIssues(
  candidate: LeveledBody,
  language: string,
  profile: ArticleLevelProfile,
  model?: string,
): Promise<string[]> {
  const local = validateArticleDraft(
    {
      title: candidate.title,
      paragraphs: candidate.paragraphs,
      blocks: candidate.blocks ?? [],
      questions: candidate.questions ?? [],
    },
    profile,
    languageCode(language),
  ).issues;
  const linguistic = await linguisticIssues(candidate, language, profile, model);
  return [...new Set([...local, ...linguistic])];
}

/** Generate, validate, and use at most two measured repair passes. */
export async function levelArticleBody(
  item: { title: string; description: string },
  level: string,
  language = "English",
  model?: string,
  options: ArticleGenerationOptions = {},
): Promise<LeveledBody> {
  const profile = articleDeliveryProfile(level, options.tuning);
  let previous: LeveledBody | null = null;
  let issues: string[] = [];
  let generationError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const out = await chatJson<RawLeveledBody>({
        prompt: previous
          ? repairPrompt(previous, issues, language, profile)
          : generationPrompt(item, language, profile, options.sourceContext ?? null),
        model,
        temperature: attempt === 0 ? 0.45 : 0.25,
        maxTokens: profile.maxTokens,
        timeoutMs: 75_000,
      });
      const candidate = normalizeCandidate(out, item.title, profile);
      issues = await validationIssues(candidate, language, profile, model);
      if (issues.length === 0) return candidate;
      previous = candidate;
    } catch (error) {
      generationError = error;
      console.error("[leveling] bounded generation attempt failed", {
        attempt: attempt + 1,
        level: profile.level,
        language,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Compose narrow corrections when the prose itself is valid: headings first,
  // then questions against the final structure. No full article regeneration.
  if (
    previous &&
    issues.length > 0 &&
    issues.every((issue) => /heading|question|answer/i.test(issue))
  ) {
    let repaired = previous;
    if (issues.some((issue) => /heading/i.test(issue))) {
      const currentHeadings = repaired.blocks?.filter((block) => block.t === "h2").length ?? 0;
      repaired = await addMissingHeadings(
        repaired,
        Math.max(0, profile.minHeadings - currentHeadings),
        language,
        model,
      );
      issues = await validationIssues(repaired, language, profile, model);
      if (issues.length === 0) return repaired;
    }
    if (issues.length > 0 && issues.every((issue) => /question|answer/i.test(issue))) {
      repaired = await repairQuestions(repaired, issues, language, profile, model);
      issues = await validationIssues(repaired, language, profile, model);
      if (issues.length === 0) return repaired;
    }
  }

  console.error("[leveling] article failed bounded validation", {
    level: profile.level,
    language,
    issues,
  });
  if (!previous && generationError) throw generationError;
  throw new Error(`Article validation failed: ${issues.join(" ")}`);
}
