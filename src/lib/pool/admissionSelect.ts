// Pure best-of-k selection + admission-bar gate for item-bank candidates.
// Import-free at runtime (the only import is `import type`, erased by Node's
// type stripping) so it is node-probe checkable with zero network/DB — see
// active/probe-admission.mjs and the repo's established pattern (planEngine.ts
// / srs.ts). Kept separate from admission.ts (which does the impure
// generate+judge orchestration) so this gate can be tested in isolation.

import type { Exercise } from "@/lib/exercises/types";

export interface JudgedCandidate {
  exercise: Exercise;
  authenticity: number | null;
  level: number | null;
  notes: string;
  violations: Array<{ key: string; alsoValid: string[] }>;
}

export interface AdmittedItem {
  exercise: Exercise;
  authenticity: number;
  level: number;
  notes: string;
}

/**
 * Best-of-k over judged candidates, then a single admission gate on the
 * winner (no fallback to the runner-up if the winner misses the bar — a
 * best-of-k batch that produced nothing good enough simply admits nothing).
 *
 * Selection: rank by avg(authenticity, level) among candidates where BOTH
 * axes are scored — a null-scored judge call (a failed/timed-out call, even
 * after retry) can never be picked as "best".
 *
 * Gate, all three required: avg >= bar; BOTH authenticity and level >= 70
 * (an axis floor independent of the average, so one very strong axis can't
 * paper over a genuinely weak one); zero single-answer violations.
 */
export function selectAdmittable(candidates: JudgedCandidate[], bar: number): AdmittedItem | null {
  let best: JudgedCandidate | null = null;
  let bestAvg = -Infinity;
  for (const candidate of candidates) {
    if (candidate.authenticity === null || candidate.level === null) continue;
    const avg = (candidate.authenticity + candidate.level) / 2;
    if (avg > bestAvg) {
      bestAvg = avg;
      best = candidate;
    }
  }
  if (!best || best.authenticity === null || best.level === null) return null;
  if (bestAvg < bar) return null;
  if (best.authenticity < 70 || best.level < 70) return null;
  if (best.violations.length > 0) return null;
  return {
    exercise: best.exercise,
    authenticity: best.authenticity,
    level: best.level,
    notes: best.notes,
  };
}
