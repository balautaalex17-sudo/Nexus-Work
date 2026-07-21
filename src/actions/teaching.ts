"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeActionError } from "@/lib/errors";
import type { SessionStatus } from "@/lib/teaching";
import {
  getArticleEntries,
  getArticleGlossSource,
  getArticleNeighbors,
  getFeed,
  getForYouFeed,
  getMostRead,
  getStoredArticle,
  getRelatedArticles,
  recordArticleOpen,
  saveArticleEntries,
  saveArticleGlosses,
  scheduleInteractiveFeedGeneration,
} from "@/lib/teaching/news/feed";
import { getArticleJob, requestArticleGeneration } from "@/lib/teaching/news/jobs";
import type { NewsArticleJob } from "@/lib/teaching/news/jobTypes";
import { predictOpens } from "@/lib/teaching/news/predictOpens";
import { warmArticles, MAX_PREGLOSS_WORDS, prewarmLearnLanguage } from "@/lib/teaching/news/warm";
import { warmDisabled, acquireWarmLock, consumeWarmBudget } from "@/lib/teaching/news/warmGuards";
import { resolveNativeLang, resolveNativeLangFromProfile } from "@/lib/teaching/nativeLang";
import { extractTrending } from "@/lib/teaching/news/trending";
import { getSubtopics } from "@/lib/teaching/news/subtopics";
import { deriveForYouTopics } from "@/lib/teaching/forYou";
import type {
  CategoryGroup,
  DueReview,
  FeedArticle,
  FeedBundle,
  GlossResult,
  ReadableArticle,
  SavedArticle,
  UnknownWord,
  VocabHorizonData,
  VocabularyStats,
  VocabularyWord,
  WordEntry,
  WordStatus,
} from "@/lib/teaching/feedTypes";
import { extractAllWords, firstSentenceByWord, normalizeWord } from "@/lib/teaching/words";
import { GLOSS_CHUNK_SIZE, languageName, translateWordEntry, translateWords, wordEntryKey } from "@/lib/teaching/translate";
import { contentLanguageForExam, isLearnLang, normalizeLearnLang } from "@/lib/teaching/language";
import { availableTopics, theoryListItems } from "@/lib/teaching/theory";
import type { TheoryListItem, TheoryTopicId } from "@/lib/teaching/theory/types";
import { harvestCandidates, firstContextFor } from "@/lib/teaching/graph/harvest";
import { isAutoKnownWord } from "@/lib/teaching/graph/frequency";
import { lemmatize } from "@/lib/teaching/graph/lemmatize";
import { computeHorizon } from "@/lib/teaching/eRVS";
import {
  getDueReviewCount,
  getDueReviews,
  getGraphStats,
  getUnknownWords,
  getVocabulary,
  getWordStatuses,
  gradeReview,
  harvestWords,
  promoteExposedWords,
  saveWord,
  undoReview,
} from "@/lib/teaching/graph/knownWords";
import { openReviewUndoToken, sealReviewUndoToken } from "@/lib/teaching/graph/reviewUndoToken";
import { cefrSchema } from "@/lib/profile/types";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { DEFAULT_DAILY_SAVE_LIMIT } from "@/lib/teaching/feedTypes";
import {
  applyArticleFeedback,
  articleFeedbackSchema,
  levelForLanguage,
  preserveLegacyLanguageLevel,
  tuningForLanguage,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import {
  EMPTY_GRAMMATICAL_METADATA,
  grammaticalMetadataSchema,
  normalizeGrammaticalMetadata,
  normalizeWordEntry,
} from "@/lib/teaching/wordDetails";

// Teaching session lifecycle (U1 of the functional plan). A "session" is the thin
// container for a daily loop (start → read/talk → complete). RLS scopes every
// read/write to the authenticated user; the engine never reads these rows.

export interface TeachingSession {
  id: string;
  status: SessionStatus;
  topic: string | null;
  articleId: string | null;
}

const startSchema = z.object({
  topic: z.string().max(120).optional(),
  articleId: z.string().max(200).optional(),
});

interface SessionRow {
  id: string;
  status: SessionStatus;
  topic: string | null;
  article_id: string | null;
}

const toSession = (r: SessionRow): TeachingSession => ({
  id: r.id,
  status: r.status,
  topic: r.topic,
  articleId: r.article_id,
});

/**
 * Resume the learner's most recent open session, or start a new one. Never a
 * blank page — the loop entry always returns a session.
 */
export async function startOrResumeSessionAction(
  input: z.infer<typeof startSchema> = {},
): Promise<{ session: TeachingSession } | { error: string }> {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid session request." };

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: existing } = await supabase
      .from("teaching_sessions")
      .select("id, status, topic, article_id")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle<SessionRow>();

    if (existing) return { session: toSession(existing) };

    const { data: created, error } = await supabase
      .from("teaching_sessions")
      .insert({
        user_id: userId,
        topic: parsed.data.topic ?? null,
        article_id: parsed.data.articleId ?? null,
      })
      .select("id, status, topic, article_id")
      .single<SessionRow>();

    if (error || !created) {
      return { error: safeActionError(error, "Could not start a session.") };
    }
    return { session: toSession(created) };
  } catch (error) {
    return { error: safeActionError(error, "Could not start a session.") };
  }
}

/**
 * Mark the learner's active session complete. Idempotent (only flips an `active`
 * row; a re-call is a no-op). The reward/streak update is a separate concern
 * (recordSessionAction).
 */
export async function completeSessionAction(
  sessionId: string,
): Promise<{ ok: true } | { error: string }> {
  if (!z.string().uuid().safeParse(sessionId).success) {
    return { error: "Invalid session id." };
  }
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { error } = await supabase
      .from("teaching_sessions")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", sessionId)
      .eq("user_id", userId)
      .eq("status", "active");

    if (error) return { error: safeActionError(error, "Could not complete the session.") };
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not complete the session.") };
  }
}

// --- Feed + article (the real news pipeline; Phase B) ---

interface LearnProfileRow {
  preferences: Record<string, unknown> | null;
  target_exam: string | null;
  cefr_level: string | null;
  native_language: string | null;
  ui_language: string | null;
}

interface FeedContext {
  language: string;
  level: string;
  tuning: ArticleTuning;
  profile: LearnProfileRow;
  learn: Record<string, unknown>;
}

