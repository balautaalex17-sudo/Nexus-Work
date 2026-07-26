import "server-only";

import { chatJson, generationModelFor, longArticleModelFor } from "@/lib/gemini/client";
import {
  articleDeliveryProfile,
  articleGenerationKey,
  type ArticleLevelProfile,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import { articleWords, validateArticleDraft } from "@/lib/teaching/articleValidation";
import type { ArticleBlock, ArticleQuestion } from "@/lib/teaching/feedTypes";
import { learnLangName } from "@/lib/teaching/language";
import { cleanStrings } from "./bodyBlocks";
import type { LeveledBody } from "./leveling";

export const ARTICLE_GENERATION_VERSION = "article-v6-gemini-35-flash-lite";
export const NEWS_EDITION_VERSION = "news-v2-gemini-35-flash-lite";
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
  const profile = articleDeliveryProfile(source.level, source.tuning);
  if (profile.level !== "C1" && profile.level !== "C2") {
    throw new Error("LONG_FORM_REQUIRES_C1_OR_C2");
  }
  return profile;
}

function advancedTargetWords(profile: ArticleLevelProfile): number {
  // C2 sections can slightly overshoot independent word requests when they are
  // assembled. A 900-word drafting target stays safely inside the unchanged
  // 800-1,100 delivery band while reducing output and avoiding a repair pass.
  return profile.level === "C2" ? 900 : profile.targetWords;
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
  const paragraphs = normalizeParagraphs(raw.paragraphs, plan.paragraphCount);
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

function splitParagraphNearMiddle(paragraph: string): [string, string] | null {
  const midpoint = paragraph.length / 2;
  const boundaries = [
    ...paragraph.matchAll(/[.!?…]["'”’»)]?\s+/gu),
    ...paragraph.matchAll(/[,;:]["'”’»)]?\s+/gu),
  ]
    .map((match) => (match.index ?? 0) + match[0].length)
    .filter((index) => index > paragraph.length * 0.25 && index < paragraph.length * 0.75)
    .sort((a, b) => Math.abs(a - midpoint) - Math.abs(b - midpoint));
  const wordStarts = [...paragraph.matchAll(/\S+/g)].map((match) => match.index ?? 0);
  const splitAt = boundaries[0] ?? wordStarts[Math.floor(wordStarts.length / 2)];
  if (!splitAt) return null;
  const first = paragraph.slice(0, splitAt).trim();
  const second = paragraph.slice(splitAt).trim();
  return first && second ? [first, second] : null;
}

function normalizeParagraphs(rawParagraphs: unknown[], expectedCount: number): string[] {
  const paragraphs = rawParagraphs
    .flatMap((value) => String(value ?? "").split(/\r?\n\s*\r?\n/))
    .map((value) => value.trim())
    .filter(Boolean);
  if (paragraphs.length === expectedCount || expectedCount !== 2) return paragraphs;
  if (paragraphs.length === 1) {
    return splitParagraphNearMiddle(paragraphs[0]) ?? paragraphs;
  }
  if (paragraphs.length > 2) {
    const totalWords = paragraphs.reduce(
      (sum, paragraph) => sum + articleWords(paragraph).length,
      0,
    );
    let bestSplit = 1;
    let firstHalfWords = articleWords(paragraphs[0]).length;
    let smallestDifference = Math.abs(totalWords - firstHalfWords * 2);
    for (let index = 2; index < paragraphs.length; index++) {
      firstHalfWords += articleWords(paragraphs[index - 1]).length;
      const difference = Math.abs(totalWords - firstHalfWords * 2);
      if (difference < smallestDifference) {
        bestSplit = index;
        smallestDifference = difference;
      }
    }
    return [
      paragraphs.slice(0, bestSplit).join(" "),
      paragraphs.slice(bestSplit).join(" "),
    ];
  }
  return paragraphs;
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
