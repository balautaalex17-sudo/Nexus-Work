import { z } from "zod";

export const ARTICLE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type ArticleLevel = (typeof ARTICLE_LEVELS)[number];

export const articleLevelSchema = z.enum(ARTICLE_LEVELS);
export const articleTuningSchema = z
  .object({
    length: z.number().int().min(-2).max(2).optional(),
    difficulty: z.number().int().min(-2).max(2).optional(),
  })
  .strict();

export type ArticleTuning = { length: number; difficulty: number };
export type ArticleFeedbackKind = "too_short" | "too_long" | "too_easy" | "too_difficult";

export const articleFeedbackSchema = z.enum([
  "too_short",
  "too_long",
  "too_easy",
  "too_difficult",
]);

export interface BaseArticleLevelProfile {
  level: ArticleLevel;
  minWords: number;
  maxWords: number;
  vocabulary: string;
  grammar: string;
  idioms: string;
  topicDepth: string;
  inference: string;
  questions: string;
  structure: string;
  minParagraphs: number;
  minHeadings: number;
  questionCount: number;
  sentenceWords: { min: number; max: number };
}

export interface ArticleLevelProfile extends BaseArticleLevelProfile {
  targetWords: number;
  maxTokens: number;
  tuning: ArticleTuning;
  cacheKey: string;
  difficultyModifier: string;
}

// One source of truth for every article-generation dimension. Word bands are
// deliberately approximate: feedback shifts them in small 8% steps while the
// CEFR profile continues to control linguistic difficulty independently.
export const ARTICLE_LEVEL_PROFILES: Record<ArticleLevel, BaseArticleLevelProfile> = {
  A1: {
    level: "A1",
    minWords: 200,
    maxWords: 350,
    vocabulary: "high-frequency, concrete words; explain any necessary unfamiliar word immediately in simple language",
    grammar: "mostly short simple clauses in the present and simple past, with explicit subjects and basic connectors",
    idioms: "avoid opaque idioms; use only transparent everyday expressions whose meaning is clear from context",
    topicDepth: "concrete people, places, actions, and immediate consequences; give generous context",
    inference: "almost none; important answers should be stated clearly and close together",
    questions: "exactly two literal retrieval questions and one very simple stated cause-and-effect question",
    structure: "a clear opening, 3-5 short paragraphs, concrete examples, and a brief complete ending; no headings are required",
    minParagraphs: 3,
    minHeadings: 0,
    questionCount: 3,
    sentenceWords: { min: 5, max: 15 },
  },
  A2: {
    level: "A2",
    minWords: 350,
    maxWords: 550,
    vocabulary: "common everyday vocabulary with a small amount of useful topic vocabulary explained through context",
    grammar: "simple and compound sentences, common past and future forms, comparatives, and basic relative clauses",
    idioms: "a few common natural expressions, always transparent from context",
    topicDepth: "concrete events with reasons, examples, and practical consequences",
    inference: "light inference from an explicit sequence, reason, or comparison",
    questions: "exactly two direct comprehension questions and one question connecting two nearby explicit ideas",
    structure: "a clear opening, 4-6 short paragraphs, one useful example or contrast, and a concise conclusion",
    minParagraphs: 4,
    minHeadings: 0,
    questionCount: 3,
    sentenceWords: { min: 7, max: 18 },
  },
  B1: {
    level: "B1",
    minWords: 550,
    maxWords: 800,
    vocabulary: "broad familiar vocabulary plus well-supported topic terms and natural collocations",
    grammar: "varied simple and complex sentences, relative clauses, conditionals, passive forms, and clear discourse markers",
    idioms: "occasional common idioms and phrasal expressions that remain recoverable from context",
    topicDepth: "explain causes, effects, examples, and more than one viewpoint without becoming highly abstract",
    inference: "some inference about motives, consequences, and the relationship between sections",
    questions: "exactly one detail question, one main-idea question, one reference or relationship question, and one supported inference",
    structure: "a hook, 2-3 titled sections, concrete examples or explanations, one contrast, and a complete conclusion",
    minParagraphs: 6,
    minHeadings: 2,
    questionCount: 4,
    sentenceWords: { min: 9, max: 23 },
  },
  B2: {
    level: "B2",
    minWords: 800,
    maxWords: 1200,
    vocabulary: "a wide and precise range with topic-specific terms, nuanced collocations, and controlled synonymy",
    grammar: "varied complex sentences, subordination, participle clauses, mixed discourse patterns, and confident cohesion",
    idioms: "natural idioms and figurative expressions used selectively and made understandable by context",
    topicDepth: "develop implications, trade-offs, contrasting perspectives, and wider significance",
    inference: "regular inference about stance, unstated consequences, and links across sections",
    questions: "four distinct questions covering detail, cross-section synthesis, writer purpose, and evidence-based implication",
    structure: "a strong opening, 3-4 titled sections, examples and contrasting ideas, and a reasoned conclusion",
    minParagraphs: 8,
    minHeadings: 3,
    questionCount: 4,
    sentenceWords: { min: 11, max: 28 },
  },
  C1: {
    level: "C1",
    minWords: 1200,
    maxWords: 1700,
    vocabulary: "rich, precise, and flexible vocabulary including abstract terminology, nuanced collocations, and register control",
    grammar: "dense but readable syntax with varied subordination, inversion where natural, ellipsis, and sophisticated cohesion",
    idioms: "idiomatic and natural expression, including restrained metaphor and register-sensitive phrasing",
    topicDepth: "analyse assumptions, systems, tensions, consequences, and competing interpretations in depth",
    inference: "substantial inference about stance, framing, implications, and ideas distributed across the text",
    questions: "exactly five questions covering synthesis, attitude, rhetorical purpose, implication, and close evidence-based interpretation",
    structure: "a compelling thesis-led opening, 4-6 meaningful titled sections, cases and counterpoints, and a nuanced conclusion",
    minParagraphs: 10,
    minHeadings: 4,
    questionCount: 5,
    sentenceWords: { min: 14, max: 34 },
  },
  C2: {
    level: "C2",
    minWords: 1600,
    maxWords: 2200,
    vocabulary: "highly precise, wide-ranging, idiomatic vocabulary with subtle connotation, register shifts, and economical reformulation",
    grammar: "full syntactic flexibility, including layered subordination and rhetorical variation, while remaining lucid",
    idioms: "confident idiomatic, figurative, and allusive expression used naturally rather than decoratively",
    topicDepth: "interrogate premises, ambiguity, long-range consequences, counterarguments, and abstract conceptual connections",
    inference: "demand sustained inference about irony, qualification, unstated assumptions, structure, and cross-text implications",
    questions: "exactly six questions covering multi-section synthesis, subtle stance, rhetoric, ambiguity, evaluation, and defensible high-level inference",
    structure: "a precise thesis-led opening, 5-7 substantial titled sections, layered examples and counterarguments, and a synthesising conclusion",
    minParagraphs: 12,
    minHeadings: 5,
    questionCount: 6,
    sentenceWords: { min: 16, max: 38 },
  },
};

