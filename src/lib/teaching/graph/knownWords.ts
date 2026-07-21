import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeWord } from "@/lib/teaching/words";
import type { DueReview, UnknownWord, VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";
import { initialSrs, isDue, isGraduated, schedule, type SrsState } from "@/lib/teaching/graph/srs";
import {
  hasGrammaticalMetadata,
  mergeGrammaticalMetadata,
  normalizeGrammaticalMetadata,
  type GrammaticalMetadata,
} from "@/lib/teaching/wordDetails";

// The Personal Language Graph read/write layer (U6 + U7 — the keystone table).
// Every call uses the REQUEST-SCOPED supabase client so RLS scopes rows to the
// authenticated user. The lemma is the canonical per-user key (real AI
// lemmatization is computed by the caller and passed in); harvest records passive
// exposure, save records active intent, and SRS schedules review on the same row.

export type { VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";

function parseSrs(raw: unknown, now: Date): SrsState {
  return raw && typeof raw === "object" && Object.keys(raw).length > 0
    ? (raw as SrsState)
    : initialSrs(now);
}

interface WordRow {
  lemma: string;
  display: string | null;
  status: WordStatus;
  gloss: string | null;
  grammar: unknown;
  first_context: string | null;
  created_at: string;
  source_article_id: string | null;
  language: string;
  srs: unknown;
}

interface ArticleMetaRow {
  id: string;
  title: string;
  topic: string;
}

export interface SaveWordInput {
  word: string;
  /** Canonical lemma (AI-lemmatized by the caller); defaults to the surface form. */
  lemma?: string | null;
  gloss?: string | null;
  grammar?: GrammaticalMetadata | null;
  context?: string | null;
  articleId?: string | null;
}

export interface SaveWordResult {
  ok: true;
  /** Whether THIS call promoted the word into active learning. With a 1-tap
   *  threshold this is true on every successful save (unless the daily limit
   *  blocks the promotion). */
  confirmed: boolean;
}

const MIN_TAPS_TO_CONFIRM = 1;

/**
 * Count today's EXPLICIT-save promotions only (rows with save_taps >= 1 — the
 * signature saveWord's promoting tap stamps). Exposure promotions from
 * promoteExposedWords also stamp learning_started_at but never touch
 * save_taps (it stays at its column default, 0), so they're excluded here and
 * don't consume the learner's configurable daily save budget — that budget is
 * meant for deliberate saves only, not background reading.
 */
async function countPromotedToday(
  supabase: SupabaseClient,
  userId: string,
  now: Date,
): Promise<{ count: number } | { error: string }> {
  const startOfDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString();
  const { count, error } = await supabase
    .from("word_knowledge")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("learning_started_at", startOfDay)
    .gte("save_taps", 1);
  if (error) return { error: error.message };
  return { count: count ?? 0 };
}

/**
 * Save a word into the graph. Idempotent per (user, lemma). A word already in
 * active learning/known just bumps times_seen (unchanged behaviour). A 'new'
 * (merely harvested, or never-before-seen) word promotes to 'learning' on a
 * SINGLE explicit save. The promoting tap is subject to the learner's
 * configurable daily save limit; hitting the limit still records the tap on an
 * existing row but returns limitReached: true — never a silent no-op.
 */
export async function saveWord(
  supabase: SupabaseClient,
  userId: string,
  input: SaveWordInput,
  now: Date,
  dailyLimit: number,
  language: string,
): Promise<SaveWordResult | { error: string; limitReached?: boolean; limit?: number }> {
  const lemma = normalizeWord(input.lemma || input.grammar?.lemma || input.word);
  if (!lemma) return { error: "Empty word." };
  const display = input.word.trim().slice(0, 80);
  const context = input.context?.trim().slice(0, 500) || null;
  const gloss = input.gloss?.trim() || null;

  const { data: existing } = await supabase
    .from("word_knowledge")
    .select("id, first_context, gloss, grammar, times_seen, status, save_taps")
    .eq("user_id", userId)
    .eq("lemma", lemma)
    .eq("language", language)
    .maybeSingle<{
      id: string;
      first_context: string | null;
      gloss: string | null;
      grammar: unknown;
      times_seen: number;
      status: WordStatus;
      save_taps: number;
    }>();

  // Already active: idempotent bump, no re-confirmation needed (unchanged).
  if (existing && existing.status !== "new") {
    const patch: Record<string, unknown> = {
      last_seen: now.toISOString(),
      times_seen: (existing.times_seen ?? 1) + 1,
    };
    if (gloss) patch.gloss = gloss;
    if (context) patch.first_context = context;
    if (input.articleId) patch.source_article_id = input.articleId;
    if (input.grammar && hasGrammaticalMetadata(input.grammar)) {
      patch.grammar = mergeGrammaticalMetadata(existing.grammar, input.grammar, language);
    }
    const { error } = await supabase.from("word_knowledge").update(patch).eq("id", existing.id);
    if (error) return { error: error.message };
    return { ok: true, confirmed: true };
  }

  const nextTaps = (existing?.save_taps ?? 0) + 1;
  const confirming = nextTaps >= MIN_TAPS_TO_CONFIRM;

  if (confirming) {
    const promoted = await countPromotedToday(supabase, userId, now);
    if ("error" in promoted) {
      return { error: "Could not verify your daily limit — try again." };
    }
    if (promoted.count >= dailyLimit) {
      // With a 1-tap threshold a brand-new lemma can confirm on its first tap,
      // so `existing` may be null here — nothing to record in that case; the
      // learner just retries after the limit resets.
      if (existing) {
        const { error } = await supabase
          .from("word_knowledge")
          .update({ save_taps: nextTaps })
          .eq("id", existing.id);
        if (error) return { error: error.message };
      }
      return { error: "Daily save limit reached.", limitReached: true, limit: dailyLimit };
    }
  }

  const patch: Record<string, unknown> = {
    last_seen: now.toISOString(),
    save_taps: nextTaps,
  };
  if (existing) patch.times_seen = (existing.times_seen ?? 1) + 1;
  if (gloss) patch.gloss = gloss;
  if (context) patch.first_context = context;
  if (input.articleId) patch.source_article_id = input.articleId;
  if (input.grammar && hasGrammaticalMetadata(input.grammar)) {
    patch.grammar = mergeGrammaticalMetadata(existing?.grammar, input.grammar, language);
  }
  if (confirming) {
    patch.status = "learning";
    patch.srs = initialSrs(now);
    patch.learning_started_at = now.toISOString();
  }

  if (existing) {
    const { error } = await supabase.from("word_knowledge").update(patch).eq("id", existing.id);
    if (error) return { error: error.message };
    return { ok: true, confirmed: confirming };
  }

  const { error } = await supabase.from("word_knowledge").insert({
    user_id: userId,
    lemma,
    display,
    language,
    status: confirming ? "learning" : "new",
    gloss,
    grammar: normalizeGrammaticalMetadata(input.grammar, language),
    first_context: context,
    source_article_id: input.articleId ?? null,
    save_taps: nextTaps,
    ...(confirming ? { srs: initialSrs(now), learning_started_at: now.toISOString() } : {}),
  });
  if (error) return { error: error.message };
  return { ok: true, confirmed: confirming };
}

/** The learner's saved words (most recent first) + real counts for the tab.
 *  `language`, when given, scopes to one Learn content language ("en"|"es"|"fr")
 *  — otherwise every language is included (the existing cross-language view). */
export async function getVocabulary(
  supabase: SupabaseClient,
  userId: string,
  language?: string,
): Promise<{ words: VocabularyWord[]; stats: VocabularyStats }> {
  // Show words the learner engaged with (saved → learning, or now known), not the
  // hundreds of words passively harvested from reading (those feed the graph/
  // horizon, not this list).
  let query = supabase
    .from("word_knowledge")
    .select("lemma, display, status, gloss, grammar, first_context, created_at, source_article_id, language, srs")
    .eq("user_id", userId)
    .in("status", ["learning", "known"]);
  if (language) query = query.eq("language", language);
  const { data } = await query.order("created_at", { ascending: false }).limit(500).returns<WordRow[]>();

  const rows = data ?? [];

  // One extra round-trip to attach each word's source article (title + topic),
  // so the tab can group by topic and link back to where the word was met.
  const articleIds = Array.from(new Set(rows.map((r) => r.source_article_id).filter((id): id is string => !!id)));
  const articleMeta = new Map<string, ArticleMetaRow>();
  if (articleIds.length > 0) {
    const { data: articles } = await supabase
      .from("leveled_articles")
      .select("id, title, topic")
      .in("id", articleIds)
      .returns<ArticleMetaRow[]>();
    for (const a of articles ?? []) articleMeta.set(a.id, a);
  }

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const now = new Date();
  const words: VocabularyWord[] = rows.map((r) => {
    const article = r.source_article_id ? articleMeta.get(r.source_article_id) : undefined;
    const srs = parseSrs(r.srs, now);
    return {
      word: r.display ?? r.lemma,
      lemma: r.lemma,
      language: r.language,
      gloss: r.gloss ?? "",
      grammar: normalizeGrammaticalMetadata(r.grammar, r.language),
      status: r.status,
      sentence: r.first_context ?? "",
      topic: article?.topic ?? "",
      articleId: r.source_article_id,
      articleTitle: article?.title ?? null,
      review: {
        due: isDue(srs, now),
        srs,
      },
    };
  });
  const stats: VocabularyStats = {
    known: rows.filter((r) => r.status === "known").length,
    learning: rows.filter((r) => r.status !== "known").length,
    thisWeek: rows.filter((r) => new Date(r.created_at).getTime() >= weekAgo).length,
  };
  return { words, stats };
}

/** Statuses for a set of lemmas in one content language (so the reader can mark
 *  already-saved words without cross-language lemma collisions). */
export async function getWordStatuses(
  supabase: SupabaseClient,
  userId: string,
  lemmas: string[],
  language: string,
): Promise<Record<string, WordStatus>> {
  const uniq = Array.from(new Set(lemmas.map(normalizeWord).filter(Boolean)));
  if (uniq.length === 0) return {};
  const { data } = await supabase
    .from("word_knowledge")
    .select("lemma, status")
    .eq("user_id", userId)
    .eq("language", language)
    .in("lemma", uniq)
    .returns<{ lemma: string; status: WordStatus }[]>();
  const out: Record<string, WordStatus> = {};
  for (const r of data ?? []) out[r.lemma] = r.status;
  return out;
}

export interface HarvestItem {
  lemma: string;
  display: string;
  /** The sentence this word was actually found in — carried through so newly
   * harvested (and previously context-less) words get a real usage example. */
  sentence?: string;
}

/**
 * Record passive exposure to a set of harvested (lemmatized) words: insert words
 * the learner has never met as 'new', and bump times_seen on ones already in the
 * graph (one round-trip via bump_word_exposure). Never downgrades a saved/known
 * word. Clean leveled-article text only — STT words are gated out (KTD5).
 */
export async function harvestWords(
  supabase: SupabaseClient,
  userId: string,
  items: HarvestItem[],
  articleId: string | null,
  language: string,
): Promise<void> {
  const byLemma = new Map<string, string>();
  const contextByLemma = new Map<string, string>();
  for (const it of items) {
    const l = normalizeWord(it.lemma);
    if (!l || l.length < 3) continue;
    if (!byLemma.has(l)) byLemma.set(l, it.display.trim().slice(0, 80));
    if (it.sentence && !contextByLemma.has(l)) contextByLemma.set(l, it.sentence);
  }
  const lemmas = [...byLemma.keys()];
  if (lemmas.length === 0) return;

  const { data: existing } = await supabase
    .from("word_knowledge")
    .select("lemma, first_context")
    .eq("user_id", userId)
    .eq("language", language)
    .in("lemma", lemmas)
    .returns<{ lemma: string; first_context: string | null }[]>();
  const have = new Set((existing ?? []).map((r) => r.lemma));
  const missingContext = new Set((existing ?? []).filter((r) => !r.first_context).map((r) => r.lemma));

  const toInsert = lemmas
    .filter((l) => !have.has(l))
    .map((l) => ({
      user_id: userId,
      lemma: l,
      display: byLemma.get(l) ?? l,
      language,
      status: "new" as const,
      source_article_id: articleId,
      first_context: contextByLemma.get(l) ?? null,
    }));
  if (toInsert.length > 0) await supabase.from("word_knowledge").insert(toInsert);

  const toBump = lemmas.filter((l) => have.has(l));
  if (toBump.length > 0) await supabase.rpc("bump_word_exposure", { p_lemmas: toBump, p_language: language });

  // Self-heal older rows that were promoted before we captured a sentence —
  // whenever the word turns up again, backfill it (best-effort, non-blocking).
  const toBackfill = toBump.filter((l) => missingContext.has(l) && contextByLemma.has(l));
  if (toBackfill.length > 0) {
    await Promise.allSettled(
      toBackfill.map((l) =>
        supabase
          .from("word_knowledge")
          .update({ first_context: contextByLemma.get(l) })
          .eq("user_id", userId)
          .eq("language", language)
          .eq("lemma", l)
          .is("first_context", null),
      ),
    );
  }
}

interface ReviewRow {
  lemma: string;
  display: string | null;
  gloss: string | null;
  first_context: string | null;
  srs: unknown;
}

interface ReviewRowWithLang extends ReviewRow {
  language: string;
}

export interface ReviewStateSnapshot {
  srs: SrsState;
  status: WordStatus;
  lastSeen: string;
}

export interface ReviewUndoSnapshot {
  wordId: string;
  before: ReviewStateSnapshot;
  after: ReviewStateSnapshot;
}

/** Words in active review whose SRS due date has arrived (warm retrieval).
 *  `language`, when given, scopes to one Learn content language. */
export async function getDueReviews(
  supabase: SupabaseClient,
  userId: string,
  now: Date,
  limit = 20,
  language?: string,
): Promise<DueReview[]> {
  let query = supabase
    .from("word_knowledge")
    .select("lemma, display, gloss, first_context, srs, language")
    .eq("user_id", userId)
    .eq("status", "learning")
    // A gloss-less row (harvestWords never sets one) would render the review
    // card's prompt as `gloss || word` — the word shown as its own
    // "translation," a degenerate recall check that risks graduating a word
    // to "known" without ever testing it. Self-healing: a single tap-save on
    // a learning word stores its gloss via saveWord's keep-first-gloss patch,
    // which makes it reviewable again.
    .not("gloss", "is", null);
  if (language) query = query.eq("language", language);
  const { data } = await query
    .order("last_seen", { ascending: true })
    .limit(200)
    .returns<ReviewRowWithLang[]>();

  const due = (data ?? [])
    .filter((r) => isDue(parseSrs(r.srs, now), now))
    .slice(0, limit);
  return due.map((r) => ({
    lemma: r.lemma,
    word: r.display ?? r.lemma,
    gloss: r.gloss ?? "",
    sentence: r.first_context ?? "",
    language: r.language,
    srs: parseSrs(r.srs, now),
  }));
}

/** Count of words due for review right now (for the home recap / horizon).
 *  `language`, when given, scopes to one Learn content language. */
export async function getDueReviewCount(
  supabase: SupabaseClient,
  userId: string,
  now: Date,
  language?: string,
): Promise<number> {
  let query = supabase
    .from("word_knowledge")
    .select("srs")
    .eq("user_id", userId)
    .eq("status", "learning")
    // Must stay consistent with getDueReviews' gloss filter — this count
    // feeds the "Review N words" CTA, and a gloss-less row would inflate it
    // past what the deck actually serves (see getDueReviews for the
    // degenerate-card rationale).
    .not("gloss", "is", null);
  if (language) query = query.eq("language", language);
  const { data } = await query.limit(500).returns<{ srs: unknown }[]>();
  return (data ?? []).filter((r) => isDue(parseSrs(r.srs, now), now)).length;
}

/**
 * Apply a review grade (0..5) to a word: reschedule its SRS and, if it has been
 * recalled enough, graduate it to 'known'. Idempotent-safe per call.
 */
export async function gradeReview(
  supabase: SupabaseClient,
  userId: string,
  lemma: string,
  grade: number,
  now: Date,
  language?: string,
): Promise<
  | {
      ok: true;
      graduated: boolean;
      nextSrs: SrsState;
      nextStatus: WordStatus;
      undo: ReviewUndoSnapshot;
    }
  | { error: string }
> {
  const l = normalizeWord(lemma);
  let query = supabase
    .from("word_knowledge")
    .select("id, srs, status, last_seen")
    .eq("user_id", userId)
    .eq("lemma", l);
  if (language) query = query.eq("language", language);
  const { data: row } = await query.maybeSingle<{
    id: string;
    srs: unknown;
    status: WordStatus;
    last_seen: string;
  }>();
  if (!row) return { error: "Word not found." };

  const previousSrs = parseSrs(row.srs, now);
  const next = schedule(previousSrs, grade, now);
  const graduated = isGraduated(next);
  const nextStatus: WordStatus = graduated ? "known" : "learning";
  const nextLastSeen = now.toISOString();
  const patch: Record<string, unknown> = { srs: next, status: nextStatus, last_seen: nextLastSeen };

  const { error } = await supabase.from("word_knowledge").update(patch).eq("id", row.id);
  if (error) return { error: error.message };
  return {
    ok: true,
    graduated,
    nextSrs: next,
    nextStatus,
    undo: {
      wordId: row.id,
      before: { srs: previousSrs, status: row.status, lastSeen: row.last_seen },
      after: { srs: next, status: nextStatus, lastSeen: nextLastSeen },
    },
  };
}

function sameSrs(left: SrsState, right: SrsState): boolean {
  return (
    left.reps === right.reps &&
    left.ease === right.ease &&
    left.intervalDays === right.intervalDays &&
    left.due === right.due &&
    left.lapses === right.lapses
  );
}

function sameInstant(left: string, right: string): boolean {
  return new Date(left).getTime() === new Date(right).getTime();
}

/** Restore only the exact latest state represented by a verified undo token. */
export async function undoReview(
  supabase: SupabaseClient,
  userId: string,
  snapshot: ReviewUndoSnapshot,
): Promise<{ ok: true; srs: SrsState; status: WordStatus } | { error: string }> {
  const { data: row } = await supabase
    .from("word_knowledge")
    .select("srs, status, last_seen")
    .eq("id", snapshot.wordId)
    .eq("user_id", userId)
    .maybeSingle<{ srs: unknown; status: WordStatus; last_seen: string }>();
  if (!row) return { error: "Review not found." };

  const currentSrs = parseSrs(row.srs, new Date());
  if (
    row.status !== snapshot.after.status ||
    !sameInstant(row.last_seen, snapshot.after.lastSeen) ||
    !sameSrs(currentSrs, snapshot.after.srs)
  ) {
    return { error: "This review can no longer be undone." };
  }

  const { data: restored, error } = await supabase
    .from("word_knowledge")
    .update({
      srs: snapshot.before.srs,
      status: snapshot.before.status,
      last_seen: snapshot.before.lastSeen,
    })
    .eq("id", snapshot.wordId)
    .eq("user_id", userId)
    .eq("last_seen", snapshot.after.lastSeen)
    .select("id")
    .maybeSingle<{ id: string }>();
  if (error) return { error: error.message };
  if (!restored) return { error: "This review can no longer be undone." };
  return { ok: true, srs: snapshot.before.srs, status: snapshot.before.status };
}

const EXPOSURE_KNOWN_THRESHOLD = 4;

/**
 * Move heavily-exposed words into active learning: a harvested ('new') word the
 * learner has met at least EXPOSURE_KNOWN_THRESHOLD times — and never needed to
 * look up or save — enters the SAME spaced-repetition rotation as an explicitly
 * saved word (status 'learning' + a fresh SRS state). It only becomes 'known'
 * once it survives real recall checks via gradeReview's isGraduated test (reps>=3
 * AND interval>=21d) — vocab pipeline tier-1: exposure alone must never silently
 * mark a word "known" (recognition != recall). One bulk update.
 */
export async function promoteExposedWords(supabase: SupabaseClient, userId: string, now: Date): Promise<void> {
  await supabase
    .from("word_knowledge")
    .update({ status: "learning", srs: initialSrs(now), learning_started_at: now.toISOString() })
    .eq("user_id", userId)
    .eq("status", "new")
    .gte("times_seen", EXPOSURE_KNOWN_THRESHOLD);
}

export interface GraphStats {
  known: number;
  learning: number;
  /** Distinct harvested words met at least twice (likely-known passive vocab). */
  exposed: number;
}

/** Accurate per-status counts for the vocab horizon (head-only count queries).
 *  `language`, when given, scopes to one Learn content language. */
export async function getGraphStats(
  supabase: SupabaseClient,
  userId: string,
  language?: string,
): Promise<GraphStats> {
  const base = () => {
    let q = supabase.from("word_knowledge").select("*", { count: "exact", head: true }).eq("user_id", userId);
    if (language) q = q.eq("language", language);
    return q;
  };
  const [known, learning, exposed] = await Promise.all([
    base().eq("status", "known"),
    base().eq("status", "learning"),
    base().eq("status", "new").gte("times_seen", 2),
  ]);
  return {
    known: known.count ?? 0,
    learning: learning.count ?? 0,
    exposed: exposed.count ?? 0,
  };
}

/**
 * Passively-harvested but not-yet-engaged ("new"/unknown) words, most-seen
 * first. Callers can pass a positive limit for a preview, or 0 for the full
 * list.
 */
export async function getUnknownWords(
  supabase: SupabaseClient,
  userId: string,
  limit = 24,
  language?: string,
  offset = 0,
): Promise<{ words: UnknownWord[]; totalCount: number }> {
  let listQuery = supabase
    .from("word_knowledge")
    .select("lemma, display, times_seen, first_context, language")
    .eq("user_id", userId)
    .eq("status", "new");
  let countQuery = supabase
    .from("word_knowledge")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "new");
  if (language) {
    listQuery = listQuery.eq("language", language);
    countQuery = countQuery.eq("language", language);
  }
  const orderedListQuery = listQuery.order("times_seen", { ascending: false });
  const dataQuery = limit > 0 ? orderedListQuery.range(offset, offset + limit - 1) : orderedListQuery;
  const [{ data }, { count }] = await Promise.all([
    dataQuery.returns<
        { lemma: string; display: string | null; times_seen: number; first_context: string | null; language: string }[]
      >(),
    countQuery,
  ]);
  return {
    words: (data ?? []).map((r) => ({
      lemma: r.lemma,
      word: r.display ?? r.lemma,
      timesSeen: r.times_seen,
      context: r.first_context ?? "",
      language: r.language,
    })),
    totalCount: count ?? 0,
  };
}
