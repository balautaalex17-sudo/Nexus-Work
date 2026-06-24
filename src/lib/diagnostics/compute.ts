// Pure diagnostics aggregation, extracted from getDiagnostics() so it can run
// over ANY explicit set of history rows — the viewer's own (the original action)
// OR a student's RLS-scoped rows (the teacher classroom views). getDiagnostics()
// was viewer-coupled (it read auth.getClaims() + hardcoded .eq("user_id", self)),
// so it could not be reused as-is for a teacher reading a student (KTD4). This
// module has no "use server" and no auth — callers supply the rows + target.

import { examSchema, type Exam } from "@/lib/exercises/types";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import {
  DIAGNOSTIC_SKILL_ORDER,
  diagnosticSkillForPart,
  diagnosticSkillLabels,
  type DiagnosticSkillId,
} from "@/lib/diagnostics/skills";
import {
  bandForAccuracy,
  overallReadiness,
  readinessFormula,
  skillAccuracy,
  skillBandLabel,
} from "@/lib/diagnostics/readiness";

export interface SubSkillStat {
  part: string;
  partName: string;
  attempts: number;
  accuracyPct: number;
}

export interface SkillResult {
  skill: DiagnosticSkillId;
  label: string;
  attempts: number;
  score: number;
  maxScore: number;
  accuracyPct: number;
  band: string;
  hasData: boolean;
  subSkills: SubSkillStat[];
}

export interface WeekPoint {
  weekStart: string; // ISO yyyy-mm-dd, Monday of the week
  accuracyPct: number;
  attempts: number;
}

export interface Diagnostics {
  hasData: boolean;
  targetExam: Exam;
  cefrLevel: string | null;
  skills: SkillResult[];
  overallReadiness: number;
  overallBand: string;
  formula: string;
  progress: WeekPoint[];
  totalAttempts: number;
}

export interface DiagRow {
  exam: Exam;
  part: string;
  score: number;
  max_score: number;
  created_at: string;
}

const PROGRESS_WEEKS = 12;

export function emptyDiagnostics(targetExam: Exam, cefrLevel: string | null): Diagnostics {
  return {
    hasData: false,
    targetExam,
    cefrLevel,
    skills: [],
    overallReadiness: 0,
    overallBand: bandForAccuracy(targetExam, 0),
    formula: readinessFormula(targetExam, []),
    progress: [],
    totalAttempts: 0,
  };
}

/** Monday (UTC) of the week containing `date`, as ISO yyyy-mm-dd. */
function weekStartIso(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay(); // 0 = Sunday
  const diff = (day === 0 ? -6 : 1) - day; // shift back to Monday
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

/** Normalize a raw history row into a DiagRow (numeric-coerced scores). */
export function toDiagRow(row: {
  exam: Exam;
  part: string;
  score: number | null;
  max_score: number | null;
  created_at: string;
}): DiagRow {
  return {
    exam: row.exam,
    part: row.part,
    score: Number(row.score ?? 0),
    max_score: Number(row.max_score ?? 0),
    created_at: row.created_at,
  };
}

/** Target exam: an explicit profile choice, else the most-attempted exam in the
 * rows, else FCE. Shared by the viewer action and the teacher student-view. */
export function resolveTargetExam(rows: DiagRow[], profileTarget: string | null): Exam {
  const fallbackExam: Exam = "FCE";
  const explicit = examSchema.safeParse(profileTarget).success ? (profileTarget as Exam) : null;
  const examCounts = new Map<Exam, number>();
  for (const row of rows) examCounts.set(row.exam, (examCounts.get(row.exam) ?? 0) + 1);
  const mostAttempted = [...examCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return explicit ?? mostAttempted ?? fallbackExam;
}

/**
 * Aggregate a set of history rows into the full Diagnostics shape: per-skill
 * accuracy + sub-skill breakdown, overall readiness, and a weekly progress
 * series. Pure — no auth, no DB. Source-agnostic over `rows`.
 */
export function computeDiagnostics(
  rows: DiagRow[],
  targetExam: Exam,
  cefrLevel: string | null,
): Diagnostics {
  if (rows.length === 0) return emptyDiagnostics(targetExam, cefrLevel);

  interface Agg {
    score: number;
    maxScore: number;
    attempts: number;
    parts: Map<string, { score: number; maxScore: number; attempts: number }>;
  }
  const bySkill = new Map<DiagnosticSkillId, Agg>();

  for (const row of rows) {
    const skill = diagnosticSkillForPart(row.part);
    const agg =
      bySkill.get(skill) ??
      ({ score: 0, maxScore: 0, attempts: 0, parts: new Map() } satisfies Agg);
    agg.score += row.score;
    agg.maxScore += row.max_score;
    agg.attempts += 1;
    const part = agg.parts.get(row.part) ?? { score: 0, maxScore: 0, attempts: 0 };
    part.score += row.score;
    part.maxScore += row.max_score;
    part.attempts += 1;
    agg.parts.set(row.part, part);
    bySkill.set(skill, agg);
  }

  const skills: SkillResult[] = DIAGNOSTIC_SKILL_ORDER.map((skill) => {
    const agg = bySkill.get(skill);
    const accuracyPct = agg ? skillAccuracy(agg.score, agg.maxScore) : 0;
    const subSkills: SubSkillStat[] = agg
      ? [...agg.parts.entries()]
          .map(([part, s]) => ({
            part,
            partName: PART_NAMES[part] ?? part,
            attempts: s.attempts,
            accuracyPct: skillAccuracy(s.score, s.maxScore),
          }))
          .sort((a, b) => a.part.localeCompare(b.part))
      : [];
    return {
      skill,
      label: diagnosticSkillLabels[skill],
      attempts: agg?.attempts ?? 0,
      score: agg?.score ?? 0,
      maxScore: agg?.maxScore ?? 0,
      accuracyPct,
      band: skillBandLabel(targetExam, skill, accuracyPct),
      hasData: Boolean(agg && agg.attempts > 0),
      subSkills,
    };
  });

  const readinessInput = skills.map((s) => ({
    skill: s.skill,
    accuracyPct: s.accuracyPct,
    attempts: s.attempts,
  }));
  const overall = overallReadiness(targetExam, readinessInput);

  const weekMap = new Map<string, { score: number; maxScore: number; attempts: number }>();
  for (const row of rows) {
    const key = weekStartIso(new Date(row.created_at));
    const bucket = weekMap.get(key) ?? { score: 0, maxScore: 0, attempts: 0 };
    bucket.score += row.score;
    bucket.maxScore += row.max_score;
    bucket.attempts += 1;
    weekMap.set(key, bucket);
  }
  const progress: WeekPoint[] = [...weekMap.entries()]
    .map(([weekStart, b]) => ({
      weekStart,
      accuracyPct: skillAccuracy(b.score, b.maxScore),
      attempts: b.attempts,
    }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .slice(-PROGRESS_WEEKS);

  return {
    hasData: true,
    targetExam,
    cefrLevel,
    skills,
    overallReadiness: overall,
    overallBand: bandForAccuracy(targetExam, overall),
    formula: readinessFormula(targetExam, readinessInput),
    progress,
    totalAttempts: rows.length,
  };
}
