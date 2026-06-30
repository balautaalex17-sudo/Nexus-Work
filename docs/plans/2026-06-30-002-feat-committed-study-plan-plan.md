---
title: "feat: Committed adaptive study plan"
status: completed
date: 2026-06-30
type: feat
depth: deep
---

# feat: Committed adaptive study plan

## Summary

Rebuild the in-app Study Plan (`/dashboard/plan`) from a static, stateless week-theme calendar into a **committed, adaptive, day-by-day plan** the learner sets up, commits to, and ticks through — with real progress (adherence, streak, this-week volume vs target), an honest on-track verdict, and a road-to-exam timeline whose weekly emphasis is generated from a proper weighted distribution (skill weakness × exam skill-weights, weakest front-loaded, tapering to mixed review + timed mocks).

The learner picked the **committed planner** model: a stored plan with explicit task completion, adherence, and a streak — not a pure-derived view. The central design tension is keeping that committed/stored model **honest** (the codebase's "derive from `history`, no stale state" ethos). The plan resolves it by **reality-reconciling**: a committed plan whose tasks complete by explicit tick **or** by inference from real `history` (a paper done today auto-completes today's paper task; reviews drain as drilled), whose daily weak-area link points at the learner's *current* weakest part within the frozen weekly frame, and which surfaces a "your plan has drifted — re-commit" nudge when diagnostics move away from what was committed.

A second win: the codebase already contains a full daily-task engine (`getDailyTriage` + `DailyTriage`) that is **rendered nowhere** — dead code. This plan supersedes it so there is ONE coherent daily driver instead of an orphaned engine beside a vague calendar.

---

## Problem Frame

### What exists today