function learnPreferences(row: LearnProfileRow | null | undefined): Record<string, unknown> {
  const preferences = row?.preferences ?? {};
  const learn = preferences.learn;
  return learn && typeof learn === "object" ? (learn as Record<string, unknown>) : {};
}

async function readLearnProfile(supabase: SupabaseClient, userId: string): Promise<LearnProfileRow> {
  const { data } = await supabase
    .from("profiles")
    .select("preferences, target_exam, cefr_level, native_language, ui_language")
    .eq("id", userId)
    .maybeSingle<LearnProfileRow>();
  return (
    data ?? {
      preferences: null,
      target_exam: null,
      cefr_level: null,
      native_language: null,
      ui_language: null,
    }
  );
}

function interestFromLearn(learn: Record<string, unknown>): string | null {
  return typeof learn.topic === "string" ? learn.topic.trim() || null : null;
}

function nativeLangFromContext(context: FeedContext): Promise<string | null> {
  return resolveNativeLangFromProfile(context.profile.native_language, context.profile.ui_language);
}

function feedContextFromProfile(
  profile: LearnProfileRow,
  levelOverride?: string,
  languageOverride?: string,
): FeedContext {
  const learn = learnPreferences(profile);
  const preferredLanguage =
    typeof learn.contentLanguage === "string" && isLearnLang(learn.contentLanguage)
      ? learn.contentLanguage
      : null;
  const language = isLearnLang(languageOverride)
    ? languageOverride
    : preferredLanguage ?? contentLanguageForExam(profile.target_exam);
  const storedLevel = levelForLanguage(language, learn.levelByLanguage, profile.cefr_level);
  const level = cefrSchema.safeParse(levelOverride).success ? levelOverride! : storedLevel;
  return {
    language,
    level,
    tuning: tuningForLanguage(language, learn.articleTuningByLanguage),
    profile,
    learn,
  };
}

async function resolveFeedContext(
  supabase: SupabaseClient,
  userId: string,
  levelOverride?: string,
  languageOverride?: string,
): Promise<FeedContext> {
  return feedContextFromProfile(await readLearnProfile(supabase, userId), levelOverride, languageOverride);
}

const topicSchema = z.string().min(1).max(60);

// A bounded list of already-shown ids the Refresh control excludes so the set
// actually varies (A3). Ids are sha256 hex (64 chars); cap the array length.
const feedOptsSchema = z
  .object({
    force: z.boolean().optional(),
    excludeIds: z.array(z.string().max(80)).max(20).optional(),
  })
  .optional();
type FeedOptsInput = z.infer<typeof feedOptsSchema>;

const feedGenerationInputSchema = z.object({
  mode: z.enum(["foryou", "topic"]),
  topic: topicSchema.nullable(),
  level: z.string().refine((value) => cefrSchema.safeParse(value).success),
  language: z.string().refine(isLearnLang),
});

/**
 * Start one learner-requested cold feed outside the speculative warm budget.
 * The browser calls this only after an actual empty bundle, then polls the
 * shared article bank; duplicate cells still collapse through the warm lock.
 */
export async function requestFeedGenerationAction(
  input: z.infer<typeof feedGenerationInputSchema>,
): Promise<{ ok: true } | { error: string }> {
  const parsed = feedGenerationInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid feed request." };

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    if (warmDisabled()) return { error: "Story generation is temporarily unavailable." };

    const context = await resolveFeedContext(
      supabase,
      userId,
      parsed.data.level,
      parsed.data.language,
    );
    let targetTopic = parsed.data.topic;
    if (parsed.data.mode === "foryou") {
      const topics = await deriveForYouTopics(supabase, userId, interestFromLearn(context.learn));
      targetTopic = topics.find((item) => item.anchor)?.topic ?? topics[0]?.topic ?? null;
    }
    if (!targetTopic || !topicSchema.safeParse(targetTopic).success) {
      return { error: "No topic is available to generate." };
    }

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    scheduleInteractiveFeedGeneration(
      targetTopic,
      context.level,
      context.language,
      context.tuning,
    );
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not prepare stories.") };
  }
}

/** Resolve the effective level: a valid client override wins, else the profile, else B1. */
/** The learner's chosen Learn CONTENT language: preference wins, else derived from
 *  the target exam (DELE→es, DELF/DALF→fr), else English. */
async function resolveContentLanguage(supabase: SupabaseClient, userId: string): Promise<string> {
  return feedContextFromProfile(await readLearnProfile(supabase, userId)).language;
}

/** The language a saved/graded word belongs to: an explicit override wins,
 *  else the word's source article's own content language, else the learner's
 *  current Learn content-language preference. */
async function resolveWordLanguage(
  supabase: SupabaseClient,
  userId: string,
  override?: string | null,
  articleId?: string | null,
): Promise<string> {
  if (isLearnLang(override)) return override;
  if (articleId) {
    const src = await getArticleGlossSource(articleId, "en");
    if (src) return src.language;
  }
  return resolveContentLanguage(supabase, userId);
}

/**
 * Persist the learner's CEFR level from the feed's level control. Thin,
 * cefrSchema-validated (the cefr_level column has no DB check); RLS scopes the
 * write to the authenticated user (the signup trigger guarantees the row).
 */
export async function setLearnLevelAction(
  level: string,
  language?: string,
): Promise<{ ok: true } | { error: string }> {
  if (!cefrSchema.safeParse(level).success) return { error: "Invalid level." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const profile = await readLearnProfile(supabase, userId);
    const context = feedContextFromProfile(profile, undefined, language);
    const preferences = profile.preferences ?? {};
    const currentLevels =
      context.learn.levelByLanguage && typeof context.learn.levelByLanguage === "object"
        ? (context.learn.levelByLanguage as Record<string, unknown>)
        : {};
    const { error } = await supabase
      .from("profiles")
      .update({
        cefr_level: level,
        preferences: {
          ...preferences,
          learn: {
            ...context.learn,
            levelByLanguage: { ...currentLevels, [context.language]: level },
          },
        },
      })
      .eq("id", userId);
    if (error) return { error: safeActionError(error, "Could not save your level.") };
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not save your level.") };
  }
}

/**
 * Persist the learner's Learn CONTENT language (the language the feed is in) from
 * the feed's language control, into preferences.learn.contentLanguage. Merges into
 * the existing preferences bag; RLS scopes the write to the authenticated user.
 */
