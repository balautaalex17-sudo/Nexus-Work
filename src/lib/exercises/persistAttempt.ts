// Shared score -> verify -> explain -> persist pipeline for an auto-marked
// attempt. Extracted from submitAttemptAction so the timed mock can store its
// parts through the SAME logic (mistake-log, AI alt-answer acceptance, cached
// explanations, per-item map). Plain server module (no "use server"): it takes
// the supabase client + userId as args, so it can't be an RPC action and is
// imported by both src/actions/practice.ts and src/actions/mock.ts.

import type { createClient } from "@/lib/supabase/server";
import { partIdByType, type Exercise } from "@/lib/exercises/types";
import { scoreExercise, totalsFromPerItem } from "@/lib/exercises/validators";
import { updateMistakeLog } from "@/lib/exercises/mistakeLog";
import {
  applyAcceptedAnswers,
  collectVerifyItems,
  verifyAlternativeAnswers,
} from "@/lib/exercises/aiCheck";
import { generateExplanations } from "@/lib/exercises/aiExplain";
import { safeActionError } from "@/lib/errors";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

/**
 * The learner's native-language code IF they asked for explanations in their L1
 * (Phase 0b profile preference); otherwise undefined (explanations stay English).
 */
export async function explanationLanguageFor(
  supabase: ServerSupabase,
  userId: string,
): Promise<string | undefined> {
  const { data } = await supabase
    .from("profiles")
    .select("native_language, preferences")
    .eq("id", userId)
    .maybeSingle();
  if (!data) return undefined;
  const prefs = (data.preferences ?? {}) as {
    language?: { explanationsInNativeLanguage?: boolean };
  };
  const wants = prefs.language?.explanationsInNativeLanguage === true;
  const lang = typeof data.native_language === "string" ? data.native_language : "";
  return wants && lang && lang !== "en" ? lang : undefined;
}

/**
 * Score an auto-marked exercise, run alt-answer verification + explanation
 * generation concurrently, and insert one history row. Returns the new id and
 * totals, or an error string on insert failure. Caller is responsible for auth,
 * quota, type guards (writing/speaking are rejected upstream), and revalidation.
 */
export async function persistAttempt(input: {
  supabase: ServerSupabase;
  userId: string;
  exercise: Exercise;
  userAnswers: Record<string, string> | Record<string, string[]>;
  elapsedSec?: number;
  /** Tags the attempt as a homework submission (Phase 7). Null for normal practice. */
  assignmentId?: string;
  /** The pool bank row this exercise was served from (Instant Item Bank U9
   * calibration seam), already verified by the caller against pool_serves.
   * Undefined/null for a live-generated (non-pool) attempt. */
  poolRowId?: string | null;
}): Promise<{ id: string; score: number; maxScore: number } | { error: string }> {
  const { supabase, userId, exercise, userAnswers, elapsedSec, assignmentId, poolRowId } = input;

  const exact = scoreExercise(exercise, userAnswers);
  const verifyItems = collectVerifyItems(
    exercise,
    userAnswers as Record<string, string>,
    exact.perItem,
  );

  const [aiAccepted, explanations] = await Promise.all([
    verifyAlternativeAnswers(verifyItems),
    explanationLanguageFor(supabase, userId).then((lang) =>
      generateExplanations(exercise, userAnswers as Record<string, string>, undefined, lang),
    ),
  ]);

  const perItem = applyAcceptedAnswers(exact.perItem, aiAccepted);
  const { score, maxScore } = totalsFromPerItem(perItem);
  const mistakeLog = updateMistakeLog({
    currentLog: [],
    exercise,
    userAnswers,
    perItem,
  });

  const { data, error } = await supabase
    .from("history")
    .insert({
      user_id: userId,
      exam: exercise.exam,
      part: partIdByType[exercise.type],
      title: exercise.title,
      topic: exercise.topic,
      exercise,
      user_answers: userAnswers,
      per_item: perItem,
      ai_accepted: aiAccepted,
      mistake_log: mistakeLog,
      explanations,
      score,
      max_score: maxScore,
      pool_row_id: poolRowId ?? null,
      ...(typeof elapsedSec === "number" && elapsedSec >= 0
        ? { elapsed_sec: Math.round(elapsedSec) }
        : {}),
      ...(assignmentId ? { assignment_id: assignmentId } : {}),
    })
    .select("id")
    .single();

  if (error) {
    return { error: safeActionError(error, "Could not save the attempt. Try again.") };
  }

  return { id: data.id as string, score, maxScore };
}
