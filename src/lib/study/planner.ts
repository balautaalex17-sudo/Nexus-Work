// Exam-date study planner. Backward-schedules from the learner's exam date to
// today and front-loads their weakest skills, tapering to mixed review in the
// final week. Pure and stateless — recomputed each load, no stored plan.

import type { Translate } from "@/lib/study/nextUp";

export interface PlanWeakArea {
  label: string;
  accuracyPct: number;
}

export interface PlanBlock {
  weekLabel: string;
  dateRange: string;
  focus: string[];
}

export interface StudyPlan {
  hasExamDate: boolean;
  examPassed: boolean;
  weeksUntil: number | null;
  daysUntil: number | null;
  blocks: PlanBlock[];
}

const MAX_BLOCKS = 12;

function startOfDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function fmt(d: Date, locale?: string): string {
  return d.toLocaleDateString(locale, { month: "short", day: "numeric" });
}

export function buildStudyPlan(
  input: {
    examDate: string | null;
    today?: Date;
    weakAreas: PlanWeakArea[];
  },
  t: Translate,
  locale?: string,
): StudyPlan {
  const today = startOfDay(input.today ?? new Date());

  if (!input.examDate) {
    return { hasExamDate: false, examPassed: false, weeksUntil: null, daysUntil: null, blocks: [] };
  }

  const exam = startOfDay(new Date(`${input.examDate}T00:00:00Z`));
  const daysUntil = Math.round((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (daysUntil <= 0) {
    return { hasExamDate: true, examPassed: true, weeksUntil: 0, daysUntil, blocks: [] };
  }

  const weeksUntil = Math.min(MAX_BLOCKS, Math.ceil(daysUntil / 7));
  // Weakest first; if none known, use a generic rotation.
  const weak = [...input.weakAreas].sort((a, b) => a.accuracyPct - b.accuracyPct).map((w) => w.label);
  const rotation = weak.length > 0 ? weak : ["Reading", "Use of English", "Listening", "Writing", "Speaking"];

  const blocks: PlanBlock[] = [];
  for (let i = 0; i < weeksUntil; i += 1) {
    const weekStart = new Date(today.getTime() + i * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(Math.min(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000, exam.getTime()));
    const isFinal = i === weeksUntil - 1;

    const focus = isFinal
      ? [t("plan.finalFocus1"), t("plan.finalFocus2")]
      : [
          t("plan.focusOn", { skill: rotation[i % rotation.length] }),
          rotation.length > 1
            ? t("plan.thenOn", { skill: rotation[(i + 1) % rotation.length] })
            : t("plan.clearMistakes"),
        ];

    blocks.push({
      weekLabel: weeksUntil <= 1 ? t("plan.thisWeek") : t("plan.week", { n: i + 1 }),
      dateRange: `${fmt(weekStart, locale)} – ${fmt(weekEnd, locale)}`,
      focus,
    });
  }

  return { hasExamDate: true, examPassed: false, weeksUntil, daysUntil, blocks };
}
