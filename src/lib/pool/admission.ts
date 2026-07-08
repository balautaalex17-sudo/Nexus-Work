// Item-bank admission gate (Phase B, U5a): generates up to k candidates
// through the SAME `generateExercise` pipeline the live serve path uses,
// judges each with the Sonnet rubric judge (judge.ts), and admits the single
// best candidate iff it clears the bar (see admissionSelect.ts). Called by
// the (future) refill worker and an offline top-up script — NOT by the live
// serve path itself (F3.3: no shortcut generator, no unjudged content ever
// enters the shared pool). This module does not touch fill.ts/serve.ts/
// practice.ts; wiring the refill trigger is a later unit.
//
// Candidate generation runs concurrently (Promise.all), but one candidate's
// generation failure is dropped, never fails the batch. A judge call that
// comes back with null-scored axes (measured ~5% of calls — a transient
// parse/timeout failure, not a property of the item) gets ONE retry before
// the candidate is treated as unusable for this batch.

import "server-only";

import { generateExercise } from "@/lib/exercises/generate";
import { judgeExercise } from "@/lib/pool/judge";
import { selectAdmittable, type JudgedCandidate } from "@/lib/pool/admissionSelect";
import type { Exam, Exercise, PartId } from "@/lib/exercises/types";
import type { WritingGenre } from "@/lib/exercises/writing";

export type { AdmittedItem } from "@/lib/pool/admissionSelect";

const DEFAULT_K = 3;
const MAX_K = 4;

/** Admission bar: avg(authenticity, level) floor. Env POOL_ADMISSION_BAR,
 * default the 2026-07-08 real-paper q25 anchor (see plan KTD3). */
function admissionBar(): number {
  // Blank/whitespace envs must fall back (Number("") === 0 would silently
  // zero the quality bar), and out-of-range values must not brick admission.
  const raw = process.env.POOL_ADMISSION_BAR;
  if (raw === undefined) return 83.5;
  const trimmed = raw.trim();
  if (trimmed === "") return 83.5;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0 || n > 100) return 83.5;
  return n;
}

export interface AdmissionExclude {
  titles: string[];
  topics: string[];
}

/** One candidate generation. Never throws — a failed candidate is dropped,
 * not a batch failure (a flaky generation must not cost the other k-1). */
async function generateCandidate(
  exam: Exam,
  part: PartId,
  exclude?: AdmissionExclude,
  genre?: WritingGenre,
): Promise<Exercise | null> {
  try {
    return await generateExercise({
      exam,
      part,
      excludeTitles: exclude?.titles ?? [],
      excludeTopics: exclude?.topics ?? [],
      genre,
    });
  } catch (error) {
    console.error("[pool] admission candidate generation failed, skipping", {
      exam,
      part,
      message: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

/** Judge one candidate, retrying ONCE if both axes come back null. */
async function judgeWithRetry(exam: Exam, part: PartId, exercise: Exercise): Promise<JudgedCandidate> {
  let result = await judgeExercise(exam, part, exercise);
  if (result.authenticity === null || result.level === null) {
    result = await judgeExercise(exam, part, exercise);
  }
  return { exercise, ...result };
}

/**
 * Generate up to k candidates, judge each, and return the best one iff it
 * clears the admission gate. Returns null on total generation failure, on
 * all-null judge scores, or when the best candidate misses the bar/floor/
 * violation gate — never throws.
 */
export async function admitItem({
  exam,
  part,
  k = DEFAULT_K,
  exclude,
  genre,
}: {
  exam: Exam;
  part: PartId;
  k?: number;
  exclude?: AdmissionExclude;
  genre?: WritingGenre;
}) {
  const count = Math.max(1, Math.min(k, MAX_K));

  const generated = await Promise.all(
    Array.from({ length: count }, () => generateCandidate(exam, part, exclude, genre)),
  );
  const candidates = generated.filter((exercise): exercise is Exercise => exercise !== null);
  if (candidates.length === 0) return null;

  const judged = await Promise.all(candidates.map((exercise) => judgeWithRetry(exam, part, exercise)));
  return selectAdmittable(judged, admissionBar());
}