export async function setLearnLanguageAction(
  code: string,
): Promise<{ ok: true; level: string } | { error: string }> {
  if (!isLearnLang(code)) return { error: "Invalid language." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const prof = await readLearnProfile(supabase, userId);
    const prev = prof.preferences ?? {};
    const prevLearn = learnPreferences(prof);
    const previousLanguage =
      typeof prevLearn.contentLanguage === "string" && isLearnLang(prevLearn.contentLanguage)
        ? prevLearn.contentLanguage
        : contentLanguageForExam(prof.target_exam);
    const levels = preserveLegacyLanguageLevel(
      previousLanguage,
      prevLearn.levelByLanguage,
      prof.cefr_level,
    );
    const level = levelForLanguage(code, levels, prof.cefr_level);
    const tuning = tuningForLanguage(code, prevLearn.articleTuningByLanguage);
    const preferences = {
      ...prev,
      learn: { ...prevLearn, contentLanguage: code, levelByLanguage: levels },
    };
    const { error } = await supabase
      .from("profiles")
      .update({ preferences, cefr_level: level })
      .eq("id", userId);
    if (error) return { error: safeActionError(error, "Could not save your language.") };

    // F2: bank the switched-to language's anchor feed right away (post-response)
    // so the learner's next feed loads warm, and the first article opens glossed.
    // l1/level/topic are resolved IN-REQUEST — after() must not touch request scope.
    if (!warmDisabled()) {
      const anchor = typeof prevLearn.topic === "string" ? prevLearn.topic : null;
      if (anchor) {
        const l1 = await resolveNativeLang(supabase, userId);
        after(() => prewarmLearnLanguage(code, [anchor], level, l1, tuning));
      }
    }
    return { ok: true, level };
  } catch (error) {
    return { error: safeActionError(error, "Could not save your language.") };
  }
}

const articleFeedbackInputSchema = z.object({
  articleId: z.string().min(10).max(80),
  feedback: articleFeedbackSchema,
});

/** Save independent length or difficulty tuning for the article's target language. */
export async function submitArticleFeedbackAction(
  input: z.infer<typeof articleFeedbackInputSchema>,
): Promise<{ ok: true; tuning: ArticleTuning } | { error: string }> {
  const parsed = articleFeedbackInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid feedback." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const [profile, articleResult] = await Promise.all([
      readLearnProfile(supabase, userId),
      supabase
        .from("leveled_articles")
        .select("body")
        .eq("id", parsed.data.articleId)
        .maybeSingle<{ body: { language?: string } | null }>(),
    ]);
    const language = articleResult.data?.body?.language;
    if (!isLearnLang(language)) return { error: "Article language is unavailable." };

    const learn = learnPreferences(profile);
    const currentMap =
      learn.articleTuningByLanguage && typeof learn.articleTuningByLanguage === "object"
        ? (learn.articleTuningByLanguage as Record<string, unknown>)
        : {};
    const tuning = applyArticleFeedback(
      tuningForLanguage(language, currentMap),
      parsed.data.feedback,
    );
    const preferences = {
      ...(profile.preferences ?? {}),
      learn: {
        ...learn,
        articleTuningByLanguage: { ...currentMap, [language]: tuning },
      },
    };
    const { error } = await supabase.from("profiles").update({ preferences }).eq("id", userId);
    if (error) return { error: safeActionError(error, "Could not save your feedback.") };
    revalidatePath("/learn");
    return { ok: true, tuning };
  } catch (error) {
    return { error: safeActionError(error, "Could not save your feedback.") };
  }
}

/**
 * Theory notebook content (list items + topic filter chips) for a given content
 * language — mirrors the feed/Vocabulary language switch. Pure local lookup (no
 * AI/DB call), but must go through a server action because the full entry
 * arrays (including every entry's markdown body) are too big to ship into the
 * client bundle; this returns only the lightweight list items.
 */
export async function getTheoryContentAction(
  language: string,
): Promise<{ items: TheoryListItem[]; topics: TheoryTopicId[] }> {
  const lang = normalizeLearnLang(language);
  return { items: theoryListItems(lang), topics: availableTopics(lang) };
}

/**
 * Post-response pre-warm (Instant Learn spec §3): pick the K articles this
 * learner is most likely to open and level/gloss them in the background.
 * l1 must be resolved BEFORE after() runs (resolveNativeLang reads the request
 * locale, which is request-scoped). Best-effort; never affects the response.
 */
function scheduleFeedWarm(
  feed: FeedArticle[],
  l1: string | null,
  signals: { anchorTopic: string | null; affinityTopics: string[] },
): void {
  if (warmDisabled() || feed.length === 0) return;
  const ids = predictOpens(
    feed.map((a, i) => ({
      id: a.id,
      index: i,
      topic: a.sourceTopic ?? "",
      hasPhoto: Boolean(a.image),
    })),
    signals,
  );
  after(() => warmArticles(ids, l1));
}

const NO_AFFINITY = { anchorTopic: null, affinityTopics: [] as string[] };

/**
 * Post-response prewarm of the OTHER content languages' anchor cell (F2): banks
 * es/fr/de (or en) for the topic the learner is reading now, so a later language
 * switch serves from the bank instead of the ~10s cold pipeline. Peek-first in
 * the warm layer makes the steady-state cost ~three head-count queries.
 */
/** A topic feed of real, AI-leveled news at the learner's CEFR level. */
export async function getFeedAction(
  topic: string,
  level?: string,
  language?: string,
  opts?: FeedOptsInput,
): Promise<{ feed: FeedArticle[] } | { error: string }> {
  if (!topicSchema.safeParse(topic).success) return { error: "Invalid topic." };
  const parsedOpts = feedOptsSchema.safeParse(opts);
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const context = await resolveFeedContext(supabase, userId, level, language);
    const feedOpts = { ...(parsedOpts.success ? parsedOpts.data : {}), tuning: context.tuning };
    // l1 rides the same await as the feed (no serve-path latency); skipped
    // entirely when warming is off.
    const [feed, l1] = await Promise.all([
      getFeed(topic, context.level, context.language, feedOpts),
      warmDisabled() ? Promise.resolve(null) : nativeLangFromContext(context),
    ]);
    scheduleFeedWarm(feed, l1, NO_AFFINITY);
    return { feed };
  } catch (error) {
    return { error: safeActionError(error, "Could not load the feed.") };
  }
}

/**
 * The "For you" feed: a coherence-anchored blend of the learner's interest +
 * the topics of articles they read/saved (U2/U3). Deterministic topic derivation
 * (no extra AI call); each topic fetched via the same keyless, cached pipeline.
 */