export const DEFAULT_ARTICLE_TUNING: ArticleTuning = { length: 0, difficulty: 0 };

function clampAdjustment(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? Math.max(-2, Math.min(2, Math.round(number))) : 0;
}

export function normalizeArticleLevel(value: unknown, fallback: ArticleLevel = "B1"): ArticleLevel {
  return articleLevelSchema.safeParse(value).success ? (value as ArticleLevel) : fallback;
}

export function normalizeArticleTuning(value: unknown): ArticleTuning {
  if (!value || typeof value !== "object") return { ...DEFAULT_ARTICLE_TUNING };
  const tuning = value as { length?: unknown; difficulty?: unknown };
  return {
    length: clampAdjustment(tuning.length),
    difficulty: clampAdjustment(tuning.difficulty),
  };
}

export function levelForLanguage(
  language: string,
  levels: unknown,
  legacyLevel: unknown,
): ArticleLevel {
  const map = levels && typeof levels === "object" ? (levels as Record<string, unknown>) : {};
  return normalizeArticleLevel(map[language], normalizeArticleLevel(legacyLevel));
}

/** Preserve an older account's global level under its active target language
 * before another language becomes active. This lazily migrates without a DB job. */
export function preserveLegacyLanguageLevel(
  language: string,
  levels: unknown,
  legacyLevel: unknown,
): Record<string, unknown> {
  const map =
    levels && typeof levels === "object" ? { ...(levels as Record<string, unknown>) } : {};
  if (!articleLevelSchema.safeParse(map[language]).success) {
    map[language] = normalizeArticleLevel(legacyLevel);
  }
  return map;
}

