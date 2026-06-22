import type { Exam } from "@/lib/exercises/types";
import {
  DIAGNOSTIC_SKILL_ORDER,
  diagnosticSkillForPart,
  diagnosticSkillLabels,
  type DiagnosticSkillId,
} from "@/lib/diagnostics/skills";
import {
  bandForAccuracy,
  overallReadiness,
  skillAccuracy,
  skillBandLabel,
  type SkillReadinessInput,
} from "@/lib/diagnostics/readiness";
import type { ScoreReportSkill } from "@/components/diagnostics/ScoreReport";

// Pure aggregation: turn a mock sitting's attempts into the source-agnostic
// ScoreReport props. Every skill stores score/max_score uniformly (reading/UoE/
// listening via scoreExercise, writing via its band total, speaking via its
// grade total), so per-skill accuracy = Σscore / Σmax across that skill's parts.

export interface MockAttemptRow {
  part: string;
  score: number;
  max: number;
}

export interface MockReport {
  skills: ScoreReportSkill[];
  overallReadiness: number;
  overallBand: string;
}

export function buildMockReport(exam: Exam, attempts: MockAttemptRow[]): MockReport {
  const agg: Record<DiagnosticSkillId, { score: number; max: number; count: number }> = {
    reading: { score: 0, max: 0, count: 0 },
    "use-of-english": { score: 0, max: 0, count: 0 },
    writing: { score: 0, max: 0, count: 0 },
    listening: { score: 0, max: 0, count: 0 },
    speaking: { score: 0, max: 0, count: 0 },
  };

  for (const a of attempts) {
    const skill = diagnosticSkillForPart(a.part);
    agg[skill].score += a.score;
    agg[skill].max += a.max;
    agg[skill].count += 1;
  }

  const skills: ScoreReportSkill[] = DIAGNOSTIC_SKILL_ORDER.map((skill) => {
    const s = agg[skill];
    const hasData = s.count > 0 && s.max > 0;
    const pct = hasData ? skillAccuracy(s.score, s.max) : 0;
    return {
      label: diagnosticSkillLabels[skill],
      accuracyPct: pct,
      band: hasData ? skillBandLabel(exam, skill, pct) : "—",
      hasData,
    };
  });

  const readinessInputs: SkillReadinessInput[] = DIAGNOSTIC_SKILL_ORDER.map((skill) => ({
    skill,
    accuracyPct: agg[skill].max > 0 ? skillAccuracy(agg[skill].score, agg[skill].max) : 0,
    attempts: agg[skill].count,
  }));
  const overall = overallReadiness(exam, readinessInputs);

  return { skills, overallReadiness: overall, overallBand: bandForAccuracy(exam, overall) };
}