export async function getForYouFeedAction(
  level?: string,
  language?: string,
  opts?: FeedOptsInput,
): Promise<{ feed: FeedArticle[] } | { error: string }> {
  const parsedOpts = feedOptsSchema.safeParse(opts);
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const contextPromise = resolveFeedContext(supabase, userId, level, language);
    const topicsPromise = deriveForYouTopics(
      supabase,
      userId,
      contextPromise.then((context) => interestFromLearn(context.learn)),
    );
    const [context, topics] = await Promise.all([contextPromise, topicsPromise]);
    const feedOpts = { ...(parsedOpts.success ? parsedOpts.data : {}), tuning: context.tuning };
    const [feed, l1] = await Promise.all([
      getForYouFeed(context.level, context.language, topics, feedOpts),
      warmDisabled() ? Promise.resolve(null) : nativeLangFromContext(context),
    ]);
    scheduleFeedWarm(feed, l1, {
      anchorTopic: topics.find((t) => t.anchor)?.topic ?? null,
      affinityTopics: topics.filter((t) => !t.anchor).map((t) => t.topic),
    });
    return { feed };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your feed.") };
  }
}

// --- Feed portal bundles (news-portal redesign) ---

const SAVED_MAX = 50;

// Defensive parse of the stored bookmark snapshots (JSONB shape drift never
// breaks the feed; malformed entries are dropped).
function parseSavedArticles(prefs: Record<string, unknown> | null | undefined): SavedArticle[] {
  const learn = ((prefs as { learn?: unknown } | null | undefined)?.learn ?? {}) as Record<string, unknown>;
  const raw = Array.isArray(learn.savedArticles) ? learn.savedArticles : [];
  const out: SavedArticle[] = [];
  for (const x of raw) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.id !== "string" || typeof o.title !== "string") continue;
    out.push({
      id: o.id,
      title: o.title,
      source: typeof o.source === "string" ? o.source : "News",
      image: typeof o.image === "string" ? o.image : null,
      topic: typeof o.topic === "string" ? o.topic : "",
      savedAt: typeof o.savedAt === "string" ? o.savedAt : "",
    });
  }
  return out;
}

// "Most read" honesty: only genuinely-opened rows come ranked from the DB; when
// tracking is young we pad with the current feed's top stories (no fake counts
// are ever displayed — the card shows ranking only).
function padMostRead(mostRead: FeedArticle[], feed: FeedArticle[], limit = 5): FeedArticle[] {
  const have = new Set(mostRead.map((a) => a.id));
  const out = [...mostRead];
  for (const item of feed) {
    if (out.length >= limit) break;
    if (have.has(item.id)) continue;
    have.add(item.id);
    out.push(item);
  }
  return out.slice(0, limit);
}

// For You "Explore by category": group the blend by its source topics (zero
// extra fetches). Hidden below 2 groups — a one-column band reads broken.
function groupCategories(feed: FeedArticle[]): CategoryGroup[] {
  const by = new Map<string, FeedArticle[]>();
  for (const a of feed) {
    if (!a.sourceTopic) continue;
    const list = by.get(a.sourceTopic) ?? [];
    if (list.length < 2) list.push(a);
    by.set(a.sourceTopic, list);
  }
  const groups = [...by.entries()]
    .filter(([, items]) => items.length >= 2)
    .slice(0, 4)
    .map(([name, items]) => ({ name, items }));
  return groups.length >= 2 ? groups : [];
}

