// The pool serve: fetch fresh candidates + the caller's fit signals in
// parallel, rank, validate, record, return — or null, which means "miss,
// generate live exactly like today". Every failure mode inside here resolves
// to null (F4: the pool can slow nothing down and break nothing).

import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { exerciseSchema, type Exam, type Exercise, type PartId } from "@/lib/exercises/types";
import { fetchCandidates, recordServe, retireRow } from "@/lib/pool/store";
import { collectFitSignals } from "@/lib/pool/signals";
import { rankCandidates, type WhyThisFragment } from "@/lib/pool/poolFit";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

export interface PoolServeResult {
  exercise: Exercise;
  why: WhyThisFragment[];
  /** The served bank row's id — the calibration seam (U9). Threaded through to
   * history.pool_row_id so post-submit serve stats can be attributed back to
   * this exact row. */
  rowId: string;
  /** Unserved candidates left for this user AFTER this serve (capped by the
   * fetch window) — the refill's per-user watermark signal. */
  remainingUnseen: number;
}

export async function servePoolExercise(
  supabase: ServerSupabase,
  params: {
    userId: string;
    exam: Exam;
    part: PartId;
    genre: string | null;
    excludeTitles: string[];
    excludeTopics: string[];
  },
): Promise<PoolServeResult | null> {
  try {
    const [candidates, signals] = await Promise.all([
      fetchCandidates(supabase, params),
      collectFitSignals(supabase, params.userId, params.exam, params.part),
    ]);
    if (candidates.length === 0) return null;

    for (const { candidate, why } of rankCandidates(candidates, signals)) {
      // F3.1: a stored row must re-parse before it reaches a learner. A bad
      // row is retired and the next candidate tried; all bad = miss.
      const parsed = exerciseSchema.safeParse(candidate.exercise);
      if (!parsed.success) {
        console.error("[pool] stored row failed schema parse — retiring", {
          rowId: candidate.id,
        });
        await retireRow(candidate.id);
        continue;
      }
      // F1.3: the serve record must be durably written BEFORE the exercise is
      // returned. An unrecorded serve could repeat, so it counts as a miss.
      const recorded = await recordServe(supabase, params.userId, candidate.id);
      if (!recorded) return null;
      return {
        exercise: parsed.data,
        why,
        rowId: candidate.id,
        remainingUnseen: Math.max(0, candidates.length - 1),
      };
    }
    return null;
  } catch (error) {
    console.error("[pool] servePoolExercise failed, falling back to live generation", {
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}