- `/dashboard/plan` ([src/app/(app)/dashboard/plan/page.tsx](src/app/(app)/dashboard/plan/page.tsx)) renders `buildStudyPlan` ([src/lib/study/planner.ts](src/lib/study/planner.ts)): a **stateless** backward schedule from `profiles.exam_date`, one block per week (max 12). Each week's "focus" is two vague strings ("Focus: Reading", "Then: Use of English") chosen by a naive `i % rotation.length` round-robin over the weak-areas list. The final week is a fixed "mixed review + pacing".
- It is **not actionable** (no clickable tasks, no daily granularity), **not truly adaptive** (round-robin, recomputed identically each load), and shows **no progress** (no sense of what's done, no pacing against the plan).
- It is reachable only via the "View full plan" button on the dashboard's `DoThisNextCard` ([src/components/dashboard/DoThisNextCard.tsx](src/components/dashboard/DoThisNextCard.tsx)). There is **no nav entry**.
- `getDailyTriage` + `<DailyTriage>` ([src/actions/study.ts](src/actions/study.ts), [src/components/study/DailyTriage.tsx](src/components/study/DailyTriage.tsx)) build a concrete daily checklist (review + weak-area drill + theory nudge + a paper, done-state inferred). Grep confirms **neither is rendered anywhere** — orphaned since the dashboard/today refactors.

### What the feature must do

Turn the Study Plan into a plan that **actually guides daily exam prep**:

1. **Set up + commit.** The learner picks exam + date + availability ("~X days/week, ~Y min/day") and commits to a generated plan. The committed weekly skill-emphasis schedule is frozen so it's a real commitment.
2. **Today.** Concrete, clickable daily tasks scaled to available minutes and days-to-exam (review N mistakes, drill your *current* weakest part within this week's emphasis, read the rule, a paper, a timed mock as exam nears). Each task is explicitly tickable and also auto-completes from real activity.
3. **Progress.** Adherence to the commitment, an activity streak, this-week sessions vs target, and an honest on-track / behind / ahead verdict — all derived from completions + `history`, never fabricated.
4. **Adapt.** A proper weighted weekly distribution (replacing the round-robin); the daily weak-area link stays live; a drift nudge offers re-commit when diagnostics move away from the committed plan.
5. **Explain.** Keep and extend the honest "why this plan" provenance.

### Non-goals (out of scope)

- Push/email/calendar **reminders or notifications** (the Web Push infra exists for Teaching Mode; wiring exam-plan reminders is a separate plan).
- **Teaching-Mode (Learn) planning** — this is the exam-prep plan only.
- Changing **diagnostics, the review queue, or mistake tracking** — the plan *consumes* these read-only; it does not alter how they're computed.
- A **multi-plan library / plan templates marketplace** — one active plan per user, re-committable. (See Deferred.)

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | A learner with an exam date can commit to a generated study plan by setting availability (days/week, minutes/day). The commitment (availability + frozen weekly skill schedule + commit date) is persisted. |
| R2 | The plan's "Today" view lists concrete, clickable tasks scaled to `minutesPerDay`, always including review (when due) and at least one weak-area drill; tasks link to existing routes (`/practice/[exam]/[part]`, `/dashboard/review`, `/learn/theory`, `/mock`). |
| R3 | Each daily task can be explicitly ticked (persisted) **and** auto-completes when `history` shows it was effectively done (paper today → paper task done; due-review count reached 0 → review task done). A task is "done" if either holds; no double-counting. |
| R4 | The plan shows adherence (% of elapsed plan days where the day's minimum was met), an activity streak, this-week sessions vs target, and an on-track / behind / ahead verdict — all derived, all honest, with no alarming "red/behind-failure" framing (mirrors the existing `pacingVerdict` no-red design). |
| R5 | The road-to-exam timeline renders the **frozen** committed weekly skill emphasis (weakest skills front-loaded via weakness × exam skill-weight, tapering to mixed review + a timed mock in the final week(s)), with the current week highlighted and past weeks showing completion. |
| R6 | The daily weak-area task points at the learner's **current** weakest part (live from diagnostics) within the week's committed emphasis skill — frozen schedule, live link. |
| R7 | When current diagnostics drift away from the committed plan (the front-loaded skill is no longer the weakest by a threshold), the plan surfaces a "drifted — re-commit" nudge; re-committing archives the old plan and generates a fresh one. |
| R8 | The streak survives a re-commit (it's an activity streak about the learner); adherence resets per plan (it's about the specific commitment). |
| R9 | All persisted plan data is RLS-scoped to the owner (`auth.uid() = user_id`); the migration is applied live and verified before any action relies on the table. |
| R10 | The orphaned `getDailyTriage` / `DailyTriage` engine is superseded by the plan's Today engine — no two parallel daily-task surfaces. |
| R11 | The page degrades cleanly: no exam date → setup flow; no committed plan → commit flow; exam date passed → "set a new date" state; no history yet → a plan seeded from the placement estimate with adherence/streak at 0. |
| R12 | All new user-facing copy is localized across en/ro/es/fr; `npm run i18n:check` stays green. |

Traceability to the origin request ("make the in-app Study Plan a real, detailed, adaptive plan that actually guides daily exam prep"): R1–R7 deliver "detailed + adaptive + guides daily"; R3/R4/R8 deliver the chosen "committed" model honestly; R10 removes the dead-code parallel; R11/R12 keep it robust and shippable.

---

## Key Technical Decisions

**KTD1 — Committed but reality-reconciled (the crux).** The learner chose a stored, ticked, adherence-tracked plan over pure derivation. To keep that honest (the codebase's "derive from `history`, no stale state" value), task completion is `explicit tick ∪ history-inferred`, and the daily weak-area task link is generated **live** from current diagnostics within the **frozen** weekly emphasis. This prevents the two failure modes of a naive committed plan: dishonest "you didn't do it" when the learner clearly practised, and a stale weak-area link pointing at a skill they've since fixed.

**KTD2 — One table, jsonb for the flexible bits.** `study_plans` holds the commitment (exam, exam_date, days_per_week, minutes_per_day, committed_at, archived_at, status) plus two jsonb columns: `weekly_focus` (the frozen schedule) and `completions` (a `{ "yyyy-mm-dd": ["review","drill",...] }` map of explicit ticks). This mirrors the established `history.mistake_log` / `profiles.preferences` jsonb pattern and avoids a second `study_plan_tasks` table + its RLS. A partial unique index (`unique(user_id) where archived_at is null`) enforces one active plan.

**KTD3 — Freeze the weekly schedule at commit; adapt via drift → re-commit.** Re-deriving the weekly schedule every load would defeat "committed" (it would silently shift). So the weekly skill emphasis is frozen at commit time. Adaptation happens through an explicit, learner-controlled path: a drift check compares current diagnostics to the committed weak areas and nudges a re-commit when they've meaningfully diverged. This keeps the plan stable *and* honest.

**KTD4 — Availability lives on the plan row, not `preferences`.** Days/week + minutes/day are part of *what was committed to*, so they belong on `study_plans`. The setup form defaults from the most recent plan's availability so re-committing isn't re-typing.

**KTD5 — Streak is a derived activity streak; adherence is per-plan.** The streak (consecutive active days) is about the learner and survives re-commit; it is derived from completions ∪ `history` activity, so it's honest and motivating. Adherence (% of plan days meeting the day minimum) is about *this commitment* and resets per plan. Neither is a fabricated number, and there is no "red failure" verdict by design.

**KTD6 — Pure engine, node-probe checkable, zero new AI calls.** All scheduling/weighting/adherence logic lives in an import-free module so it can be verified with a `.mjs` probe importing the real `.ts` via Node's type-stripping (the documented recipe). The plan is fully deterministic from existing signals (diagnostics, mistakes, history, `SKILL_WEIGHTS`) — no model call, so it's fast and cheap.

**KTD7 — Supersede the orphaned daily-triage engine.** `getDailyTriage`/`DailyTriage` become the plan's Today engine (generalized to be volume-aware and committed-aware), and the dead exports are removed. One daily driver, not two.

**KTD8 — Single-user RLS, applied + verified live.** `study_plans` uses the standard `auth.uid() = user_id` policy (not classroom cross-user RLS). Per the project's migration discipline, the migration is applied live via the Supabase MCP and verified (`information_schema.columns`, `pg_constraint`, `relrowsecurity`) **before** any action relies on the table — the new table does not gate `history` inserts, so there is no IELTS-class "grade-then-fail-INSERT" risk, but the verify step still runs.

---

## High-Level Technical Design

### Data + read/write flow

```mermaid
flowchart TD
  subgraph Inputs["Live signals (read-only, reused)"]
    DIAG[getDiagnostics<br/>per-skill + sub-skill accuracy]
    MIS[getMistakeLog + countDueForReview]
    HIST[readRecentHistory<br/>attempts, scores, timestamps]
    WT[SKILL_WEIGHTS exam → skill]
  end

  subgraph Store["study_plans (new, RLS by user)"]
    PLAN[commitment: exam, date,<br/>days/week, min/day, committed_at]
    WF[weekly_focus jsonb<br/>FROZEN at commit]
    COMP[completions jsonb<br/>per-day explicit ticks]
  end

  subgraph Engine["planEngine.ts (pure, node-probe checkable)"]
    BWS[buildWeeklySchedule<br/>weakness × skill-weight, taper]
    GDT[generateDailyTasks<br/>volume-aware, live weak-part]
    REC[reconcileTaskDone<br/>tick ∪ history]
    ADH[computeAdherence<br/>adherence, streak, week vol, verdict]
    DRIFT[detectDrift<br/>committed vs current weak]
  end

  DIAG --> BWS --> WF
  WT --> BWS
  PLAN --> GDT
  WF --> GDT
  DIAG --> GDT
  MIS --> GDT
  COMP --> REC
  HIST --> REC
  GDT --> REC --> Today[Today panel]
  COMP --> ADH
  HIST --> ADH --> Progress[Progress: adherence/streak/verdict]
  DIAG --> DRIFT
  WF --> DRIFT --> Notice[Drift → re-commit nudge]
  WF --> Timeline[Road-to-exam timeline]
```

### Plan lifecycle

```mermaid
stateDiagram-v2
  [*] --> NoExamDate
  NoExamDate --> SetupReady: set exam + date
  SetupReady --> Active: commitStudyPlan()
  Active --> Active: togglePlanTask() / daily auto-complete
  Active --> Drifted: detectDrift() = true
  Drifted --> Active: recommitStudyPlan() (archive old, generate new)
  Active --> Passed: exam date reached
  Passed --> SetupReady: set a new date
```

---

## Output Structure

```
src/
  lib/study/
    planEngine.ts            (new) pure: weekly schedule, daily tasks, reconcile, adherence, drift
    planTypes.ts             (new) shared client-safe types (CommittedPlanView, PlanTask, WeeklyFocus…)
  actions/
    studyPlan.ts             (new) "use server": getCommittedPlan, commitStudyPlan, togglePlanTask, recommitStudyPlan
  components/study/
    PlanSetupForm.tsx        (new) exam + date + availability → commit (extends PlanExamForm)
    PlanTodayTasks.tsx       (new, client) tickable today tasks (optimistic), supersedes DailyTriage
    PlanProgress.tsx         (new) adherence + streak + week-volume + on-track verdict
    PlanTimeline.tsx         (new) frozen weekly emphasis, current-week highlight, per-week completion
    PlanDriftNotice.tsx      (new) "drifted — re-commit" nudge
  app/(app)/dashboard/plan/
    page.tsx                 (rewrite) setup / active / passed states
supabase/migrations/
    0038_study_plans.sql     (new) table + RLS + one-active-plan index
messages/{en,ro,es,fr}/
    dashboard.json           (extend) dashboard.plan keys
active/
    probe-plan.mjs           (new, throwaway) node probe for planEngine
```

Per-unit `**Files:**` lists below are authoritative; this tree is the scope picture.

---

## Implementation Units

### Phase A — Engine + data (no user-visible change until Phase B)

### U1. Migration 0038 — `study_plans` table

**Goal:** Persist one committed plan per user with the frozen weekly schedule, per-day completions, and availability.

**Requirements:** R1, R8, R9.

**Dependencies:** none.

**Files:**
- `supabase/migrations/0038_study_plans.sql` (new)

**Approach:**
- Columns: `id uuid pk default gen_random_uuid()`, `user_id uuid not null references auth.users(id) on delete cascade`, `exam text not null`, `exam_date date`, `days_per_week int not null`, `minutes_per_day int not null`, `weekly_focus jsonb not null default '[]'`, `completions jsonb not null default '{}'`, `committed_at timestamptz not null default now()`, `archived_at timestamptz`, `status text not null default 'active'`.
- One active plan per user: `create unique index study_plans_one_active on study_plans(user_id) where archived_at is null;`
- RLS enabled; four policies (`select/insert/update/delete`) each `using (auth.uid() = user_id)` / `with check (auth.uid() = user_id)` — the standard single-user pattern (mirror `history`/`profiles`), NOT classroom cross-user.
- `days_per_week` check `between 1 and 7`; `minutes_per_day` check `between 5 and 240`; `status` check `in ('active','archived')`.
- Apply live via the Supabase MCP `apply_migration`; verify with `information_schema.columns` (column set), `pg_constraint` (checks + the partial unique index), and `relrowsecurity` (RLS on) before U3 relies on it.

**Patterns to follow:** the single-user RLS + `on delete cascade` shape in [supabase/migrations/0017_profile_settings.sql](supabase/migrations/0017_profile_settings.sql) and the jsonb-default convention in [supabase/migrations/0007_add_mistake_log.sql](supabase/migrations/0007_add_mistake_log.sql).

**Test scenarios:**
- Test expectation: none (DDL). Verification is the live introspection below.

**Verification:** After `apply_migration`, `pg_get_constraintdef` / `information_schema.columns` show the 11 columns + 3 checks + the partial unique index; `relrowsecurity = true`; a manual two-user RLS probe (via the established `set local request.jwt.claims` transaction) confirms user A cannot select/update user B's plan row.

---

### U2. Pure plan engine — `planEngine.ts`

**Goal:** All scheduling, weighting, daily-task, completion-reconciliation, adherence/streak, and drift logic, pure and node-probe checkable.

**Requirements:** R2, R3, R4, R5, R6, R7, R8, R10 (subsumes the orphaned triage logic).

**Dependencies:** U1 (uses the persisted shapes, but the module is pure — no DB).

**Files:**
- `src/lib/study/planTypes.ts` (new — client-safe types: `WeeklyFocus`, `PlanTask`, `PlanTaskKind`, `CommittedPlanView`, `PlanProgressSummary`, `Availability`, `DriftResult`). Uses `import type` only.
- `src/lib/study/planEngine.ts` (new — import-free except `import type`; mirror the pure-module discipline of [src/lib/study/homeSignals.ts](src/lib/study/homeSignals.ts) and [src/lib/study/reviewQueue.ts](src/lib/study/reviewQueue.ts)).
- `active/probe-plan.mjs` (new, throwaway).

**Approach:**
- `buildWeeklySchedule({ examDate, today, weakAreas, skillWeights })` → `WeeklyFocus[]`: allocate the weeks-until-exam to skills weighted by `weakness × skillWeight` (weakest first), tapering the final 1–2 weeks to `kind: "taper"` (mixed review + a timed mock). Deterministic tie-break by `DIAGNOSTIC_SKILL_ORDER`. Replaces the round-robin in `buildStudyPlan` (which is removed/absorbed). Each `WeeklyFocus` = `{ weekIndex, dateRange, skills, kind }`.
- `generateDailyTasks({ weekFocus, weakestPartBySkill, dueReviewCount, minutesPerDay, daysUntilExam, hasTheoryForSkill })` → `PlanTask[]`: always include `review` (when `dueReviewCount > 0`), then a `drill` task pointing at the **current** weakest part within the week's emphasis skill (R6), then optionally `theory` (grammar weeks) and `paper`, then `mock` in taper weeks — greedily filling up to `minutesPerDay` using `estimateSessionMinutes`. Generalizes the orphaned `getDailyTriage` item-building (R10). Each `PlanTask` = `{ id, kind, title, detail, href, estMinutes }` (id is stable per kind+date for completion keying).
- `reconcileTaskDone(task, { explicitDoneKinds, attemptsToday, dueReviewCount })` → `boolean`: done if its kind is in the day's explicit tick set OR history says so (`paper`/`drill`/`mock` → `attemptsToday > 0` for that kind family; `review` → `dueReviewCount === 0`). (KTD1.)
- `computeAdherence({ plan, completions, dailyActivity, today })` → `PlanProgressSummary`: `adherencePct` (% of elapsed plan days meeting the day minimum), `streakDays` (consecutive active days up to today, from completions ∪ activity — KTD5), `weekSessionsDone` / `weekTarget` (= `days_per_week`), and `verdict: "ahead" | "on-track" | "behind" | null` (gated like `pacingVerdict`; never alarming).
- `detectDrift({ committedWeakest, currentSkills, threshold })` → `DriftResult`: true when the committed front-loaded skill is no longer the weakest by ≥ threshold pts (R7).
- All functions take primitives/plain objects (no Supabase, no `Date.now()` inside — accept `today`/`now`), so the `.mjs` probe imports them directly.

**Patterns to follow:** the pure-derived signal modules ([src/lib/study/homeSignals.ts](src/lib/study/homeSignals.ts), [src/lib/study/sessionLength.ts](src/lib/study/sessionLength.ts)); `SKILL_WEIGHTS` consumption in [src/lib/diagnostics/readiness.ts](src/lib/diagnostics/readiness.ts); the node-probe recipe (import-free + `.mjs` over `.ts`).

**Test scenarios** (via `active/probe-plan.mjs`, asserting against the real `.ts`):
- `buildWeeklySchedule`: 4 weeks to exam, Reading weakest → Reading appears in earlier weeks more than Speaking; the final week is `kind: "taper"`. Covers R5.
- Weeks-until = 1 (exam in ≤7 days) → a single taper week.
- All skills equal accuracy → deterministic order by `DIAGNOSTIC_SKILL_ORDER` (no nondeterminism).
- `generateDailyTasks`: `minutesPerDay = 10` → ~review + one short drill only; `= 60` → review + drill + theory + paper. Always includes a drill even with 0 due reviews. Covers R2.
- Daily drill `href` targets the current weakest part within the week's emphasis skill, not a frozen part. Covers R6.
- `reconcileTaskDone`: explicit tick → done; no tick but `attemptsToday > 0` → paper/drill done; review with `dueReviewCount = 0` → done; ticked task that history also completed → still single done (no double-count). Covers R3.
- `computeAdherence`: 3 of 5 target sessions this week → `weekSessionsDone = 3`, `weekTarget = 5`; consecutive active days yield the right streak; a declining/idle profile returns `verdict: null` (no red). Covers R4, R5, R8.
- `detectDrift`: committed weakest = Reading, but Reading now strongest and Listening weakest by > threshold → drift true; within threshold → false. Covers R7.
- Edge: no exam date → `buildWeeklySchedule` returns `[]` (setup-flow guard); empty `weakAreas` → falls back to the full skill rotation.

**Verification:** `node active/probe-plan.mjs` prints all assertions passing; `npx tsc --noEmit` green.

---

### U3. Server actions — `studyPlan.ts`

**Goal:** Read the committed plan (reconciled), commit, toggle a task, and re-commit — all RLS-scoped and Zod-validated.

**Requirements:** R1, R3, R6, R7, R8, R9.

**Dependencies:** U1, U2.

**Files:**
- `src/actions/studyPlan.ts` (new, `"use server"`).

**Approach:**
- `getCommittedPlan(examOverride?)`: read the active `study_plans` row (RLS scopes to the user via `getClaims().sub`); in parallel read `getDiagnostics()`, `getMistakeLog()` → `countDueForReview`, and a recent-history read (reuse the `readRecentHistory` 28-day pattern from [src/actions/study.ts](src/actions/study.ts) for per-day activity + today's attempts). Build the view model with `planEngine`: today's tasks (live weakest part within the frozen week's skill), reconciled completion (explicit `completions[today]` ∪ history), progress summary, current-week index, and the drift result. Returns `CommittedPlanView | null` (null = no committed plan yet) plus the `Diagnostics` for the header readiness/band line.
- `commitStudyPlan(input)`: Zod-validate `{ exam, examDate, daysPerWeek, minutesPerDay }`; persist exam/date to `profiles` via the existing `updateProfileAction` path (or inline) so the rest of the app stays consistent; generate `weekly_focus` from current diagnostics + `mergeWeakAreas` (reuse from [src/actions/study.ts](src/actions/study.ts)) + `SKILL_WEIGHTS`; archive any existing active plan (`archived_at = now()`), then insert the new active row. Re-check auth. `revalidatePath("/dashboard/plan")` + `revalidatePath("/dashboard")`.
- `togglePlanTask({ date, taskKind, done })`: read the active plan, mutate the `completions` jsonb (`date → set/unset taskKind`), update the row (RLS-scoped), revalidate. Idempotent.
- `recommitStudyPlan()`: convenience wrapper — re-runs `commitStudyPlan` with the current plan's availability + the profile's exam/date (archives + regenerates). Used by the drift nudge (R7).
- Streak (KTD5/R8): computed in `getCommittedPlan` from completions ∪ activity across *all* days, so it survives the archive on re-commit; adherence is computed only over the active plan's days.

**Patterns to follow:** the auth + RLS + parallel-read shape of `getStudyFocus` / `getDailyTriage` in [src/actions/study.ts](src/actions/study.ts); `mergeWeakAreas` reuse from the same file; `updateProfileAction` from [src/actions/profile.ts](src/actions/profile.ts); Zod-in-server-action convention (project "Never do: skip Zod validation").

**Test scenarios:**
- `commitStudyPlan` with a valid input creates exactly one active plan; a second commit archives the first (the partial unique index never errors). Covers R1.
- `commitStudyPlan` persists exam/date to `profiles` so `/dashboard` and Settings stay in sync.
- `togglePlanTask` sets then unsets a kind for a date idempotently; an invalid `taskKind` is rejected by Zod.
- `getCommittedPlan` for a user with a paper completed today returns that day's `paper` task as done **without** an explicit tick (history reconciliation). Covers R3.
- `getCommittedPlan` drill `href` reflects the current weakest part even though the weekly schedule is frozen. Covers R6.
- `recommitStudyPlan` after drift archives the old plan, generates a fresh `weekly_focus`, resets adherence, and preserves the streak. Covers R7, R8.
- Auth: an unauthenticated call returns null / no-op (never throws, never leaks another user's plan). Covers R9.

**Verification:** `npx tsc --noEmit` green; a throwaway node/SQL probe (or the dev server) confirms commit → row present, toggle → jsonb updated, re-commit → exactly one active row.

---

### Phase B — Surface

### U4. Plan setup + commit flow

**Goal:** The no-committed-plan and no-exam-date states: pick exam + date + availability and commit.

**Requirements:** R1, R4 (initial 0-state), R11.

**Dependencies:** U3.

**Files:**
- `src/components/study/PlanSetupForm.tsx` (new — extends the existing [src/components/study/PlanExamForm.tsx](src/components/study/PlanExamForm.tsx) with two availability inputs; on submit calls `commitStudyPlan`).
- `src/app/(app)/dashboard/plan/page.tsx` (edit — render the setup card when `getCommittedPlan()` returns null or there's no exam date).

**Approach:**
- `PlanSetupForm`: exam select + date + `daysPerWeek` (1–7) + `minutesPerDay` (a small set: 15/30/45/60). Defaults from the most recent plan's availability when re-committing. Submit → `commitStudyPlan` → the page re-renders into the active state.
- Page: keep the existing `noDateTitle` / `passedTitle` empty-state shells; route the primary CTA through `PlanSetupForm`. A fresh learner (no history) still gets a plan seeded from the placement estimate (via `mergeWeakAreas`, already handled in U3) with adherence/streak at 0 (R11).

**Patterns to follow:** [src/components/study/PlanExamForm.tsx](src/components/study/PlanExamForm.tsx) (form + `useTransition` + action call), the `Card`/`Section`/`Button` shells already in the plan page.

**Test scenarios:**
- No exam date → setup card shown; committing with a date + availability transitions to the active plan.
- Re-opening setup pre-fills the last availability.
- Submitting an invalid date / out-of-range availability surfaces the Zod error (no crash). Covers R11.
- `Test expectation: form behavior verified via the dev server + the U3 action probe (no test runner in this repo).`

**Verification:** `npm run build` green; manual commit on the dev server creates the active plan and renders the active surface.

---

### U5. Active-plan surface — Today + Progress + Timeline + Drift

**Goal:** Rebuild the active `/dashboard/plan` into the committed daily driver and remove the orphaned triage engine.

**Requirements:** R2, R3, R4, R5, R6, R7, R10.

**Dependencies:** U3, U4.

**Files:**
- `src/app/(app)/dashboard/plan/page.tsx` (rewrite — active state composes the four panels from `getCommittedPlan()`).
- `src/components/study/PlanTodayTasks.tsx` (new, client — tickable today tasks, optimistic via `togglePlanTask` in a transition; supersedes `DailyTriage`).
- `src/components/study/PlanProgress.tsx` (new — adherence, streak, week-sessions vs target bar, on-track verdict).
- `src/components/study/PlanTimeline.tsx` (new — frozen weekly emphasis, current-week highlight, per-week completion ticks).
- `src/components/study/PlanDriftNotice.tsx` (new — drift nudge + re-commit button calling `recommitStudyPlan`).
- Remove `src/components/study/DailyTriage.tsx` and the `getDailyTriage` / `DailyTriage` exports + `TriageItem` / `DailyTriage` types from [src/actions/study.ts](src/actions/study.ts) (orphaned — grep-confirmed rendered nowhere). (R10.)

**Approach:**
- `PlanTodayTasks`: renders `view.todayTasks` with done/pending states (reuse the `DailyTriage` visual: check vs dot, line-through, muted done rows). A tick calls `togglePlanTask` optimistically; history-auto-completed tasks render done and are not un-tickable in a way that lies (a tick only adds an explicit completion).
- `PlanProgress`: streak chip, adherence %, "N of M sessions this week" with a progress bar, and the verdict (positive/neutral copy only — KTD5/R4).
- `PlanTimeline`: maps `view.weeklyFocus`, highlighting `view.currentWeekIndex`; past weeks show how many planned days were met (from completions ∪ activity); the taper week reads "Mixed review + timed mock".
- `PlanDriftNotice`: shown only when `view.drift.drifted`; "Your plan now front-loads {committed}, but {current} is your weakest — refresh it?" → `recommitStudyPlan`.
- Keep the "why this plan" provenance line (extend, not replace).

**Patterns to follow:** [src/components/study/DailyTriage.tsx](src/components/study/DailyTriage.tsx) (done/pending row visuals to carry over), the optimistic-tick + `useTransition` pattern used elsewhere in the app, the `Card`/`BlobField` styling of [src/components/dashboard/DoThisNextCard.tsx](src/components/dashboard/DoThisNextCard.tsx).

**Test scenarios:**
- Active plan renders Today (tasks), Progress (adherence/streak/verdict), Timeline (current week highlighted), and the provenance line.
- Ticking a task flips it to done optimistically and persists; reloading keeps it done.
- A paper completed today shows the paper task done with no manual tick (R3).
- Drift present → the notice renders; re-commit regenerates and the notice clears (R7).
- Grep after removal confirms zero remaining references to `getDailyTriage` / `DailyTriage` (R10).
- `Test expectation: rendering verified via the dev server + the U2/U3 probes; tsc enforces the removed-export references are all cleaned up.`

**Verification:** `npx tsc --noEmit` green (catches any dangling `DailyTriage`/`getDailyTriage` import); `npm run build` green; manual: tick/untick persists, drift→re-commit works.

---

### U6. i18n — extend `dashboard.plan`

**Goal:** Localize all new copy across en/ro/es/fr.

**Requirements:** R12.

**Dependencies:** U4, U5 (keys are known once the surfaces exist).

**Files:**
- `messages/en/dashboard.json`, `messages/ro/dashboard.json`, `messages/es/dashboard.json`, `messages/fr/dashboard.json` (extend the existing `plan` object).

**Approach:**
- Add keys under `dashboard.plan` for: availability labels (days/week, minutes/day), commit/re-commit CTAs, the four task kinds' titles/details/CTAs (reuse `dashboard.triage.*` / `dashboard.today.*` copy where it already fits, rather than duplicating), adherence/streak/week-target/verdict strings (with ICU plurals), and the drift notice. Romanian uses the one/few/other plural forms already established in the catalogs.
- Run `npm run i18n:check` (the parity script) until green.

**Patterns to follow:** the existing `dashboard.plan` / `dashboard.triage` entries (lines 59–81, 269+ of [messages/en/dashboard.json](messages/en/dashboard.json)); ICU plural usage already in `daysToExam` / `review.title`.

**Test scenarios:**
- `Test expectation: none (copy)` — verification is the parity script.

**Verification:** `npm run i18n:check` green (all four locales have every new key); the page renders each locale without missing-key fallbacks.

---

### U7. Dashboard coupling + surfacing decision

**Goal:** Connect the committed plan to the dashboard without surface sprawl; decide nav placement.

**Requirements:** R10 (single driver), and the surfacing decision below.

**Dependencies:** U5.

**Files:**
- `src/components/dashboard/DoThisNextCard.tsx` (light edit if needed — its "View full plan" button already routes to `/dashboard/plan`; ensure copy still fits the committed flow).
- `src/app/(app)/dashboard/page.tsx` (optional — surface the plan streak / today-progress as a small read-only signal if it composes cleanly; otherwise leave the dashboard as-is and keep the plan reached via the card).
- `src/app/(app)/layout.tsx` (only if adding a nav entry — see decision).

**Approach / decision:**
- **Recommended:** keep the plan reached from the dashboard's `DoThisNextCard` (no new nav entry). The project's dashboard↔surface-consolidation history warns against adding parallel surfaces; the dashboard's primary CTA already flows into the plan, and the plan is now the daily driver. Optionally show the streak chip on the dashboard for a pull-back signal.
- **Alternative (flagged, not default):** add a "Plan" nav entry (all four `nav.json` + `navLinks` + `BottomTabBar` icon) if the plan should be a first-class top-level destination. This is a small, additive change but expands the nav; defer unless explicitly wanted.

**Patterns to follow:** `navLinks` in [src/app/(app)/layout.tsx](src/app/(app)/layout.tsx); the no-new-key reuse of `nav.*` labels.

**Test scenarios:**
- The dashboard CTA reaches the plan; the plan is the only daily-task surface (grep: no orphaned triage render).
- If the streak chip is added, it reads from `getCommittedPlan` (or `getStudyFocus`) with no extra DB round-trip beyond what's already fetched.
- `Test expectation: navigation + render verified via the dev server.`

**Verification:** `npm run build` + `npm run i18n:check` green; clicking through dashboard → plan works; the active branch deploys to a Vercel preview (per the project's post-change check).

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| **Honest-numbers regression** — a committed plan dishonestly shows tasks incomplete or a "behind" alarm when the learner clearly practised. | Medium | High (violates a core project value) | KTD1 reconciliation (tick ∪ history); KTD5 no "red failure" verdict (mirror `pacingVerdict`); adherence framed positively. Test scenarios in U2/U3 assert auto-completion. |
| **Staleness** — the frozen weekly schedule drifts from real progress. | High (by design of "committed") | Medium | KTD3 drift detection + re-commit nudge (R7); the daily weak-area link stays live within the frozen frame (R6). |
| **Surface sprawl** — a second parallel daily-task surface. | Medium | Medium | R10: supersede + remove the orphaned `getDailyTriage`/`DailyTriage`; U7 keeps the plan reached from the dashboard, no default nav entry. |
| **Migration / RLS error on the live shared DB.** | Low | High | KTD8: apply via MCP + verify `information_schema`/`pg_constraint`/`relrowsecurity` + a two-user RLS probe before U3; additive table, does not gate `history` inserts. |
| **Timezone inconsistency** in day keys (streak/adherence off by a day). | Medium | Medium | Use UTC day keys throughout, matching `reviewQueue`/`homeSignals`/diagnostics conventions; engine functions take an explicit `today`/`now` so probes pin it. |
| **i18n parity break** ships an English fallback. | Medium | Low | R12 + the `i18n:check` gate at U6 and before push. |

---

## Phased Delivery

- **Phase A (U1–U3)** — migration + pure engine + actions. No user-visible change (the page still renders the old plan until U4/U5). Checkpoint: `tsc` + `node active/probe-plan.mjs` + the live RLS probe all green. Commit per unit. (Do **not** push a no-op-visual deploy; Phase A can ship together with Phase B, or as its own commit without a preview.)
- **Phase B (U4–U7)** — setup flow, active surface, i18n, dashboard coupling. Checkpoint: `tsc` + `npm run build` + `npm run i18n:check` green; push the `feat/...` branch for a Vercel **preview** (never production) and verify the commit → tick → drift → re-commit round-trip on the preview with the test login.

Per the project standard, the canonical post-change check is the Vercel preview; include the test credentials (`test@nexuswork.app` / `NexusDemo2026!`) alongside any preview URL.

---

## Scope Boundaries

### In scope
- Committed, stored, ticked study plan with adherence + streak (R1, R3, R4, R8).
- Adaptive weighted weekly schedule + live daily weak-area link + drift→re-commit (R5, R6, R7).
- Reality-reconciliation against `history` (R3, KTD1).
- Superseding the orphaned daily-triage engine (R10).
- Localization (R12).

### Deferred to Follow-Up Work
- **Plan reminders / Web Push** for the exam plan (the Teaching-Mode push infra exists; wiring exam-plan reminders is its own plan).
- **Per-task autosave of partial work** / mid-task resume inside a plan day.
- **A nav "Plan" entry** (U7 alternative) — additive, deferred unless wanted.
- **Multi-plan history / plan templates / sharing a plan with a teacher** (classroom integration).
- **A surfaced streak/adherence widget on the dashboard home** beyond the optional chip in U7.

### Outside this product's identity
- Gamified rewards beyond an honest activity streak (no XP, no leaderboard, no flame — consistent with the project's no-gimmicks stance).

---

## Open Questions (deferred to implementation)

- Exact `minutesPerDay` buckets and the `estimateSessionMinutes` → task-count mapping (tune against a real session; the engine takes it as a parameter so it's trivially adjustable).
- The drift threshold (pts of accuracy divergence) — start conservative (e.g. the committed skill is no longer in the bottom two by ≥ ~8 pts) and tune.
- Whether the taper is the final 1 or 2 weeks (depends on weeks-until-exam; the engine decides, but the cutoff is a tuning knob).
- Whether to show the optional dashboard streak chip in U7 (low-risk, decide during build based on layout fit).

---

## Sources & Research

- Current plan engine: [src/lib/study/planner.ts](src/lib/study/planner.ts), page [src/app/(app)/dashboard/plan/page.tsx](src/app/(app)/dashboard/plan/page.tsx).
- Orphaned daily-triage (to supersede): [src/actions/study.ts](src/actions/study.ts) (`getDailyTriage`), [src/components/study/DailyTriage.tsx](src/components/study/DailyTriage.tsx) — grep-confirmed rendered nowhere.
- Live signals reused: `getDiagnostics` / `computeDiagnostics` ([src/actions/diagnostics.ts](src/actions/diagnostics.ts), [src/lib/diagnostics/compute.ts](src/lib/diagnostics/compute.ts)), `SKILL_WEIGHTS` ([src/lib/diagnostics/readiness.ts](src/lib/diagnostics/readiness.ts)), review queue ([src/lib/study/reviewQueue.ts](src/lib/study/reviewQueue.ts)), home signals ([src/lib/study/homeSignals.ts](src/lib/study/homeSignals.ts)), session minutes ([src/lib/study/sessionLength.ts](src/lib/study/sessionLength.ts)).
- Task routes: `/practice/[exam]/[part]`, `/dashboard/review`, `/learn/theory`, `/mock` (+ `startMockAction` in [src/actions/mock.ts](src/actions/mock.ts)).
- Schema + conventions: migrations up to `0037` (next is `0038`); `profiles.preferences`/`exam_date` ([src/lib/profile/types.ts](src/lib/profile/types.ts)); single-user RLS pattern from `history`/`profiles`.
- Institutional learnings honored: node-probe recipe (import-free + `.mjs`), live-migration verify discipline (`pg_get_constraintdef`/`information_schema`), the dashboard↔surface-consolidation caution, the honest-numbers / no-red-verdict value, and i18n parity (`npm run i18n:check`).