/** Everything the TOPIC portal renders, in one round trip. */
export async function getFeedBundleAction(
  topic: string,
  level?: string,
  language?: string,
  opts?: FeedOptsInput,
): Promise<{ bundle: FeedBundle } | { error: string }> {
  if (!topicSchema.safeParse(topic).success) return { error: "Invalid topic." };
  const parsedOpts = feedOptsSchema.safeParse(opts);
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const context = await resolveFeedContext(supabase, userId, level, language);
    const feedOpts = { ...(parsedOpts.success ? parsedOpts.data : {}), tuning: context.tuning };
    const saved = parseSavedArticles(context.profile.preferences);
    const [feed, mostReadDb, subtopics, l1] = await Promise.all([
      getFeed(topic, context.level, context.language, feedOpts),
      getMostRead(topic, context.level, context.language, 5, context.tuning),
      getSubtopics(topic, context.language),
      warmDisabled() ? Promise.resolve(null) : nativeLangFromContext(context),
    ]);
    scheduleFeedWarm(feed, l1, NO_AFFINITY);
    return {
      bundle: {
        feed,
        mostRead: padMostRead(mostReadDb, feed),
        trending: extractTrending(feed.map((f) => f.title)),
        categories: [],
        subtopics,
        saved,
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load the feed.") };
  }
}

/** Everything the FOR YOU portal renders, in one round trip. */
export async function getForYouBundleAction(
  level?: string,
  language?: string,
  opts?: FeedOptsInput,
): Promise<{ bundle: FeedBundle } | { error: string }> {
  const parsedOpts = feedOptsSchema.safeParse(opts);
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const contextPromise = resolveFeedContext(supabase, userId, level, language);
    const topicsPromise = deriveForYouTopics(
      supabase,
      userId,
      contextPromise.then((context) => interestFromLearn(context.learn)),
    );
    const [context, topics] = await Promise.all([contextPromise, topicsPromise]);
    const feedOpts = { ...(parsedOpts.success ? parsedOpts.data : {}), tuning: context.tuning };
    const saved = parseSavedArticles(context.profile.preferences);
    const [feed, mostReadDb, l1] = await Promise.all([
      getForYouFeed(context.level, context.language, topics, feedOpts),
      getMostRead(null, context.level, context.language, 5, context.tuning),
      warmDisabled() ? Promise.resolve(null) : nativeLangFromContext(context),
    ]);
    scheduleFeedWarm(feed, l1, {
      anchorTopic: topics.find((t) => t.anchor)?.topic ?? null,
      affinityTopics: topics.filter((t) => !t.anchor).map((t) => t.topic),
    });
    return {
      bundle: {
        feed,
        mostRead: padMostRead(mostReadDb, feed),
        trending: extractTrending(feed.map((f) => f.title)),
        categories: groupCategories(feed),
        subtopics: null,
        saved,
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your feed.") };
  }
}

const saveArticleSchema = z.object({
  id: z.string().min(10).max(80),
  title: z.string().min(1).max(300),
  source: z.string().max(120).default("News"),
  image: z.string().max(600).nullable().optional(),
  topic: z.string().max(60).default(""),
});

/**
 * Toggle an article bookmark (snapshot into preferences.learn.savedArticles,
 * newest first, cap 50). Uses the raw spread-merge write pattern (like
 * setLearnLanguageAction) so sibling preference keys are preserved. Known
 * limitation: preferences is last-writer-wins — two tabs toggling within the
 * same instant can lose one toggle (accepted; documented in the plan).
 */
export async function toggleSavedArticleAction(
  input: z.infer<typeof saveArticleSchema>,
): Promise<{ saved: boolean } | { error: string }> {
  const parsed = saveArticleSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid article." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle<{ preferences: Record<string, unknown> | null }>();
    const prev = (prof?.preferences ?? {}) as Record<string, unknown>;
    const prevLearn = (prev.learn ?? {}) as Record<string, unknown>;
    const current = parseSavedArticles(prev);

    const exists = current.some((a) => a.id === parsed.data.id);
    const nextList = exists
      ? current.filter((a) => a.id !== parsed.data.id)
      : [
          {
            id: parsed.data.id,
            title: parsed.data.title,
            source: parsed.data.source,
            image: parsed.data.image ?? null,
            topic: parsed.data.topic,
            savedAt: new Date().toISOString(),
          },
          ...current,
        ].slice(0, SAVED_MAX);

    const preferences = { ...prev, learn: { ...prevLearn, savedArticles: nextList } };
    const { error } = await supabase.from("profiles").update({ preferences }).eq("id", userId);
    if (error) return { error: safeActionError(error, "Could not save the article.") };
    return { saved: !exists };
  } catch (error) {
    return { error: safeActionError(error, "Could not save the article.") };
  }
}

/**
 * Record a REAL article open (fired once from the reader's client mount, like
 * harvestArticleAction — a Link prefetch never runs client effects, so the
 * "Most read" counter only counts actual reads). Best-effort.
 */
export async function recordArticleOpenAction(id: string): Promise<{ ok: true } | { error: string }> {
  if (!z.string().min(10).max(80).safeParse(id).success) return { error: "Invalid article." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    await recordArticleOpen(id);
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not record the read.") };
  }
}

/**
 * Read one article, leveling its body on first open. `notFound: true` means the
 * article genuinely doesn't exist (dead link); `notFound: false` means the row
 * is real but is temporarily unable to load (e.g. the AI leveling call failed)
 * — the caller should offer a retry, not a hard 404.
 */
export async function getArticleAction(
  id: string,
): Promise<
  | { article: ReadableArticle; job: null }
  | { article: null; job: NewsArticleJob }
  | { error: string; notFound: boolean }
> {
  if (!z.string().min(10).max(80).safeParse(id).success) return { error: "Invalid article.", notFound: true };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized", notFound: true };

    const [article, l1] = await Promise.all([
      getStoredArticle(id),
      warmDisabled() ? Promise.resolve(null) : resolveNativeLang(supabase, userId),
    ]);
    if (!article) {
      const job = await requestArticleGeneration(id, userId);
      return { article: null, job };
    }

    // Strongest live signal (Instant Learn spec §3b): while they read this,
    // pre-warm where they'll go next — prev/next neighbors + top related. l1
    // resolved above (request-scoped); the work runs post-response.
    if (!warmDisabled()) {
      after(async () => {
        try {
          const [related, neighbors] = await Promise.all([
            getRelatedArticles(article.topic, article.level, article.language, id, 3, article.profileKey),
            getArticleNeighbors(id),
          ]);
          const ids = [
            neighbors.prev?.id,
            neighbors.next?.id,
            ...related.slice(0, 2).map((r) => r.id),
          ].filter((x): x is string => Boolean(x));
          await warmArticles(ids, l1);
        } catch (error) {
          console.error("[warm] neighbor warm failed", id, error);
        }
      });
    }
    return { article, job: null };
  } catch (error) {
    const notFound = error instanceof Error && error.message.includes("ARTICLE_NOT_FOUND");
    return { error: safeActionError(error, "Could not load the article."), notFound };
  }
}

export async function retryArticleGenerationAction(
  articleId: string,
): Promise<{ job: NewsArticleJob } | { error: string }> {
  if (!z.string().min(10).max(80).safeParse(articleId).success) return { error: "Invalid article." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    return { job: await requestArticleGeneration(articleId, userId, true) };
  } catch (error) {
    return { error: safeActionError(error, "Could not retry the article.") };
  }
}

export async function getArticleGenerationStatusAction(
  jobId: string,
): Promise<{ job: NewsArticleJob } | { error: string }> {
  if (!z.string().uuid().safeParse(jobId).success) return { error: "Invalid job." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    if (!claimsData?.claims.sub) return { error: "Unauthorized" };
    const job = await getArticleJob(jobId);
    return job ? { job } : { error: "Generation job not found." };
  } catch (error) {
    return { error: safeActionError(error, "Could not check article progress.") };
  }
}

// --- Reading: real translation + word saving (Phase C) ---

// resolveNativeLang moved to @/lib/teaching/nativeLang so background warm jobs
// (warm.ts, the cron) share the exact L1 resolution this file uses.

// Personal Language Graph harvest cap — unchanged. Deliberately excludes function
// words (harvestCandidates filters them), so this stays untouched by U2's wider
// pre-gloss word set.
const MAX_HARVEST_WORDS = 160;
// MAX_PREGLOSS_WORDS moved to @/lib/teaching/news/warm (imported above) so the
// background pre-gloss and the on-open gloss action share one cap.

/**
 * Pre-gloss an article's content AND function words into the learner's L1 (one
 * batched call and cache it on the shared article row, so taps are instant.
 * Personal vocabulary state loads separately and cannot delay this response.
 * Never throws; a missing key degrades to one demand-loaded quick gloss.
 */
const articleGlossInputSchema = z.object({
  articleId: z.string().min(10).max(80),
  articleText: z.string().min(1).max(30_000),
});

const quickGlossInputSchema = z.object({
  articleId: z.string().min(10).max(80),
  word: z.string().min(1).max(80),
});

