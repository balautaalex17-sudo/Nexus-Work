import type { Exam } from "@/lib/exercises/types";
import {
  DIAGNOSTIC_SKILL_ORDER,
  diagnosticSkillLabels,
  type DiagnosticSkillId,
} from "@/lib/diagnostics/skills";

// The transparent readiness math. No AI: readiness is a clearly-labeled
// "% of marks, mark-scheme weighted" estimate, never a predicted Cambridge
// Scale score. Every number here is reproducible from the formula string.

// Each exam targets one CEFR level; bands are expressed relative to it.
export const EXAM_TARGET_LEVEL: Record<Exam, string> = {
  KET: "A2",
  PET: "B1",
  FCE: "B2",
  CAE: "C1",
  CPE: "C2",
};

// Per-exam, per-skill weights. Default to EQUAL weighting, which matches
// Cambridge's own practice of averaging the individual skill scale scores into
// the overall. Kept as an explicit table so a real per-paper weighting can be
// dropped in later without touching the compute functions.
const EQUAL_WEIGHTS: Record<DiagnosticSkillId, number> = {
  reading: 1,
  "use-of-english": 1,
  writing: 1,
  listening: 1,
  speaking: 1,
};

export const SKILL_WEIGHTS: Record<Exam, Record<DiagnosticSkillId, number>> = {
  KET: EQUAL_WEIGHTS,
  PET: EQUAL_WEIGHTS,
  FCE: EQUAL_WEIGHTS,
  CAE: EQUAL_WEIGHTS,
  CPE: EQUAL_WEIGHTS,
};

/** Skill accuracy as a 0–100 integer, normalised to that skill's own max. */
export function skillAccuracy(score: number, max: number): number {
  return max > 0 ? Math.round((score / max) * 100) : 0;
}

// Band thresholds are relative to the exam's target level. A learner at ~60% of
// the available marks is around a pass on the Cambridge scale, so:
//   >=75 strong, >=60 solid, >=45 approaching, else below.
export const READINESS_BANDS = [
  { min: 75, label: (t: string) => `Strong ${t}` },
  { min: 60, label: (t: string) => `Solid ${t}` },
  { min: 45, label: (t: string) => `Approaching ${t}` },
  { min: 0, label: (t: string) => `Below ${t}` },
] as const;

export function bandForAccuracy(exam: Exam, pct: number): string {
  const target = EXAM_TARGET_LEVEL[exam];
  const tier = READINESS_BANDS.find((b) => pct >= b.min) ?? READINESS_BANDS[READINESS_BANDS.length - 1];
  return tier.label(target);
}

export interface SkillReadinessInput {
  skill: DiagnosticSkillId;
  accuracyPct: number;
  attempts: number;
}

/**
 * Weighted overall readiness. Weights for skills with zero attempts are dropped
 * and the remainder renormalised, so a learner who never did Speaking is not
 * dragged to 0 by an untested skill. Returns 0 when nothing has been attempted.
 */
export function overallReadiness(exam: Exam, skills: SkillReadinessInput[]): number {
  const weights = SKILL_WEIGHTS[exam];
  const active = skills.filter((s) => s.attempts > 0);
  const totalWeight = active.reduce((sum, s) => sum + (weights[s.skill] ?? 0), 0);
  if (totalWeight === 0) return 0;
  const weighted = active.reduce(
    (sum, s) => sum + ((weights[s.skill] ?? 0) / totalWeight) * s.accuracyPct,
    0,
  );
  return Math.round(weighted);
}

/**
 * Human-readable breakdown the UI shows under "How this is calculated" so the
 * readiness number is never a black box. Uses the renormalised weights.
 */
export function readinessFormula(exam: Exam, skills: SkillReadinessInput[]): string {
  const weights = SKILL_WEIGHTS[exam];
  const active = skills
    .filter((s) => s.attempts > 0)
    .sort(
      (a, b) =>
        DIAGNOSTIC_SKILL_ORDER.indexOf(a.skill) - DIAGNOSTIC_SKILL_ORDER.indexOf(b.skill),
    );
  const totalWeight = active.reduce((sum, s) => sum + (weights[s.skill] ?? 0), 0);
  if (totalWeight === 0) return "No attempts yet — take a paper to see your readiness.";

  const parts = active.map((s) => {
    const normalised = Math.round(((weights[s.skill] ?? 0) / totalWeight) * 100);
    return `${diagnosticSkillLabels[s.skill]} ${normalised}% × ${s.accuracyPct}%`;
  });
  return `${parts.join("  +  ")}  =  ${overallReadiness(exam, skills)}%`;
}
