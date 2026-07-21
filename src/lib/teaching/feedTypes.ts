import type { GrammaticalMetadata } from "@/lib/teaching/wordDetails";
import type { SrsState } from "@/lib/teaching/graph/srs";
export type { GrammaticalMetadata, PartOfSpeech, WordEntry } from "@/lib/teaching/wordDetails";

// Client-safe types shared by the feed pipeline (server) and the UI (client).
// No server imports here — both src/lib/teaching/news/feed.ts and the client
// components import these.

/** One layout block of a structured leveled article body (portal reader).
 *  The flat `paragraphs` array stays the canonical TEXT (gloss/harvest/talk
 *  seams read only that); blocks are a layout concern. */
export type ArticleBlock =
  | { t: "p"; text: string }
  | { t: "h2"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "quote"; text: string; by?: string };

/** One grounded comprehension check generated with the article. The answer is
 * hidden behind disclosure UI until the learner chooses to reveal it. */
export interface ArticleQuestion {
  question: string;
  answer: string;
}

export interface FeedArticle {
  id: string;
  title: string;
  source: string;
  level: string;
  minutes: number;
  image: string | null;
  /** Publish date from the RSS source (ISO), when the item carried one. */
  publishedAt?: string | null;
  /** Taller tile in the masonry grid (assigned by the UI for rhythm). */
  tall?: boolean;
  /** Source article URL — used by the For-you blend to dedup across topics. */
  sourceUrl?: string | null;
  /** The blended topic this item came from (For-you feed only). */
  sourceTopic?: string;
  /** "Why you're seeing this" chip text (For-you feed only). */
  reason?: string;
}

export interface ReadableArticle {
  title: string;
  source: string;
  sourceUrl: string | null;
  /** The feed topic partition this article belongs to (breadcrumbs, related). */
  topic: string;
  /** Content language code (en/es/fr) — drives the related-articles partition. */
  language: string;
  level: string;
  /** Exact generation partition (level + per-language length/difficulty tuning).
   * Old cached rows use null and remain readable. */
  profileKey: string | null;
  minutes: number;
  image: string | null;
  publishedAt: string | null;
  /** Canonical flat text — every reader/gloss/harvest consumer can rely on it. */
  paragraphs: string[];
  /** Structured layout blocks; null on old cached rows (render paragraphs). */
  blocks: ArticleBlock[] | null;
  /** 2-3 key takeaways ("In brief" card); empty on old rows. */
  keyPoints: string[];
  /** Short related-topic tags in the content language; empty on old rows. */
  tags: string[];
  /** Level-matched, article-grounded comprehension questions; empty on old rows. */
  questions: ArticleQuestion[];
}

/** A bookmarked article snapshot (stored in preferences.learn.savedArticles). */
export interface SavedArticle {
  id: string;
  title: string;
  source: string;
  image: string | null;
  topic: string;
  savedAt: string;
}

/** One "Explore by category" column (For You: a blended topic + its stories). */
export interface CategoryGroup {
  name: string;
  items: FeedArticle[];
}

/** Everything the feed portal renders, in one round trip per mode. */
export interface FeedBundle {
  feed: FeedArticle[];
  /** Genuinely most-opened articles in the partition; may be shorter than 5 —
   *  the UI pads with top feed items rather than showing fake ranking. */
  mostRead: FeedArticle[];
  /** Entity chips derived from the actual feed headlines ([] hides the card). */
  trending: string[];
  /** For You: the learner's blended topics with 2 stories each ([] hides). */
  categories: CategoryGroup[];
  /** Topic mode: AI-derived subtopic names (null hides the band). */
  subtopics: string[] | null;
  /** The learner's bookmarked articles (snapshots; ids drive the buttons). */
  saved: SavedArticle[];
}

// --- Reading: translation + the Personal Language Graph (client-safe shapes) ---

export type WordStatus = "new" | "learning" | "known";

/** Pre-glossed words for an article. Personal word state loads independently. */
export interface GlossResult {
  glosses: Record<string, string>;
  stale: boolean;
}

export interface VocabularyWord {
  word: string;
  /** Canonical lemma key — used to scope a flashcard/practice deck. */
  lemma: string;
  /** The Learn content language this word was met in ("en" | "es" | "fr"). */
  language: string;
  gloss: string;
  grammar: GrammaticalMetadata;
  status: WordStatus;
  sentence: string;
  /** The source article's feed topic ("" when the word has no article, e.g. an
   *  older row or one saved before topic tracking). Drives the Vocabulary
   *  page's topic grouping. */
  topic: string;
  articleId: string | null;
  articleTitle: string | null;
  /** Real spaced-repetition state for study filtering and interval previews. */
  review: {
    due: boolean;
    srs: SrsState;
  };
}

export interface VocabularyStats {
  known: number;
  learning: number;
  thisWeek: number;
}

/** Default cap on new words promoted to active learning per day, when the
 *  learner hasn't set their own preferences.learn.dailySaveLimit. */
export const DEFAULT_DAILY_SAVE_LIMIT = 10;

/** A passively-harvested word the learner hasn't engaged with yet ("unknown" —
 *  the pipeline's `new` status), surfaced so the learner can see and act on the
 *  words their reading has actually exposed them to. */
export interface UnknownWord {
  lemma: string;
  word: string;
  timesSeen: number;
  context: string;
  language: string;
}

/** A word due for spaced-repetition review (warm retrieval). */
export interface DueReview {
  lemma: string;
  word: string;
  gloss: string;
  sentence: string;
  language: string;
  srs: SrsState;
}

/** The learner's words-known + eRVS for the vocab horizon (honest, calibratable). */
export interface VocabHorizonData {
  wordsKnown: number;
  learning: number;
  /** Estimated receptive vocab size; null while still calibrating (R10/R16). */
  eRVS: number | null;
  dueCount: number;
}

// --- Conversation recast (Phase E, client-safe) ---

export type RecastSpanType = "keep" | "wrong" | "fix";
export interface RecastSpan {
  text: string;
  type: RecastSpanType;
}

/** One gentle correction of the learner's spoken English. */
export interface Recast {
  said: RecastSpan[];
  natural: string;
  note: string;
  /** Theory topic id of the correction (taxonomy), for a "Learn the rule" deep-link.
   *  Optional — absent when no taxonomy topic fits or on an old recast. */
  topic?: string;
}

export interface RewardSummary {
  wordsLearned: number;
  wordsKnownAfter: number;
  streakAfter: number;
  milestone: string | null;
  praise: string;
}

/** What the conversation surface needs after grading: the recast + the reward. */
export interface ConversationResult {
  recast: Recast | null;
  reward: RewardSummary;
}