export async function glossArticleAction(
  input: z.infer<typeof articleGlossInputSchema>,
): Promise<GlossResult> {
  const empty: GlossResult = { glosses: {}, stale: false };
  const parsed = articleGlossInputSchema.safeParse(input);
  if (!parsed.success) return empty;
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return empty;

    const nativeCode = await resolveNativeLang(supabase, userId);
    const langKey = nativeCode ?? "en";
    const toLang = languageName(nativeCode);

    const src = await getArticleGlossSource(parsed.data.articleId, langKey);
    if (!src) return empty;

    // Never send client-provided prose to a model. A mismatch means a background
    // job replaced the article after this page rendered; the browser refreshes
    // to the durable version and retries from its trusted server text.
    if (parsed.data.articleText !== src.text) {
      return { glosses: src.cached, stale: true };
    }
    const articleText = src.text;
    const words = extractAllWords(articleText).slice(0, MAX_PREGLOSS_WORDS);
    const missing = words.filter((w) => !(w in src.cached));

    let glosses = src.cached;
    if (missing.length > 0) {
      // Translate FROM the article's content language (en/es/fr) TO the learner's L1.
      const fresh = await translateWords(
        missing,
        src.sourceLangName,
        toLang,
        undefined,
        firstSentenceByWord(articleText),
      );
      if (Object.keys(fresh).length > 0) {
        glosses = { ...src.cached, ...fresh };
        await saveArticleGlosses(parsed.data.articleId, langKey, glosses);
      }
    }
    return { glosses, stale: false };
  } catch (error) {
    console.error("[teaching] glossArticleAction failed", error);
    return empty;
  }
}

/** Translate one genuine preload miss without generating contextual grammar. */
export async function glossWordAction(
  input: z.infer<typeof quickGlossInputSchema>,
): Promise<{ gloss: string | null }> {
  const parsed = quickGlossInputSchema.safeParse(input);
  if (!parsed.success) return { gloss: null };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { gloss: null };

    const nativeCode = await resolveNativeLang(supabase, userId);
    const langKey = nativeCode ?? "en";
    const src = await getArticleGlossSource(parsed.data.articleId, langKey);
    if (!src) return { gloss: null };

    const word = normalizeWord(parsed.data.word);
    const cached = src.cached[word];
    if (cached) return { gloss: cached };
    const trustedSentence = firstSentenceByWord(src.text)[word];
    if (!trustedSentence) return { gloss: null };

    const fresh = await translateWords(
      [word],
      src.sourceLangName,
      languageName(nativeCode),
      undefined,
      { [word]: trustedSentence },
    );
    const gloss = fresh[word] ?? null;
    if (gloss && extractAllWords(src.text).includes(word)) {
      await saveArticleGlosses(parsed.data.articleId, langKey, { ...src.cached, [word]: gloss });
    }
    return { gloss };
  } catch (error) {
    console.error("[teaching] glossWordAction failed", error);
    return { gloss: null };
  }
}

const entrySchema = z.object({
  word: z.string().min(1).max(80),
  sentence: z.string().max(500).optional(),
  // Content language the article/word is actually written in (en/es/fr) — used
  // to be hardcoded "English", which garbled second-tap lookups on Spanish/French
  // Learn content. Optional + defaults to English so older callers still work.
  sourceLang: z.string().max(8).optional(),
  articleId: z.string().max(80).nullish(),
});

/** The fuller second-tap entry for one word in its sentence (sense + POS + example). */
export async function wordEntryAction(
  input: z.infer<typeof entrySchema>,
): Promise<{ entry: WordEntry } | { error: string }> {
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid word." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const l1 = (await resolveNativeLang(supabase, userId)) ?? "en";
    const toLang = languageName(l1);
    const fromLang = languageName(parsed.data.sourceLang ?? "en");
    const sentence = parsed.data.sentence ?? "";
    const articleId = parsed.data.articleId ?? null;
    const key = wordEntryKey(parsed.data.word, sentence);

    // Durable per-article cache (F1): any learner with the same L1 tapping the
    // same word in this article gets the stored entry — no AI call, no cold-start
    // penalty. Best-effort: a cache failure falls through to the live lookup.
    if (articleId) {
      try {
        const cached = normalizeWordEntry((await getArticleEntries(articleId, l1))[key], fromLang);
        if (cached) return { entry: cached };
      } catch {
        // fall through to the live lookup
      }
    }

    const entry = await translateWordEntry(parsed.data.word, sentence, fromLang, toLang);
    if (!entry) return { error: "No entry." };
    if (articleId) {
      try {
        await saveArticleEntries(articleId, l1, key, entry);
      } catch {
        // best-effort save; the entry still returns
      }
    }
    return { entry };
  } catch (error) {
    return { error: safeActionError(error, "Could not look up the word.") };
  }
}

const saveWordSchema = z.object({
  word: z.string().min(1).max(80),
  gloss: z.string().max(200).nullish(),
  grammar: grammaticalMetadataSchema.nullish(),
  context: z.string().max(500).nullish(),
  articleId: z.string().max(80).nullish(),
  // The Learn content language the word was met in ("en"|"es"|"fr"). Optional —
  // when omitted, resolved from the article (if given) or the learner's current
  // content-language preference, so older callers keep working.
  language: z.string().max(8).nullish(),
});

/** Save a word into the learner's Personal Language Graph (idempotent per
 *  lemma + content language). A single tap promotes the word to active
 *  learning (`confirmed: true`). `limitReached: true` means the learner hit
 *  their configurable daily cap. */
export async function saveWordAction(
  input: z.infer<typeof saveWordSchema>,
): Promise<{ ok: true; confirmed: boolean } | { error: string; limitReached?: boolean; limit?: number }> {
  const parsed = saveWordSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid word." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle<{ preferences: { learn?: { dailySaveLimit?: number } } | null }>();
    const dailyLimit = prof?.preferences?.learn?.dailySaveLimit ?? DEFAULT_DAILY_SAVE_LIMIT;
    const language = await resolveWordLanguage(supabase, userId, parsed.data.language, parsed.data.articleId);
    // Prefer the sentence-context lemma returned with the visible details. Older
    // callers do not send grammar, so they retain the durable lemmatizer fallback.
    let lemma = parsed.data.grammar?.lemma ? normalizeWord(parsed.data.grammar.lemma) : "";
    if (!lemma) {
      const lemmaMap = await lemmatize([parsed.data.word]);
      lemma = lemmaMap[normalizeWord(parsed.data.word)] ?? normalizeWord(parsed.data.word);
    }
    const grammar = normalizeGrammaticalMetadata({
      ...(parsed.data.grammar ?? EMPTY_GRAMMATICAL_METADATA),
      lemma: parsed.data.grammar?.lemma ?? lemma,
    }, language);
    return await saveWord(
      supabase,
      userId,
      { ...parsed.data, lemma, grammar },
      new Date(),
      dailyLimit,
      language,
    );
  } catch (error) {
    return { error: safeActionError(error, "Could not save the word.") };
  }
}

