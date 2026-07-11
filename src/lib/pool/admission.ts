// Item-bank admission gate (Phase B, U5a; critique-revise added Phase C, U7):
// generates up to k candidates through the SAME `generateExercise` pipeline
// the live serve path uses, judges each with the Sonnet rubric judge
// (judge.ts), and admits the single best candidate iff it clears the bar (see
// admissionSelect.ts). When nothing clears the bar outright, the single best
// NEAR-MISS candidate (avg >= 75, at most one flagged violation) gets ONE
// targeted revision (revise.ts) before the batch is given up on — the offline
// gap-fill experiment showed a judge-notes-driven minimal edit reliably
// converts a single-defect near-miss, while a multi-violation paper is
// whack-a-mole and must NOT be revised. Called by the (future) refill worker
// and an offline top-up script — NOT by the live serve path itself (F3.3: no
// shortcut generator, no unjudged content ever enters the shared pool). This
// module does not touch fill.ts/serve.ts/practice.ts; wiring the refill
// trigger is a later unit.
//
// Candidate generation runs concurrently (Promise.all), but one candidate's
// generation failure is dropped, never fails the batch. A judge call that
// comes back with null-scored axes (measured ~5% of calls — a transient
// parse/timeout failure, not a property of the item) gets ONE retry before
// the candidate is treated as unusable for this batch.

import "server-only";

import { generateExercise } from "@/lib/exercises/generate";
import { judgeExercise } from "@/lib/pool/judge";
import { reviseCandidate } from "@/lib/pool/revise";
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

// Revision eligibility floor: below this avg a targeted edit rarely closes
// the gap (per the offline gap-fill experiment) — cheaper to admit nothing.
const REVISE_MIN_AVG = 75;
// At most one flagged violation: a multi-violation paper needs a rewrite, not
// an edit — revising it just relocates the defect, never removes it.
const REVISE_MAX_VIOLATIONS = 1;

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
  focusTags?: string[],
): Promise<Exercise | null> {
  try {
    return await generateExercise({
      exam,
      part,
      excludeTitles: exclude?.titles ?? [],
      excludeTopics: exclude?.topics ?? [],
      genre,
      focusTags,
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

/** Best fully-scored candidate by avg(authenticity, level) — the same
 * ranking selectAdmittable uses internally, but WITHOUT its bar/floor/
 * violation gate, so the caller can apply the separate (looser) revision-
 * eligibility gate on top. Returns null when no candidate has both axes
 * scored (a judge failure even after retry). */
function bestFullyScored(judged: JudgedCandidate[]): JudgedCandidate | null {
  let best: JudgedCandidate | null = null;
  let bestAvg = -Infinity;
  for (const candidate of judged) {
    if (candidate.authenticity === null || candidate.level === null) continue;
    const avg = (candidate.authenticity + candidate.level) / 2;
    if (avg > bestAvg) {
      bestAvg = avg;
      best = candidate;
    }
  }
  return best;
}

/**
 * Generate up to k candidates, judge each, and return the best one iff it
 * clears the admission gate. When nothing clears the gate outright, the
 * single best near-miss (avg >= 75, <=1 violation) gets ONE targeted
 * revision attempt before giving up (set POOL_REVISE_DISABLED=1 to skip).
 * Returns null on total generation failure, on all-null judge scores, or
 * when nothing — including the revision — clears the bar/floor/violation
 * gate. Never throws.
 */
export async function admitItem({
  exam,
  part,
  k = DEFAULT_K,
  exclude,
  genre,
  focusTags,
}: {
  exam: Exam;
  part: PartId;
  k?: number;
  exclude?: AdmissionExclude;
  genre?: WritingGenre;
  /** Tag-steered refill (U8): weak-tag coverage gaps this batch should try to
   * cover. Advisory content bias only — the judge gate is unchanged. */
  focusTags?: string[];
}) {
  const count = Math.max(1, Math.min(k, MAX_K));

  const generated = await Promise.all(
    Array.from({ length: count }, () => generateCandidate(exam, part, exclude, genre, focusTags)),
  );
  const candidates = generated.filter((exercise): exercise is Exercise => exercise !== null);
  if (candidates.length === 0) return null;

  const judged = await Promise.all(candidates.map((exercise) => judgeWithRetry(exam, part, exercise)));
  const bar = admissionBar();
  const admitted = selectAdmittable(judged, bar);
  if (admitted) return admitted;

  // Critique-revise: exactly one targeted edit on the single best near-miss,
  // never a loop, never on a multi-violation paper (whack-a-mole per the
  // offline experiment — see REVISE_MIN_AVG/REVISE_MAX_VIOLATIONS above).
  if (process.env.POOL_REVISE_DISABLED === "1") return null;
  const best = bestFullyScored(judged);
  if (
    !best ||
    best.authenticity === null ||
    best.level === null ||
    (best.authenticity + best.level) / 2 < REVISE_MIN_AVG ||
    best.violations.length > REVISE_MAX_VIOLATIONS
  ) {
    return null;
  }

  const revisedExercise = await reviseCandidate(exam, part, {
    exercise: best.exercise,
    notes: best.notes,
    violations: best.violations,
  });
  if (!revisedExercise) return null;

  const revisedJudged = await judgeWithRetry(exam, part, revisedExercise);
  return selectAdmittable([revisedJudged], bar);
}
