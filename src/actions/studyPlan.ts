"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDiagnostics } from "@/actions/diagnostics";
import { getMistakeLog } from "@/actions/history";
import { examSchema, type Exam } from "@/lib/exercises/types";
import { SKILL_WEIGHTS } from "@/lib/diagnostics/readiness";
import type { DiagnosticSkillId } from "@/lib/diagnostics/skills";
import type { Diagnostics } from "@/lib/diagnostics/compute";
import { placementResultSchema, type PlacementResult } from "@/lib/placement/scoring";
import { estimateSessionMinutes } from "@/lib/study/sessionLength";
import { countDueForReview } from "@/lib/study/reviewQueue";
import { mergeWeakAreas } from "@/lib/study/weakAreas";
import { allEntries } from "@/lib/teaching/theory";
import {
  buildWeeklySchedule,
  buildTodayTasks,
  reconcileTasks,
  computeAdherence,
  detectDrift,
  currentWeekIndex,
  weekDateRange,
  weekActiveCount,
} from "@/lib/study/planEngine";
import type {
  CommittedPlanView,
  WeeklyFocus,
  WeakestPart,
  PlanTaskKind,
} from "@/lib/study/planTypes";

// ---- DB row shape ----------------------------------------------------------

interface StudyPlanRow {
  id: string;
  exam: string;
  exam_date: string | null;
  days_per_week: number;
  minutes_per_day: number;
  weekly_focus: WeeklyFocus[] | null;
  completions: Record<string, string[]> | null;
  committed_at: string;
}

async function authUserId(): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function computeDaysUntil(examDate: string | null, now: Date): number | null {
  if (!examDate) return null;
  const exam = new Date(`${examDate}T00:00:00Z`).getTime();
  const startToday = new Date(now.toISOString().slice(0, 10) + "T00:00:00Z").getTime();
  return Math.round((exam - startToday) / 86_400_000);
}

/** The learner's latest completed adaptive placement result for this exam. */
async function readPlacementResult(exam: Exam): Promise<PlacementResult | null> {
  const userId = await authUserId();
  if (!userId) return null;
  const { data } = await createAdminClient()
    .from("placement_sessions")
    .select("result")
    .eq("user_id", userId)
    .eq("exam", exam)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ result: unknown }>();
  const parsed = placementResultSchema.safeParse(data?.result);
  return parsed.success ? parsed.data : null;
}

/** Exam-mode attempt day-keys since a cutoff (for activeDays + attemptsToday). */
async function readAttemptDays(sinceIso: string): Promise<string[]> {
  const supabase = await createClient();
  const userId = await authUserId();
  if (!userId) return [];
  const { data } = await supabase
    .from("history")
    .select("created_at")
    .eq("user_id", userId)
    .eq("mode", "exam")
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(500);
  return (data ?? []).map((r) => r.created_at as string);
}

/** The weakest attempted part within the week's emphasis skills, falling back to
 *  the overall weakest attempted part. The live link inside the frozen frame (R6). */
function weakestPartInSkills(
  diag: Diagnostics,
  emphasisSkills: DiagnosticSkillId[],
): WeakestPart | null {
  const pick = (within: boolean) => {
    let best: { part: string; partName: string; accuracyPct: number } | null = null;
    for (const skill of diag.skills) {
      if (within && !emphasisSkills.includes(skill.skill)) continue;
      for (const sub of skill.subSkills) {
        if (sub.attempts <= 0) continue;
        if (!best || sub.accuracyPct < best.accuracyPct) {
          best = { part: sub.part, partName: sub.partName, accuracyPct: sub.accuracyPct };
        }
      }
    }
    return best;
  };
  const best = pick(true) ?? pick(false);
  if (!best) return null;
  return {
    exam: diag.targetExam,
    part: best.part,
    partName: best.partName,
    accuracyPct: best.accuracyPct,
    estMinutes: estimateSessionMinutes(best.part),
  };
}

async function readActivePlan(): Promise<StudyPlanRow | null> {
  const supabase = await createClient();
  const userId = await authUserId();
  if (!userId) return null;
  const { data } = await supabase
    .from("study_plans")
    .select("id, exam, exam_date, days_per_week, minutes_per_day, weekly_focus, completions, committed_at")
    .eq("user_id", userId)
    .is("archived_at", null)
    .maybeSingle<StudyPlanRow>();
  return data ?? null;
}

