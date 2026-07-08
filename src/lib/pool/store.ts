// Every pool DB interaction lives here — nothing else in the codebase talks to
// exercise_pool/pool_serves. Reads run on the request-scoped client (RLS);
// writes (insert/retire/count for the fill path) run on the service-role admin
// client because exercise_pool has NO authenticated write policy.
//
// Failure posture (FAILURE contract F4.2): the pool must never break serving.
// Read helpers catch EVERYTHING (including "relation does not exist" before
// migration 0040 is applied) and return empty results. recordServe is the one
// exception: it reports failure via its return value, because a silently
// failed serve record would let the same row re-serve to the same user (F1.1).

import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Exam, PartId } from "@/lib/exercises/types";
import { POOL_PROMPT_VERSION, POOL_SERVE_CANDIDATES } from "@/lib/pool/config";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export interface PoolCell {
  exam: Exam;
  part: PartId;
  genre: string | null;
}

export interface PoolCandidate {
  id: string;
  exercise: unknown;
  title: string;
  topicNormalized: string;
  grammarFocus: string[];
  vocabLemmas: string[];
  difficulty: "support" | "standard" | "stretch" | null;
  createdAt: string;
}

interface PoolRowShape {
  id: string;
  exercise: unknown;
  title: string;
  topic_normalized: string;
  grammar_focus: string[] | null;
  vocab_lemmas: string[] | null;
  difficulty: string | null;
  created_at: string;
}

function toCandidate(row: PoolRowShape): PoolCandidate {
  const difficulty =
    row.difficulty === "support" || row.difficulty === "standard" || row.difficulty === "stretch"
      ? row.difficulty
      : null;
  return {
    id: row.id,
    exercise: row.exercise,
    title: row.title,
    topicNormalized: row.topic_normalized,
    grammarFocus: row.grammar_focus ?? [],
    vocabLemmas: row.vocab_lemmas ?? [],
    difficulty,
    createdAt: row.created_at,
  };
}

/**
 * Pure exclusion filter, exported for the node probe: drops candidates whose
 * title or normalized topic collides with the caller's recent history. Applied
 * in JS (not in the SQL `.or()`) so exotic titles can't break the query string.
 */
export function filterExcluded(
  candidates: PoolCandidate[],
  excludeTitles: string[],
  excludeTopics: string[],
): PoolCandidate[] {
  const titles = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));
  const topics = new Set(excludeTopics.map((t) => t.trim().toLowerCase()));
  return candidates.filter(
    (c) =>
      !titles.has(c.title.trim().toLowerCase()) &&
      !topics.has(c.topicNormalized.trim().toLowerCase()),
  );
}

/**
 * Shared (tier-1) candidates for a cell that this user has never been served,
 * excluding rows colliding with their recent history. Empty array on ANY
 * failure — a missing table or DB error must degrade to live generation.
 */