// --- The Personal Language Graph: harvest + spaced review (Phase D / U7) ---

/**
 * Record reading: harvest the article's clean leveled words, lemmatize them
 * (durably cached), and deposit passive exposure into the learner's graph. Called
 * fire-and-forget when an article opens; never blocks reading.
 */
export async function harvestArticleAction(
  input: z.infer<typeof articleGlossInputSchema>,
): Promise<{ ok: true; saved: Record<string, WordStatus> } | { error: string }> {
  const parsed = articleGlossInputSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid article." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const src = await getArticleGlossSource(parsed.data.articleId, "en");
    if (!src) return { ok: true, saved: {} };
    if (parsed.data.articleText !== src.text) return { ok: true, saved: {} };
    const paragraphs = parsed.data.articleText.split(/\n+/).filter(Boolean);

    const candidates = harvestCandidates(paragraphs, src.language)
      .filter((w) => !isAutoKnownWord(w))
      .slice(0, MAX_HARVEST_WORDS);
    if (candidates.length === 0) return { ok: true, saved: {} };

    const contextByWord = firstContextFor(candidates, paragraphs);
    const lemmaMap = await lemmatize(candidates);
    const items = candidates.map((w) => ({ lemma: lemmaMap[w] ?? w, display: w, sentence: contextByWord.get(w) }));
    await harvestWords(supabase, userId, items, parsed.data.articleId, src.language);
    // Move heavily-exposed words into active review — never straight to "known"
    // (vocab pipeline tier-1: exposure alone is not proof of recall).
    await promoteExposedWords(supabase, userId, new Date());
    const savedByLemma = await getWordStatuses(
      supabase,
      userId,
      items.map((item) => item.lemma),
      src.language,
    );
    const saved: Record<string, WordStatus> = {};
    for (const item of items) {
      const status = savedByLemma[normalizeWord(item.lemma)];
      if (status) saved[item.display] = status;
    }
    return { ok: true, saved };
  } catch (error) {
    console.error("[teaching] harvestArticleAction failed", error);
    return { error: safeActionError(error, "Could not record reading.") };
  }
}

/** Words due for spaced-repetition review right now (warm retrieval).
 *  `language`, when given, scopes to one Learn content language. */
export async function getDueReviewsAction(
  language?: string,
): Promise<{ reviews: DueReview[] } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const reviews = await getDueReviews(
      supabase,
      userId,
      new Date(),
      20,
      isLearnLang(language) ? language : undefined,
    );
    return { reviews };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your reviews.") };
  }
}

const gradeSchema = z.object({
  lemma: z.string().min(1).max(80),
  grade: z.number().int().min(0).max(5),
  language: z.string().max(8).nullish(),
});

/** Grade a reviewed word (0..5); reschedules its SRS and graduates it to known. */
export async function gradeReviewAction(
  input: z.infer<typeof gradeSchema>,
): Promise<
  | {
      ok: true;
      graduated: boolean;
      nextSrs: DueReview["srs"];
      nextStatus: WordStatus;
      undoToken: string | null;
    }
  | { error: string }
> {
  const parsed = gradeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid review." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const result = await gradeReview(
      supabase,
      userId,
      parsed.data.lemma,
      parsed.data.grade,
      new Date(),
      isLearnLang(parsed.data.language) ? parsed.data.language : undefined,
    );
    if ("error" in result) return result;
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.OPENROUTER_API_KEY;
    const undoToken = secret
      ? sealReviewUndoToken(
          {
            version: 1,
            userId,
            wordId: result.undo.wordId,
            issuedAt: Date.now(),
            before: result.undo.before,
            after: result.undo.after,
          },
          secret,
        )
      : null;
    return {
      ok: true,
      graduated: result.graduated,
      nextSrs: result.nextSrs,
      nextStatus: result.nextStatus,
      undoToken,
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not save the review.") };
  }
}

const undoReviewSchema = z.object({ token: z.string().min(40).max(8_000) });

export async function undoReviewAction(
  input: z.infer<typeof undoReviewSchema>,
): Promise<{ ok: true; srs: DueReview["srs"]; status: WordStatus } | { error: string }> {
  const parsed = undoReviewSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid undo request." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.OPENROUTER_API_KEY;
    if (!secret) return { error: "Undo is unavailable." };
    const payload = openReviewUndoToken(parsed.data.token, secret, userId);
    if (!payload) return { error: "This undo has expired." };
    return await undoReview(supabase, userId, {
      wordId: payload.wordId,
      before: payload.before,
      after: payload.after,
    });
  } catch (error) {
    return { error: safeActionError(error, "Could not undo the review.") };
  }
}

// --- Onboarding / activation (Phase G / U12) ---

/** A clean feed search term from an interest label ("Space & science" → "Space"). */
function feedTopicFromInterest(interest: string): string {
  const first = interest.split("&")[0].trim().split(/\s+/)[0];
  return (first || interest).slice(0, 40);
}

const onboardSchema = z.object({
  interest: z.string().min(1).max(60),
  level: cefrSchema,
});

/**
 * Finish Learn placement: persist the level + chosen interest, warm the first
 * topic feed (so the first open is a cache hit), and return the seeded topic.
 */
export async function completeOnboardingAction(
  input: z.infer<typeof onboardSchema>,
): Promise<{ ok: true; topic: string } | { error: string }> {
  const parsed = onboardSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid placement." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const topic = feedTopicFromInterest(parsed.data.interest);

    const prof = await readLearnProfile(supabase, userId);
    const context = feedContextFromProfile(prof);
    const currentLevels =
      context.learn.levelByLanguage && typeof context.learn.levelByLanguage === "object"
        ? (context.learn.levelByLanguage as Record<string, unknown>)
        : {};
    const preferences = {
      ...(prof.preferences ?? {}),
      learn: {
        ...context.learn,
        onboarded: true,
        topic,
        contentLanguage: context.language,
        levelByLanguage: { ...currentLevels, [context.language]: parsed.data.level },
      },
    };

    const { error } = await supabase
      .from("profiles")
      .update({ cefr_level: parsed.data.level, preferences })
      .eq("id", userId);
    if (error) return { error: error.message };

    // Warm the first feed so the learner's first open is instant (best-effort).
    try {
      await getFeed(topic, parsed.data.level, context.language, { tuning: context.tuning });
    } catch {
      /* non-fatal */
    }
    // Invalidate the cached /learn route: it conditionally redirects to onboarding,
    // and a prefetch from the nav captured that redirect BEFORE this write. Without
    // this, "Start reading" replays the stale redirect → an onboarding loop.
    revalidatePath("/learn");
    return { ok: true, topic };
  } catch (error) {
    return { error: safeActionError(error, "Could not finish setup.") };
  }
}