export interface CommittedPlanResult {
  view: CommittedPlanView | null;
  diag: Diagnostics;
}

/**
 * Read the active committed plan and assemble its view: today's tasks (live
 * weakest part within the FROZEN weekly frame, completion reconciled against
 * explicit ticks ∪ real history), adherence/streak/week-volume, and drift.
 * Returns view=null when there is no committed plan yet (the page shows setup).
 */
export async function getCommittedPlan(): Promise<CommittedPlanResult> {
  const plan = await readActivePlan();
  if (!plan) {
    const diag = await getDiagnostics();
    return { view: null, diag };
  }

  const exam = plan.exam as Exam;
  const [diag, mistakes, placement, locale] = await Promise.all([
    getDiagnostics(exam),
    getMistakeLog(200, exam),
    readPlacementResult(exam),
    getLocale(),
  ]);

  const now = new Date();
  const todayKey = dayKey(now);
  const weeklyFocus = Array.isArray(plan.weekly_focus) ? plan.weekly_focus : [];
  const completions = plan.completions ?? {};

  // Active days (study happened) = history attempt days ∪ days with explicit ticks.
  const attemptDays = await readAttemptDays(new Date(`${plan.committed_at.slice(0, 10)}T00:00:00Z`).toISOString());
  const activeDays = new Set<string>(attemptDays.map((d) => d.slice(0, 10)));
  for (const [day, kinds] of Object.entries(completions)) {
    if (Array.isArray(kinds) && kinds.length > 0) activeDays.add(day);
  }
  const attemptsToday = attemptDays.filter((d) => d.slice(0, 10) === todayKey).length;
  const dueReviewCount = countDueForReview(mistakes);

  const weekIdx = currentWeekIndex(plan.committed_at, now, weeklyFocus.length);
  const weekFocus = weeklyFocus[weekIdx] ?? weeklyFocus[0] ?? null;
  const emphasis = weekFocus?.skills ?? [];

  const weakestPart = weakestPartInSkills(diag, emphasis);
  const todayTasks = reconcileTasks(
    buildTodayTasks({
      isTaperWeek: weekFocus?.kind === "taper",
      emphasisHasGrammar: emphasis.includes("use-of-english"),
      theoryAvailable: allEntries().length > 0,
      dueReviewCount,
      weakestPart,
      minutesPerDay: plan.minutes_per_day,
    }),
    { explicitKinds: (completions[todayKey] ?? []) as PlanTaskKind[], attemptsToday, dueReviewCount },
  );

  const progress = computeAdherence({
    committedAt: plan.committed_at,
    daysPerWeek: plan.days_per_week,
    activeDays: [...activeDays],
    today: now,
  });

  // Committed focus = the front-loaded skill of week 0 (the commitment's emphasis).
  const committedWeakest = weeklyFocus[0]?.skills[0] ?? null;
  const drift = detectDrift({
    committedWeakest,
    currentSkills: diag.skills.map((s) => ({
      skill: s.skill,
      accuracyPct: s.accuracyPct,
      hasData: s.hasData,
    })),
  });

  const weakAreas = mergeWeakAreas(diag, placement);
  const provenance = committedWeakest
    ? weakAreas.find((w) => w.skill === committedWeakest) ?? null
    : null;

  const daysUntilExam = computeDaysUntil(plan.exam_date, now);

  const view: CommittedPlanView = {
    exam,
    examDate: plan.exam_date,
    daysPerWeek: plan.days_per_week,
    minutesPerDay: plan.minutes_per_day,
    committedAt: plan.committed_at,
    daysUntilExam,
    examPassed: daysUntilExam !== null && daysUntilExam <= 0,
    weeklyFocus,
    currentWeekIndex: weekIdx,
    dueReviewCount,
    weekDateRanges: weeklyFocus.map((_, i) => weekDateRange(plan.committed_at, i, plan.exam_date, locale)),
    weekActiveCounts: weeklyFocus.map((_, i) => weekActiveCount(plan.committed_at, i, [...activeDays])),
    todayTasks,
    progress,
    drift,
    provenanceSkill: provenance
      ? { label: provenance.label, accuracyPct: Math.round(provenance.accuracyPct), source: provenance.source }
      : null,
  };

  return { view, diag };
}

