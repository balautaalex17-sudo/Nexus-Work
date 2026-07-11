// Pure engine for the committed study plan: the weighted weekly distribution,
// today's task generation, completion reconciliation, adherence/streak, and drift
// detection. NO runtime imports (only `import type`, erased) and NO Date.now() —
// every function takes an explicit `today`/`committedAt` — so this module is
// node-probe checkable via `active/probe-plan.mjs` (the documented recipe).

import type { DiagnosticSkillId } from "@/lib/diagnostics/skills";
import type {
  WeeklyFocus,
  WeakAreaInput,
  WeakestPart,
  PlanTask,
  PlanTaskKind,
  PlanProgressSummary,
  DriftResult,
} from "./planTypes";

// Inlined to keep the module import-free (the 5-skill order is stable; this is the
// documented "duplicate a tiny constant for probe-purity" tradeoff). Mirrors
// DIAGNOSTIC_SKILL_ORDER in src/lib/diagnostics/skills.ts — keep in sync.
const SKILL_ORDER: DiagnosticSkillId[] = [
  "reading",
  "use-of-english",
  "writing",
  "listening",
  "speaking",
];

// Untested skills still need exam practice, so they get a moderate (not weakest,
// not strongest) priority so they're scheduled below a known-weak skill but above
// a known-strong one.
const NEUTRAL_ACC = 65;

// Fixed per-kind minute estimates for budgeting today's task list. The drill's
// minutes come from the caller (estimateSessionMinutes on the real weakest part).
const MINUTES: Record<Exclude<PlanTaskKind, "drill">, number> = {
  review: 6,
  theory: 5,
  paper: 10,
  mock: 40,
};

const DAY_MS = 86_400_000;
const MAX_WEEKS = 12;

function startOfDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function parseDay(value: string): Date {
  // Accepts "yyyy-mm-dd" or a full ISO timestamp; normalize to UTC midnight.
  return startOfDay(new Date(value.length <= 10 ? `${value}T00:00:00Z` : value));
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function fmt(d: Date, locale?: string): string {
  return d.toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });
}

// ---------------------------------------------------------------------------
// 1. Weekly schedule — weighted distribution, weakest front-loaded, taper at end
// ---------------------------------------------------------------------------

export interface WeeklyScheduleInput {
  examDate: string | null;
  /** The day the plan is committed — week 0 is anchored here. */
  committedAt: Date;
  weakAreas: WeakAreaInput[];
  skillWeights: Record<DiagnosticSkillId, number>;
}

interface ScoredSkill {
  skill: DiagnosticSkillId;
  priority: number;
}

/** Rank all skills by weakness × exam weight (weakest/most-important first),
 *  deterministic tie-break by SKILL_ORDER. Untested skills get NEUTRAL_ACC. */
export function rankSkills(
  weakAreas: WeakAreaInput[],
  skillWeights: Record<DiagnosticSkillId, number>,
): ScoredSkill[] {
  const bySkill = new Map(weakAreas.map((w) => [w.skill, w]));
  return SKILL_ORDER.map((skill) => {
    const acc = bySkill.get(skill)?.accuracyPct ?? NEUTRAL_ACC;
    const weight = skillWeights[skill] ?? 1;
    const priority = Math.max(1, 100 - acc) * weight;
    return { skill, priority };
  })
    .filter((s) => (skillWeights[s.skill] ?? 1) > 0) // a 0-weight skill isn't on this exam
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        SKILL_ORDER.indexOf(a.skill) - SKILL_ORDER.indexOf(b.skill),
    );
}