export interface OnboardingProgress {
  placement: boolean;
  firstSave: boolean;
  firstConversation: boolean;
  pushOn: boolean;
}

/** Derive the get-started checklist from real events (no stub). */
export async function getOnboardingProgressAction(): Promise<
  { progress: OnboardingProgress } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const [prof, words, convos, push] = await Promise.all([
      supabase.from("profiles").select("preferences, cefr_level").eq("id", userId).maybeSingle<{
        preferences: { learn?: { onboarded?: boolean } } | null;
        cefr_level: string | null;
      }>(),
      supabase.from("word_knowledge").select("*", { count: "exact", head: true }).eq("user_id", userId),
      supabase
        .from("history")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("mode", "teaching"),
      supabase.from("push_subscriptions").select("*", { count: "exact", head: true }).eq("user_id", userId),
    ]);

    return {
      progress: {
        placement: Boolean(prof.data?.preferences?.learn?.onboarded) || Boolean(prof.data?.cefr_level),
        firstSave: (words.count ?? 0) > 0,
        firstConversation: (convos.count ?? 0) > 0,
        pushOn: (push.count ?? 0) > 0,
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your progress.") };
  }
}

// A word promoted to "learning"/"known" by passive exposure (never explicitly
// tapped) has no gloss — harvestWords/promoteExposedWords never set one. The
// Vocabulary tab hides the blank line, but the flashcard deck reveals it with
// `gloss || word` in the meantime, so it is safe to serve unfilled. F3: fill it
// in the BACKGROUND after the response is sent (scheduleVocabGlossFill below) —
// translate FROM the word's own content language INTO the learner's resolved
// language, then cache it back onto word_knowledge so the next load is free.
// Capped so a learner with hundreds of gloss-less words doesn't trigger a huge
// batch on one request — it just fills in a little more each time.
const MAX_VOCAB_GLOSS_FILL = 60;

async function fillMissingGlosses(userId: string, words: VocabularyWord[], toLang: string): Promise<void> {
  const missing = words.filter((w) => !w.gloss).slice(0, MAX_VOCAB_GLOSS_FILL);
  if (missing.length === 0) return;

  const admin = createAdminClient();
  const byLang = new Map<string, VocabularyWord[]>();
  for (const w of missing) {
    const list = byLang.get(w.language) ?? [];
    list.push(w);
    byLang.set(w.language, list);
  }

  const fresh = new Map<string, string>(); // `${language}|${lemma}` -> gloss
  // Sequential, not Promise.all — this runs in the background (after()) and
  // must not fan out on the shared AI semaphore.
  for (const [lang, group] of byLang.entries()) {
    const glosses = await translateWords(
      group.map((w) => w.lemma),
      languageName(lang),
      toLang,
    );
    for (const w of group) {
      const gloss = glosses[w.lemma];
      if (gloss) fresh.set(`${lang}|${w.lemma}`, gloss);
    }
  }
  if (fresh.size === 0) return;

  await Promise.all(
    Array.from(fresh.entries()).map(([key, gloss]) => {
      const [lang, lemma] = key.split("|");
      return admin.from("word_knowledge").update({ gloss }).eq("user_id", userId).eq("language", lang).eq("lemma", lemma);
    }),
  );
}

/**
 * F3: run the gloss fill AFTER the response is sent, so the Vocabulary tab
 * serves at DB speed even when stored words are missing glosses. Guarded like
 * every background AI path: kill switch, a short per-user lock (double-open of
 * the tab must not double-spend), and the shared warm budget sized to the
 * actual chunk count. Best-effort; the serve already returned.
 */
function scheduleVocabGlossFill(userId: string, words: VocabularyWord[], toLang: string): void {
  const missing = words.filter((w) => !w.gloss);
  if (warmDisabled() || missing.length === 0) return;
  after(async () => {
    try {
      if (!(await acquireWarmLock(`vocabfill:${userId}`, 120))) return;
      const cost = Math.max(1, Math.ceil(Math.min(missing.length, MAX_VOCAB_GLOSS_FILL) / GLOSS_CHUNK_SIZE));
      if (!(await consumeWarmBudget(cost))) return;
      await fillMissingGlosses(userId, words, toLang);
    } catch (error) {
      console.error("[teaching] scheduleVocabGlossFill failed", error);
    }
  });
}

/** The learner's saved words + real counts + the honest vocab horizon.
 *  `language`, when given ("en"|"es"|"fr"), scopes every part of this to one
 *  Learn content language — the Dashboard and Study Plan pages pass the
 *  currently-viewed exam's language (contentLanguageForExam), and the Learn
 *  Vocabulary tab passes its active feed language; called with no argument,
 *  every language is included. */
export async function getVocabularyAction(language?: string, unknownOffset = 0): Promise<
  | { words: VocabularyWord[]; stats: VocabularyStats; horizon: VocabHorizonData; unknown: { words: UnknownWord[]; totalCount: number } }
  | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const lang = isLearnLang(language) ? language : undefined;

    const [vocab, graph, dueCount, unknown] = await Promise.all([
      getVocabulary(supabase, userId, lang),
      getGraphStats(supabase, userId, lang),
      getDueReviewCount(supabase, userId, new Date(), lang),
      getUnknownWords(supabase, userId, 24, lang, unknownOffset),
    ]);
    // Resolve the gloss target language IN-REQUEST (request-scoped), only when
    // something actually needs filling; the fill itself runs post-response.
    if (!warmDisabled() && vocab.words.some((w) => !w.gloss)) {
      const toLang = languageName(await resolveNativeLang(supabase, userId));
      scheduleVocabGlossFill(userId, vocab.words, toLang);
    }
    const horizon = computeHorizon({
      wordsKnown: graph.known,
      learning: graph.learning,
      exposed: graph.exposed,
      dueCount,
    });
    return { words: vocab.words, stats: vocab.stats, horizon, unknown };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your words.") };
  }
}
