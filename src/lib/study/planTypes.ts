// Client-safe types for the committed study plan. Type-only imports (erased at
// runtime) so this module — and planEngine.ts, which imports it — stay free of
// runtime dependencies and remain node-probe checkable (the documented recipe:
// an import-free `.ts` that a `.mjs` probe loads via Node type-stripping).

import type { Exam } from "@/lib/exercises/types";
import type { DiagnosticSkillId } from "@/lib/diagnostics/skills";

export type PlanTaskKind = "review" | "drill" | "theory" | "paper" | "mock";
export type WeekKind = "focus" | "taper";

/** One frozen week of the committed schedule. Stored in study_plans.weekly_focus.
 *  Dates + labels are derived live from committed_at — only the skill emphasis is
 *  frozen, so the schedule is a real commitment but never shows a stale date. */
export interface WeeklyFocus {
  weekIndex: number; // 0-based, anchored to the commit week
  skills: DiagnosticSkillId[];
  kind: WeekKind;
}

/** A skill weakness fed into the weighting (graded history or placement). */
export interface WeakAreaInput {
  skill: DiagnosticSkillId;
  label: string;
  accuracyPct: number;
  source: "history" | "placement";
}

/** The learner's current weakest part within a week's emphasis skill — the live
 *  link inside the frozen frame (KTD1/R6). Resolved by the action from diagnostics. */
export interface WeakestPart {
  exam: Exam;
  part: string;
  partName: string;
  accuracyPct: number;
  estMinutes: number;
}

export type PlanTaskTarget =
  | { type: "review" }
  | { type: "drill"; exam: Exam; part: string; partName: string; accuracyPct: number }
  | { type: "theory" }
  | { type: "paper" }
  | { type: "mock" };

/** A single today task. `kind` is also the completion key (one task per kind per
 *  day), so completions stored as { "yyyy-mm-dd": PlanTaskKind[] } round-trips. */
export interface PlanTask {
  kind: PlanTaskKind;
  estMinutes: number;
  target: PlanTaskTarget;
  done: boolean;
}

export interface PlanProgressSummary {
  /** % of expected active days (by cadence) actually met, capped at 100. */
  adherencePct: number;
  /** Consecutive active days ending today or yesterday (activity streak, KTD5). */
  streakDays: number;
  weekSessionsDone: number;
  weekTarget: number;
  /** Gentle directional verdict; null when there isn't enough elapsed time yet.
   *  "behind" is framed encouragingly by the UI — never an alarming red (R4). */
  verdict: "ahead" | "on-track" | "behind" | null;
}

export interface DriftResult {
  drifted: boolean;
  committedWeakest: DiagnosticSkillId | null;
  currentWeakest: DiagnosticSkillId | null;
}

/** The full view model the server action assembles and the client renders. */
export interface CommittedPlanView {
  exam: Exam;
  examDate: string | null;
  daysPerWeek: number;
  minutesPerDay: number;
  committedAt: string;
  daysUntilExam: number | null;
  examPassed: boolean;
  weeklyFocus: WeeklyFocus[];
  currentWeekIndex: number;
  /** Mistakes due for review today (drives the review task copy). */
  dueReviewCount: number;
  /** Date ranges per week (derived live from committed_at), index-aligned to weeklyFocus. */
  weekDateRanges: string[];
  /** Active-day counts per week (completions ∪ history), index-aligned. */
  weekActiveCounts: number[];
  todayTasks: PlanTask[];
  progress: PlanProgressSummary;
  drift: DriftResult;
  /** Honest "why this plan" provenance, derived from the front-loaded weakness. */
  provenanceSkill: { label: string; accuracyPct: number; source: "history" | "placement" } | null;
}