// ---- Commit -----------------------------------------------------------------

const commitSchema = z.object({
  exam: examSchema,
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date"),
  daysPerWeek: z.coerce.number().int().min(1).max(7),
  minutesPerDay: z.coerce.number().int().min(5).max(240),
});
export type CommitPlanInput = z.infer<typeof commitSchema>;

export interface CommitResult {
  ok: boolean;
  error?: string;
}

/** Generate the weighted weekly schedule from current diagnostics + availability,
 *  archive any active plan, and insert the fresh committed plan. */
async function doCommit(input: CommitPlanInput): Promise<CommitResult> {
  const parsed = commitSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { exam, examDate, daysPerWeek, minutesPerDay } = parsed.data;

  // Defensive: a plan to a past date is meaningless (the client validates too).
  if (examDate < new Date().toISOString().slice(0, 10)) {
    return { ok: false, error: "Exam date is in the past" };
  }

  const supabase = await createClient();
  const userId = await authUserId();
  if (!userId) return { ok: false, error: "Not signed in" };

  // Keep the profile in sync so the dashboard, diagnostics, and Settings agree.
  await supabase.from("profiles").update({ target_exam: exam, exam_date: examDate }).eq("id", userId);

  const [diag, placement] = await Promise.all([getDiagnostics(exam), readPlacementResult(exam)]);
  const weeklyFocus = buildWeeklySchedule({
    examDate,
    committedAt: new Date(),
    weakAreas: mergeWeakAreas(diag, placement),
    skillWeights: SKILL_WEIGHTS[exam],
  });

  // Archive the existing active plan, then insert the new one (one-active index).
  await supabase
    .from("study_plans")
    .update({ archived_at: new Date().toISOString(), status: "archived" })
    .eq("user_id", userId)
    .is("archived_at", null);

  const { error } = await supabase.from("study_plans").insert({
    user_id: userId,
    exam,
    exam_date: examDate,
    days_per_week: daysPerWeek,
    minutes_per_day: minutesPerDay,
    weekly_focus: weeklyFocus,
    completions: {},
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/plan");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function commitStudyPlan(input: CommitPlanInput): Promise<CommitResult> {
  return doCommit(input);
}

/** Re-generate the plan from current diagnostics, reusing the committed
 *  availability + the profile's exam/date (the drift-nudge action). */
export async function recommitStudyPlan(): Promise<CommitResult> {
  const plan = await readActivePlan();
  if (!plan) return { ok: false, error: "No plan to refresh" };
  if (!plan.exam_date) return { ok: false, error: "Set an exam date first" };
  return doCommit({
    exam: plan.exam as Exam,
    examDate: plan.exam_date,
    daysPerWeek: plan.days_per_week,
    minutesPerDay: plan.minutes_per_day,
  });
}

// ---- Toggle a today task ----------------------------------------------------

const toggleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  taskKind: z.enum(["review", "drill", "theory", "paper", "mock"]),
  done: z.boolean(),
});
export type TogglePlanTaskInput = z.infer<typeof toggleSchema>;

export async function togglePlanTask(input: TogglePlanTaskInput): Promise<CommitResult> {
  const parsed = toggleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid input" };
  const { date, taskKind, done } = parsed.data;

  const supabase = await createClient();
  const userId = await authUserId();
  if (!userId) return { ok: false, error: "Not signed in" };

  const plan = await readActivePlan();
  if (!plan) return { ok: false, error: "No active plan" };

  const completions = { ...(plan.completions ?? {}) };
  const dayList = new Set(completions[date] ?? []);
  if (done) dayList.add(taskKind);
  else dayList.delete(taskKind);
  if (dayList.size > 0) completions[date] = [...dayList];
  else delete completions[date];

  const { error } = await supabase
    .from("study_plans")
    .update({ completions })
    .eq("id", plan.id)
    .eq("user_id", userId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/dashboard/plan");
  return { ok: true };
}
