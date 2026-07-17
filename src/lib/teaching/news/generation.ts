import "server-only";

import { chatJson, generationModelFor, longArticleModelFor } from "@/lib/gemini/client";
import {
  articleGenerationKey,
  articleLevelProfile,
  type ArticleLevelProfile,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import { articleWords, validateArticleDraft } from "@/lib/teaching/articleValidation";
import type { ArticleBlock, ArticleQuestion } from "@/lib/teaching/feedTypes";
import { learnLangName } from "@/lib/teaching/language";
import { cleanStrings } from "./bodyBlocks";
import type { LeveledBody } from "./leveling";

export const ARTICLE_GENERATION_VERSION = "article-v5-nitro";
export const NEWS_EDITION_VERSION = "news-v1";
export const NEWS_TIMEZONE = "Europe/Bucharest";

export interface ArticleCachePartition {
  language: string;
  level: string;
  tuning: ArticleTuning;
  editionKey: string | null;
  generationVersion?: string;
}

/** Every output-affecting input is represented, so incompatible bodies never collide. */
export function articleCacheKey(partition: ArticleCachePartition): string {
  return [
    partition.generationVersion ?? ARTICLE_GENERATION_VERSION,
    partition.editionKey ?? "legacy",
    articleGenerationKey(partition.language, partition.level, partition.tuning),
  ].join(":");
}

export function editionDate(now = new Date(), timezone = NEWS_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function newsEditionKey(now = new Date()): string {
  return `${NEWS_EDITION_VERSION}:${NEWS_TIMEZONE}:${editionDate(now)}`;
}

export interface GenerationSource {
  title: string;
  description: string;
  sourceContext: string | null;
  level: string;
  language: string;
  tuning: ArticleTuning;
  correlationId?: string;
}

function trace(source: GenerationSource, stage: string) {
  return source.correlationId ? { correlationId: source.correlationId, stage } : undefined;
}

export interface LongSectionPlan {
  heading: string;
  purpose: string;
  targetWords: number;
  paragraphCount: number;
}

export interface LongArticlePlan {
  title: string;
  thesis: string;
  terminology: string[];
  sections: LongSectionPlan[];
}

export interface GeneratedLongSection {
  heading: string;
  paragraphs: string[];
  wordCount: number;
}

function sourceMaterial(source: GenerationSource, maxChars = 12_000): string {
  return [
    `Headline: ${source.title}`,
    source.description.trim() ? `Summary: ${source.description.trim()}` : "",
    source.sourceContext?.trim()
      ? `Publisher context, facts only:\n${source.sourceContext.trim().slice(0, maxChars)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function advancedProfile(source: GenerationSource): ArticleLevelProfile {
  const base = articleLevelProfile(source.level, source.tuning);
  if (base.level !== "C1" && base.level !== "C2") {
    throw new Error("LONG_FORM_REQUIRES_C1_OR_C2");
  }
  // Cold C1/C2 is intentionally shorter than the old 11-minute profile. The
  // CEFR vocabulary, grammar, inference and question blueprint stay unchanged.
  const fast = base.level === "C1"
    ? { minWords: 700, maxWords: 950, targetWords: 820, minParagraphs: 6, minHeadings: 3 }
    : { minWords: 800, maxWords: 1_100, targetWords: 950, minParagraphs: 8, minHeadings: 4 };
  return {
    ...base,
    ...fast,
    maxTokens: Math.ceil(fast.maxWords * 2.5 + 600),
    cacheKey: `${base.cacheKey}:fast-v1`,
  };
}

function advancedTargetWords(profile: ArticleLevelProfile): number {
  return profile.targetWords;
}

const SECTION_BLUEPRINTS: Record<string, Array<{ heading: string; purpose: string }>> = {
  en: [
    { heading: "What happened", purpose: "Establish the verified event and only the background needed to understand it." },
    { heading: "Why it matters", purpose: "Analyse consequences, affected groups, and competing perspectives without repeating the opening." },
    { heading: "The deeper tension", purpose: "Interrogate assumptions, ambiguity, and the strongest counterargument." },
    { heading: "What comes next", purpose: "Synthesize implications, uncertainty, and a substantive forward-looking conclusion." },
  ],
  es: [
    { heading: "Qué ocurrió", purpose: "Establish the verified event and only the background needed to understand it." },
    { heading: "Por qué importa", purpose: "Analyse consequences, affected groups, and competing perspectives without repeating the opening." },
    { heading: "La tensión de fondo", purpose: "Interrogate assumptions, ambiguity, and the strongest counterargument." },
    { heading: "Qué puede ocurrir ahora", purpose: "Synthesize implications, uncertainty, and a substantive forward-looking conclusion." },
  ],
  fr: [
    { heading: "Ce qui s’est passé", purpose: "Establish the verified event and only the background needed to understand it." },
    { heading: "Pourquoi cela compte", purpose: "Analyse consequences, affected groups, and competing perspectives without repeating the opening." },
    { heading: "La tension de fond", purpose: "Interrogate assumptions, ambiguity, and the strongest counterargument." },
    { heading: "Et maintenant", purpose: "Synthesize implications, uncertainty, and a substantive forward-looking conclusion." },
  ],
  de: [
    { heading: "Was geschehen ist", purpose: "Establish the verified event and only the background needed to understand it." },
    { heading: "Warum es wichtig ist", purpose: "Analyse consequences, affected groups, and competing perspectives without repeating the opening." },
    { heading: "Der tiefere Konflikt", purpose: "Interrogate assumptions, ambiguity, and the strongest counterargument." },
    { heading: "Wie es weitergeht", purpose: "Synthesize implications, uncertainty, and a substantive forward-looking conclusion." },
  ],
};

/** A deterministic shared plan removes one full model round trip. */
export async function generateLongArticlePlan(
  source: GenerationSource,
): Promise<LongArticlePlan> {
  const profile = advancedProfile(source);
  const sectionCount = profile.level === "C2" ? 4 : 3;
  const targetWords = advancedTargetWords(profile);
  const blueprint = SECTION_BLUEPRINTS[source.language] ?? SECTION_BLUEPRINTS.en;
  const baseWords = Math.floor(targetWords / sectionCount);
  let wordRemainder = targetWords - baseWords * sectionCount;
  return {
    title: source.title,
    thesis: `${source.title}. ${source.description}`.trim().slice(0, 700),
    terminology: [],
    sections: blueprint.slice(0, sectionCount).map((section) => ({
      ...section,
      targetWords: baseWords + (wordRemainder-- > 0 ? 1 : 0),
      paragraphCount: 2,
    })),
  };
}

function normalizeSection(
  raw: { heading?: unknown; paragraphs?: unknown },
  plan: LongSectionPlan,
  strictBudget = true,
): GeneratedLongSection {
  if (!Array.isArray(raw.paragraphs)) throw new Error("Section paragraphs are missing.");
  const paragraphs = raw.paragraphs.map((value) => String(value ?? "").trim()).filter(Boolean);
  if (paragraphs.length !== plan.paragraphCount) {
    throw new Error(`Section needs exactly ${plan.paragraphCount} paragraphs; found ${paragraphs.length}.`);
  }
  const wordCount = articleWords(paragraphs.join(" ")).length;
  const min = Math.round(plan.targetWords * (strictBudget ? 0.92 : 0.7));
  const max = Math.round(plan.targetWords * (strictBudget ? 1.08 : 1.4));
  if (wordCount < min || wordCount > max) {
    throw new Error(`Section has ${wordCount} words; required ${min}-${max}.`);
  }
  return { heading: plan.heading, paragraphs, wordCount };
}

/** One bounded response per section prevents output-token truncation. */
export async function generateLongArticleSection(
  source: GenerationSource,
  plan: LongArticlePlan,
  sectionIndex: number,
  providerAttempt = 0,
): Promise<GeneratedLongSection> {
  const profile = advancedProfile(source);
  const section = plan.sections[sectionIndex];
  if (!section) throw new Error("Unknown article section.");
  const targetWords = section.targetWords;
  const language = learnLangName(source.language);
  const outline = plan.sections
    .map((value, index) => `${index + 1}. ${value.heading}: ${value.purpose}`)
    .join("\n");
  const minWords = Math.round(targetWords * 0.75);
  const maxWords = Math.round(targetWords * 1.25);
  const raw = await chatJson<{ heading?: unknown; paragraphs?: unknown }>({
    trace: trace(source, `section_${sectionIndex + 1}_generation`),
    model: longArticleModelFor(providerAttempt),
    temperature: providerAttempt === 0 ? 0.38 : 0.2,
    maxTokens: Math.min(1_400, Math.ceil(targetWords * 2.6 + 300)),
    timeoutMs: 8_000,
    prompt: `Write section ${sectionIndex + 1} of ${plan.sections.length} for a ${language} CEFR ${profile.level} news explainer.

SHARED THESIS: ${plan.thesis}
SHARED TERMINOLOGY: ${plan.terminology.join("; ") || "Use consistent precise terminology."}
FULL OUTLINE:\n${outline}

THIS SECTION: ${section.heading}. ${section.purpose}
Write exactly ${section.paragraphCount} substantive paragraphs and ${minWords}-${maxWords} words. Do not repeat material assigned to another section. Use an explicit transition that matches this section's position in the shared outline.

Difficulty: ${profile.vocabulary}. ${profile.grammar}. ${profile.idioms}. ${profile.difficultyModifier}
Accuracy: preserve uncertainty and use only source event facts or stable explanatory background. Do not invent quotes, names, numbers, causes, or outcomes.

SOURCE MATERIAL:\n${sourceMaterial(source, 6_000)}

Return JSON exactly: {"heading":"${section.heading.replaceAll('"', "")}","paragraphs":["..."]}. All prose must be in ${language}.`,
  });
  return normalizeSection(raw, section, false);
}

export function assembleLongArticle(
  plan: LongArticlePlan,
  sections: GeneratedLongSection[],
): LeveledBody {
  if (sections.length !== plan.sections.length) throw new Error("ARTICLE_SECTIONS_INCOMPLETE");
  const blocks: ArticleBlock[] = [];
  for (const section of sections) {
    blocks.push({ t: "h2", text: section.heading });
    for (const paragraph of section.paragraphs) blocks.push({ t: "p", text: paragraph });
  }
  return {
    title: plan.title,
    paragraphs: sections.flatMap((section) => section.paragraphs),
    blocks,
    keyPoints: [],
    tags: [],
    questions: [],
  };
}

/** Validate the publishable core. Enrichment fields are deliberately excluded. */
export async function validateLongArticleCore(
  source: GenerationSource,
  article: LeveledBody,
): Promise<{ article: LeveledBody; wordCount: number }> {
  const profile = advancedProfile(source);
  const result = validateArticleDraft(
    { ...article, blocks: article.blocks ?? [], questions: [] },
    profile,
    source.language,
  );
  const coreIssues = result.issues.filter((issue) => !/question|answer/i.test(issue));
  if (coreIssues.length > 0) throw new Error(`Core validation failed: ${coreIssues.join(" ")}`);
  return { article, wordCount: result.wordCount };
}

function normalizeQuestions(raw: unknown, count: number): ArticleQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((value) => {
      const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
      return { question: String(row.question ?? "").trim(), answer: String(row.answer ?? "").trim() };
    })
    .filter((value) => value.question && value.answer)
    .slice(0, count);
}

export async function enrichLongArticle(
  source: GenerationSource,
  article: LeveledBody,
  providerAttempt = 0,
): Promise<Pick<LeveledBody, "keyPoints" | "tags" | "questions">> {
  const profile = advancedProfile(source);
  const language = learnLangName(source.language);
  const raw = await chatJson<{
    keyPoints?: unknown;
    tags?: unknown;
    questions?: unknown;
    correctLanguage?: boolean;
    cefrAligned?: boolean;
    coherent?: boolean;
    factual?: boolean;
    repetitive?: boolean;
  }>({
    trace: trace(source, "optional_enrichment"),
    model: generationModelFor(providerAttempt),
    temperature: 0.2,
    maxTokens: 1_800,
    timeoutMs: 60_000,
    prompt: `Audit this finished ${language} CEFR ${profile.level} article, then create optional learning support. Do not alter the article. Check language, CEFR alignment, cross-section coherence, unsupported event facts, and repetition. Return exactly 3 concise key points, up to 6 tags, and exactly ${profile.questionCount} distinct comprehension questions. Question blueprint: ${profile.questions}. Every answer must be supported by the article itself.

Return JSON exactly: {"correctLanguage":true,"cefrAligned":true,"coherent":true,"factual":true,"repetitive":false,"keyPoints":["..."],"tags":["..."],"questions":[{"question":"...","answer":"..."}]}. All strings in ${language}.\n\nARTICLE:\n${JSON.stringify({ title: article.title, blocks: article.blocks })}`,
  });
  if (
    raw.correctLanguage === false ||
    raw.cefrAligned === false ||
    raw.coherent === false ||
    raw.factual === false ||
    raw.repetitive === true
  ) {
    throw new Error("Optional article audit found a quality issue.");
  }
  const questions = normalizeQuestions(raw.questions, profile.questionCount);
  if (questions.length !== profile.questionCount) {
    throw new Error(`Expected ${profile.questionCount} questions; found ${questions.length}.`);
  }
  return {
    keyPoints: cleanStrings(raw.keyPoints, 3, 220),
    tags: cleanStrings(raw.tags, 6, 40),
    questions,
  };
}