export function buildWeeklySchedule(input: WeeklyScheduleInput): WeeklyFocus[] {
  if (!input.examDate) return [];
  const today = startOfDay(input.committedAt);
  const exam = parseDay(input.examDate);
  const daysUntil = Math.round((exam.getTime() - today.getTime()) / DAY_MS);
  if (daysUntil <= 0) return [];

  const weeksUntil = Math.min(MAX_WEEKS, Math.ceil(daysUntil / 7));
  const ranked = rankSkills(input.weakAreas, input.skillWeights);
  if (ranked.length === 0) return [];

  const taperWeeks = Math.min(weeksUntil, weeksUntil >= 6 ? 2 : 1);
  const focusWeeks = Math.max(0, weeksUntil - taperWeeks);

  // Largest-remainder allocation of the focus weeks across skills by priority.
  const weeks: WeeklyFocus[] = [];
  if (focusWeeks > 0) {
    const totalP = ranked.reduce((s, r) => s + r.priority, 0);
    const raw = ranked.map((r) => (r.priority / totalP) * focusWeeks);
    const counts = raw.map(Math.floor);
    let remainder = focusWeeks - counts.reduce((s, c) => s + c, 0);
    ranked
      .map((_, i) => ({ i, frac: raw[i] - counts[i] }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i)
      .slice(0, remainder)
      .forEach(({ i }) => {
        counts[i] += 1;
      });
    remainder = 0;

    // Lay out weeks weakest-first: ranked[0] owns its weeks before ranked[1], etc.
    const order: number[] = [];
    ranked.forEach((_, i) => {
      for (let c = 0; c < counts[i]; c += 1) order.push(i);
    });

    for (let w = 0; w < focusWeeks; w += 1) {
      const primaryIdx = order[w] ?? 0;
      const primary = ranked[primaryIdx].skill;
      const secondary = ranked[(primaryIdx + 1) % ranked.length].skill;
      weeks.push({
        weekIndex: w,
        skills: secondary && secondary !== primary ? [primary, secondary] : [primary],
        kind: "focus",
      });
    }
  }

  for (let w = focusWeeks; w < weeksUntil; w += 1) {
    weeks.push({
      weekIndex: w,
      skills: ranked.slice(0, Math.min(3, ranked.length)).map((r) => r.skill),
      kind: "taper",
    });
  }

  return weeks;
}

// ---------------------------------------------------------------------------
// 2. Live date / week helpers (schedule skills are frozen; dates are derived)
// ---------------------------------------------------------------------------

/** Which committed week contains `today` (clamped to the schedule length). */
export function currentWeekIndex(
  committedAt: string,
  today: Date,
  weekCount: number,
): number {
  const start = parseDay(committedAt).getTime();
  const diffDays = Math.floor((startOfDay(today).getTime() - start) / DAY_MS);
  const idx = Math.floor(diffDays / 7);
  if (idx < 0) return 0;
  if (weekCount > 0 && idx >= weekCount) return weekCount - 1;
  return idx;
}

/** "Jun 30 – Jul 6" for a week, derived from committed_at + the exam cap. */
export function weekDateRange(
  committedAt: string,
  weekIndex: number,
  examDate: string | null,
  locale?: string,
): string {
  const start = new Date(parseDay(committedAt).getTime() + weekIndex * 7 * DAY_MS);
  let endMs = start.getTime() + 6 * DAY_MS;
  if (examDate) endMs = Math.min(endMs, parseDay(examDate).getTime());
  return `${fmt(start, locale)} – ${fmt(new Date(endMs), locale)}`;
}

/** Count of active days (completions ∪ history) falling inside a committed week. */
export function weekActiveCount(
  committedAt: string,
  weekIndex: number,
  activeDays: string[],
): number {
  const start = parseDay(committedAt).getTime() + weekIndex * 7 * DAY_MS;
  const end = start + 7 * DAY_MS;
  const set = new Set(activeDays);
  let count = 0;
  for (const key of set) {
    const t = parseDay(key).getTime();
    if (t >= start && t < end) count += 1;
  }
  return count;
}

// ---------------------------------------------------------------------------
// 3. Today's tasks — volume-aware, supersedes the orphaned getDailyTriage
// ---------------------------------------------------------------------------

export interface TodayTasksInput {
  isTaperWeek: boolean;
  emphasisHasGrammar: boolean; // this week emphasises Use of English
  theoryAvailable: boolean; // the Theory section has entries to read
  dueReviewCount: number;
  weakestPart: WeakestPart | null;
  minutesPerDay: number;
}

/**
 * Build today's tasks in priority order, greedily fitting `minutesPerDay`.
 * Review (when due) and one weak-area drill are the core and always included;
 * theory / paper / mock fill the remaining time budget. Done-state is NOT set
 * here — call reconcileTasks afterwards.
 */
export function buildTodayTasks(input: TodayTasksInput): PlanTask[] {
  const candidates: PlanTask[] = [];

  if (input.dueReviewCount > 0) {
    candidates.push({ kind: "review", estMinutes: MINUTES.review, target: { type: "review" }, done: false });
  }
  if (input.weakestPart) {
    const w = input.weakestPart;
    candidates.push({
      kind: "drill",
      estMinutes: w.estMinutes,
      target: { type: "drill", exam: w.exam, part: w.part, partName: w.partName, accuracyPct: w.accuracyPct },
      done: false,
    });
  }
  if (input.emphasisHasGrammar && input.theoryAvailable) {
    candidates.push({ kind: "theory", estMinutes: MINUTES.theory, target: { type: "theory" }, done: false });
  }
  if (input.isTaperWeek) {
    candidates.push({ kind: "mock", estMinutes: MINUTES.mock, target: { type: "mock" }, done: false });
  } else {
    candidates.push({ kind: "paper", estMinutes: MINUTES.paper, target: { type: "paper" }, done: false });
  }

  // Always keep the core (review when due + the first drill); fill the rest only
  // while within the daily minute budget.
  const core = new Set<PlanTaskKind>(["review", "drill"]);
  const kept: PlanTask[] = [];
  let used = 0;
  for (const task of candidates) {
    if (core.has(task.kind)) {
      kept.push(task);
      used += task.estMinutes;
      continue;
    }
    if (used + task.estMinutes <= input.minutesPerDay) {
      kept.push(task);
      used += task.estMinutes;
    }
  }
  return kept;
}

// ---------------------------------------------------------------------------
// 4. Completion reconciliation — explicit tick ∪ history (KTD1/R3)
// ---------------------------------------------------------------------------

const PRACTICE_KINDS: ReadonlySet<PlanTaskKind> = new Set(["drill", "paper", "mock"]);

export interface ReconcileInput {
  explicitKinds: PlanTaskKind[]; // today's stored ticks
  attemptsToday: number; // history attempts logged today
  dueReviewCount: number;
}

/**
 * Mark each task done if explicitly ticked OR inferred from real activity:
 * review → no mistakes left due; practice-family (drill/paper/mock) → covered by
 * the first `attemptsToday` practice tasks (so one attempt can't tick two tasks);
 * theory → explicit only (it leaves no history trace).
 */
export function reconcileTasks(tasks: PlanTask[], input: ReconcileInput): PlanTask[] {
  const explicit = new Set(input.explicitKinds);
  let practiceIndex = 0;
  return tasks.map((task) => {
    if (task.kind === "review") {
      return { ...task, done: explicit.has("review") || input.dueReviewCount === 0 };
    }
    if (PRACTICE_KINDS.has(task.kind)) {
      // Each practice task consumes one attempt slot — even an explicitly ticked
      // one — so a single attempt can never auto-complete two tasks.
      const idx = practiceIndex;
      practiceIndex += 1;
      return { ...task, done: explicit.has(task.kind) || idx < input.attemptsToday };
    }
    return { ...task, done: explicit.has(task.kind) }; // theory etc.: explicit only
  });
}

// ---------------------------------------------------------------------------
// 5. Adherence + streak + week volume + verdict (all honest, no red)
// ---------------------------------------------------------------------------

export interface AdherenceInput {
  committedAt: string;
  daysPerWeek: number;
  activeDays: string[]; // yyyy-mm-dd keys with ≥1 completion or history attempt
  today: Date;
}

function mondayOf(d: Date): Date {
  const dow = (d.getUTCDay() + 6) % 7; // 0 = Monday
  return new Date(d.getTime() - dow * DAY_MS);
}

export function computeAdherence(input: AdherenceInput): PlanProgressSummary {
  const today = startOfDay(input.today);
  const start = parseDay(input.committedAt);
  const active = new Set(input.activeDays);

  const elapsedDays = Math.max(1, Math.floor((today.getTime() - start.getTime()) / DAY_MS) + 1);
  const weeksElapsed = elapsedDays / 7;
  const expected = Math.min(elapsedDays, Math.max(1, Math.round(weeksElapsed * input.daysPerWeek)));

  let metDays = 0;
  for (const key of active) {
    const t = parseDay(key).getTime();
    if (t >= start.getTime() && t <= today.getTime()) metDays += 1;
  }
  const adherencePct = Math.round(Math.min(100, (metDays / expected) * 100));

  // Current Mon–Sun week sessions.
  const weekStart = mondayOf(today).getTime();
  let weekSessionsDone = 0;
  for (const key of active) {
    const t = parseDay(key).getTime();
    if (t >= weekStart && t <= today.getTime()) weekSessionsDone += 1;
  }

  // Activity streak: count back from today (or yesterday) while days are active.
  let streakDays = 0;
  let cursor = active.has(dayKey(today))
    ? today
    : active.has(dayKey(new Date(today.getTime() - DAY_MS)))
      ? new Date(today.getTime() - DAY_MS)
      : null;
  while (cursor && active.has(dayKey(cursor))) {
    streakDays += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  let verdict: PlanProgressSummary["verdict"] = null;
  if (elapsedDays >= 3) {
    const ratio = metDays / expected;
    verdict = ratio >= 1.1 ? "ahead" : ratio >= 0.8 ? "on-track" : "behind";
  }

  return {
    adherencePct,
    streakDays,
    weekSessionsDone,
    weekTarget: input.daysPerWeek,
    verdict,
  };
}

// ---------------------------------------------------------------------------
// 6. Drift detection — committed focus vs current weakest (R7)
// ---------------------------------------------------------------------------

export interface DriftInput {
  committedWeakest: DiagnosticSkillId | null;
  currentSkills: { skill: DiagnosticSkillId; accuracyPct: number; hasData: boolean }[];
  threshold?: number; // accuracy-point margin; default 8
}

export function detectDrift(input: DriftInput): DriftResult {
  const threshold = input.threshold ?? 8;
  const withData = input.currentSkills.filter((s) => s.hasData);
  const currentWeakest = withData.length
    ? [...withData].sort((a, b) => a.accuracyPct - b.accuracyPct)[0].skill
    : null;

  if (!input.committedWeakest || !currentWeakest || input.committedWeakest === currentWeakest) {
    return { drifted: false, committedWeakest: input.committedWeakest, currentWeakest };
  }

  const committedAcc = withData.find((s) => s.skill === input.committedWeakest)?.accuracyPct ?? null;
  const currentAcc = withData.find((s) => s.skill === currentWeakest)?.accuracyPct ?? null;
  const drifted =
    committedAcc !== null && currentAcc !== null && committedAcc - currentAcc >= threshold;

  return { drifted, committedWeakest: input.committedWeakest, currentWeakest };
}
