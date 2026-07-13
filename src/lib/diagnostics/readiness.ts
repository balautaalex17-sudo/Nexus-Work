import type { Exam } from "@/lib/exercises/types";
import { examEntry, examScale } from "@/lib/exams/registry";
import { ieltsBandForPercent, roundToHalfBand } from "@/lib/exercises/ieltsBands";
import { toeflSectionForPercent } from "@/lib/exercises/toeflScores";
import {
  DIAGNOSTIC_SKILL_ORDER,
  diagnosticSkillLabels,
  type DiagnosticSkillId,
} from "@/lib/diagnostics/skills";

// The transparent readiness math. No AI: readiness is a clearly-labeled
// "% of marks, mark-scheme weighted" estimate, never a predicted Cambridge
// Scale score. Every number here is reproducible from the formula string.

// The per-exam target descriptor (CEFR letter for Cambridge, target band for
// IELTS) and scoring scale now live in the exam registry (src/lib/exams).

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
  IELTS_A: EQUAL_WEIGHTS,
  IELTS_GT: EQUAL_WEIGHTS,
  DELE_A1: EQUAL_WEIGHTS,
  DELE_A2: EQUAL_WEIGHTS,
  DELE_B1: EQUAL_WEIGHTS,
  DELE_B2: EQUAL_WEIGHTS,
  DELE_C1: EQUAL_WEIGHTS,
  DELE_C2: EQUAL_WEIGHTS,
  DELF_A1: EQUAL_WEIGHTS,
  DELF_A2: EQUAL_WEIGHTS,
  DELF_B1: EQUAL_WEIGHTS,
  DELF_B2: EQUAL_WEIGHTS,
  DALF_C1: EQUAL_WEIGHTS,
  DALF_C2: EQUAL_WEIGHTS,
  GOETHE_A1: EQUAL_WEIGHTS,
  GOETHE_A2: EQUAL_WEIGHTS,
  GOETHE_B1: EQUAL_WEIGHTS,
  GOETHE_B2: EQUAL_WEIGHTS,
  GOETHE_C1: EQUAL_WEIGHTS,
  GOETHE_C2: EQUAL_WEIGHTS,
  TOEFL: EQUAL_WEIGHTS,
};

/** Skill accuracy as a 0–100 integer, normalised to that skill's own max. */
export function skillAccuracy(score: number, max: number): number {
  return max > 0 ? Math.round((score / max) * 100) : 0;
}

// Readiness tiers, relative to a learner's share of available marks. ~60% is
// around a pass on the Cambridge scale: >=75 strong, >=60 solid, >=45
// approaching, else below.
export const READINESS_BANDS = [
  { min: 75, word: "Strong" },
  { min: 60, word: "Solid" },
  { min: 45, word: "Approaching" },
  { min: 0, word: "Below" },
] as const;

function tierWord(pct: number): string {
  const tier =
    READINESS_BANDS.find((b) => pct >= b.min) ?? READINESS_BANDS[READINESS_BANDS.length - 1];
  return tier.word;
}

// Transparent estimate of an IELTS band from a learner's % of marks. NOT an
// official conversion — it relabels the (mark-scheme-weighted) percentage in the
// band units IELTS learners think in, via the stepped table in ieltsBands.ts.
function estimateIeltsBand(pct: number): string {
  return ieltsBandForPercent(pct).toFixed(1);
}

// Scale-aware readiness label. CEFR exams read "Strong B2"; IELTS reads
// "Strong · ~Band 6.5"; TOEFL reads "Strong · ~24/30". The numeric readiness %
// stays the source of truth (shown alongside); this is its human-readable tier.
export function bandForAccuracy(exam: Exam, pct: number): string {
  const { scale, targetDescriptor } = examEntry(exam);
  const word = tierWord(pct);
  if (scale === "ielts_9band") return `${word} · ~Band ${estimateIeltsBand(pct)}`;
  if (scale === "toefl_30") return `${word} · ~${toeflSectionForPercent(pct)}/30`;
  return `${word} ${targetDescriptor}`;
}

// Per-skill band label for the diagnostics breakdown (KTD9). Band-scored skills
// (writing, speaking) store an absolute band in `score` with the band scale as
// `max_score`, so under the ielts_9band scale the displayed band is the AVERAGE
// stored band (= accuracyPct/100 × 9), NOT the raw-%-to-band relabel — relabeling
// a stored band double-counts and inflates it (e.g. a Band 6.5 attempt would show
// ~Band 7.6). Raw-scored skills (reading, listening, use-of-english) keep the
// transparent relabel via bandForAccuracy. CEFR exams are unaffected (any scale
// other than ielts_9band falls through to bandForAccuracy unchanged).
export function skillBandLabel(exam: Exam, skill: DiagnosticSkillId, accuracyPct: number): string {
  const scale = examScale(exam);
  if (scale === "ielts_9band" && (skill === "writing" || skill === "speaking")) {
    return `Band ${roundToHalfBand((accuracyPct / 100) * 9).toFixed(1)}`;
  }
  // TOEFL band-scored skills store a holistic band whose accuracy% already
  // expresses the share of the section ceiling, so the section estimate is a
  // direct ×30 (not the raw-%→section relabel, which would double-count).
  if (scale === "toefl_30" && (skill === "writing" || skill === "speaking")) {
    return `~${Math.round((accuracyPct / 100) * 30)}/30`;
  }
  return bandForAccuracy(exam, accuracyPct);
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