export async function fetchCandidates(
  supabase: ServerSupabase,
  params: {
    userId: string;
    exam: Exam;
    part: PartId;
    genre?: string | null;
    excludeTitles: string[];
    excludeTopics: string[];
  },
): Promise<PoolCandidate[]> {
  try {
    let query = supabase
      .from("exercise_pool")
      .select("id, exercise, title, topic_normalized, grammar_focus, vocab_lemmas, difficulty, created_at")
      .eq("exam", params.exam)
      .eq("part", params.part)
      .is("user_id", null)
      .is("retired_at", null)
      .eq("prompt_version", POOL_PROMPT_VERSION)
      .order("created_at", { ascending: true })
      .limit(POOL_SERVE_CANDIDATES);
    query = params.genre ? query.eq("genre", params.genre) : query.is("genre", null);
    const { data, error } = await query;
    if (error || !data || data.length === 0) return [];

    const candidateIds = data.map((row) => row.id as string);
    const { data: served, error: servesError } = await supabase
      .from("pool_serves")
      .select("row_id")
      .eq("user_id", params.userId)
      .in("row_id", candidateIds);
    if (servesError) return [];
    const servedIds = new Set((served ?? []).map((row) => row.row_id as string));

    const fresh = (data as PoolRowShape[]).filter((row) => !servedIds.has(row.id)).map(toCandidate);
    return filterExcluded(fresh, params.excludeTitles, params.excludeTopics);
  } catch (error) {
    console.error("[pool] fetchCandidates failed, falling back to live generation", {
      message: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

/**
 * Record that this user was served this row. MUST be awaited before returning
 * the exercise; `false` means the serve is NOT safely recorded and the caller
 * must treat the row as a miss (fall through to live generation) so a repeat
 * can never happen (F1.1/F1.3).
 */
export async function recordServe(
  supabase: ServerSupabase,
  userId: string,
  rowId: string,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("pool_serves")
      .insert({ user_id: userId, row_id: rowId });
    if (error) {
      console.error("[pool] recordServe failed", { rowId, message: error.message });
      return false;
    }
    return true;
  } catch (error) {
    console.error("[pool] recordServe threw", {
      rowId,
      message: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

/** Retire a row (bad parse, stale content). Admin client: no user write policy. */
export async function retireRow(rowId: string): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin
      .from("exercise_pool")
      .update({ retired_at: new Date().toISOString() })
      .eq("id", rowId);
  } catch (error) {
    console.error("[pool] retireRow failed", {
      rowId,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * One admin read serving the whole fill decision: how many live rows the cell
 * holds (count = titles.length) and which titles/topics a new row must avoid.
 * `count: -1` on any failure — the fill treats that as "nothing to fill into".
 */
export async function cellContents(
  cell: PoolCell,
): Promise<{ count: number; titles: string[]; topics: string[] }> {
  try {
    const admin = createAdminClient();
    let query = admin
      .from("exercise_pool")
      .select("title, topic_normalized")
      .eq("exam", cell.exam)
      .eq("part", cell.part)
      .is("user_id", null)
      .is("retired_at", null)
      .eq("prompt_version", POOL_PROMPT_VERSION);
    query = cell.genre ? query.eq("genre", cell.genre) : query.is("genre", null);
    const { data, error } = await query;
    if (error || !data) return { count: -1, titles: [], topics: [] };
    return {
      count: data.length,
      titles: data.map((row) => row.title as string),
      topics: Array.from(new Set(data.map((row) => row.topic_normalized as string))),
    };
  } catch {
    return { count: -1, titles: [], topics: [] };
  }
}

/**
 * Refill lock (fill path only): at most one paid admission batch per cell at
 * a time. Acquire is one atomic RPC (insert, or take over an EXPIRED lock);
 * any error reads as "not acquired" so a DB hiccup can never double-spend.
 */
export async function acquireRefillLock(cellKey: string): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("acquire_pool_refill_lock", { p_cell_key: cellKey });
    if (error) {
      console.error("[pool] acquireRefillLock failed", { message: error.message });
      return false;
    }
    return data === true;
  } catch (error) {
    console.error("[pool] acquireRefillLock threw", {
      message: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}

/** Best-effort release; a crashed holder is covered by the lock's expiry. */
export async function releaseRefillLock(cellKey: string): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("pool_refill_locks").delete().eq("cell_key", cellKey);
  } catch {
    // Expiry covers it.
  }
}

/** Insert a freshly generated + validated row (fill path only). */
export async function insertPoolRow(row: {
  exam: Exam;
  part: PartId;
  genre: string | null;
  exercise: unknown;
  title: string;
  topicNormalized: string;
  grammarFocus: string[] | null;
  vocabLemmas: string[] | null;
  difficulty: "support" | "standard" | "stretch" | null;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("exercise_pool").insert({
      exam: row.exam,
      part: row.part,
      genre: row.genre,
      exercise: row.exercise,
      title: row.title,
      topic_normalized: row.topicNormalized,
      grammar_focus: row.grammarFocus,
      vocab_lemmas: row.vocabLemmas,
      difficulty: row.difficulty,
      prompt_version: POOL_PROMPT_VERSION,
    });
    if (error) {
      console.error("[pool] insertPoolRow failed", { message: error.message });
    }
  } catch (error) {
    console.error("[pool] insertPoolRow threw", {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