export function tuningForLanguage(language: string, tuningByLanguage: unknown): ArticleTuning {
  const map =
    tuningByLanguage && typeof tuningByLanguage === "object"
      ? (tuningByLanguage as Record<string, unknown>)
      : {};
  return normalizeArticleTuning(map[language]);
}

export function applyArticleFeedback(
  current: ArticleTuning,
  feedback: ArticleFeedbackKind,
): ArticleTuning {
  const next = normalizeArticleTuning(current);
  if (feedback === "too_short") next.length = clampAdjustment(next.length + 1);
  if (feedback === "too_long") next.length = clampAdjustment(next.length - 1);
  if (feedback === "too_easy") next.difficulty = clampAdjustment(next.difficulty + 1);
  if (feedback === "too_difficult") next.difficulty = clampAdjustment(next.difficulty - 1);
  return next;
}

function difficultyModifier(difficulty: number): string {
  if (difficulty <= -2) {
    return "Use the most supported edge of this CEFR level: shorter syntax, more explicit links, definitions in context, and extra scaffolding. Keep the word target unchanged.";
  }
  if (difficulty === -1) {
    return "Make the language slightly more accessible within this CEFR level by simplifying syntax and adding context. Keep the word target unchanged.";
  }
  if (difficulty === 1) {
    return "Use the upper edge of this CEFR level: greater lexical variety, denser cohesion, and more inference. Keep the word target unchanged.";
  }
  if (difficulty >= 2) {
    return "Use the most demanding edge of this CEFR level without crossing into unnatural obscurity: nuanced vocabulary, flexible syntax, idiomatic phrasing, and sustained inference. Keep the word target unchanged.";
  }
  return "Use the centre of this CEFR level. Do not make the language easier or harder merely to hit the word target.";
}

export function articleLevelProfile(
  levelInput: unknown,
  tuningInput: unknown = DEFAULT_ARTICLE_TUNING,
): ArticleLevelProfile {
  const level = normalizeArticleLevel(levelInput);
  const base = ARTICLE_LEVEL_PROFILES[level];
  const tuning = normalizeArticleTuning(tuningInput);
  const lengthFactor = 1 + tuning.length * 0.08;
  const minWords = Math.round(base.minWords * lengthFactor);
  const maxWords = Math.round(base.maxWords * lengthFactor);
  const targetWords = Math.round(((minWords + maxWords) / 2) / 10) * 10;
  return {
    ...base,
    minWords,
    maxWords,
    targetWords,
    // Non-English text, JSON escaping, headings, and questions need more
    // output headroom than an English prose-only word-to-token estimate.
    maxTokens: Math.max(1600, Math.ceil(maxWords * 2.5 + 1200)),
    tuning,
    cacheKey: `article-v2:${level}:l${tuning.length}:d${tuning.difficulty}`,
    difficultyModifier: difficultyModifier(tuning.difficulty),
  };
}

/**
 * The profile used for the article a learner actually opens. C1/C2 retain their
 * CEFR language difficulty while using the shorter, fast-generation word bands.
 * Keep ARTICLE_GENERATION_VERSION in news/generation.ts in sync when these bands
 * change so an older cached body is never mistaken for the current format.
 */
export function articleDeliveryProfile(
  levelInput: unknown,
  tuningInput: unknown = DEFAULT_ARTICLE_TUNING,
): ArticleLevelProfile {
  const base = articleLevelProfile(levelInput, tuningInput);
  if (base.level !== "C1" && base.level !== "C2") return base;

  const fast =
    base.level === "C1"
      ? { minWords: 700, maxWords: 950, targetWords: 820, minParagraphs: 6, minHeadings: 3 }
      : { minWords: 800, maxWords: 1_100, targetWords: 950, minParagraphs: 8, minHeadings: 4 };

  return {
    ...base,
    ...fast,
    maxTokens: Math.ceil(fast.maxWords * 2.5 + 600),
  };
}

export function articleGenerationKey(
  language: string,
  level: unknown,
  tuning: unknown = DEFAULT_ARTICLE_TUNING,
): string {
  return `${language}:${articleLevelProfile(level, tuning).cacheKey}`;
}

export function estimateArticleMinutes(words: number): number {
  if (!Number.isFinite(words) || words <= 0) return 1;
  return Math.max(1, Math.min(20, Math.round(words / 170)));
}
