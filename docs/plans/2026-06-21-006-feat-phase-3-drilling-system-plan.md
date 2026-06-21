---
title: "feat: Phase 3 — Practice what you're weak at (the drilling system)"
type: feat
status: completed
date: 2026-06-21
origin: docs/roadmap.md (Phase 3)
---

# feat: Phase 3 — Practice what you're weak at (the drilling system)

## Summary

Close the learning loop: turn the mistakes and weak areas the app already tracks into a guided
"what to practise next" system. Phase 3 is a **selection / scheduling / classification / planning
layer on top of generators that already exist** — the app already has similar-mistake drills,
drill sets, and a contextual word-drill (`generateContextualDrillAction`). This phase adds: a naive
spaced-repetition review queue, a "do this next" weak-area engine, an AI mistake-pattern classifier
with a weekly summary, one-tap drills for the specific words/structures a learner keeps missing, an
exam-date study planner, and a single daily triage view that ties it together with the Phase 2
readiness estimate.

Designed to ship with **no migration**: naive scheduling is computed from existing `mistake_log`
timestamps, pattern tags ride on the `mistake_log` JSONB, and the planner is computed statelessly
from `profiles.exam_date` + diagnostics. True SM-2 scheduling is a deliberate fast-follow.

---

## Problem Frame

The app records every wrong answer in `history.mistake_log` and exposes a mistakes hub with
similar-drill generation, custom drill sets, and `similarPractice` tracking. Phase 2 added a
diagnostics layer that already knows the learner's weakest skills/parts. What's missing is the
**loop**: nothing decides *what to practise today*, nothing resurfaces old mistakes on a schedule,
nothing names the recurring linguistic pattern behind a cluster of mistakes, and nothing schedules
study against the exam date. Phase 3 builds that connective layer and surfaces it as a daily
triage.

Cold-start risk: a brand-new user has no mistakes. The queue seeds from the Phase 2 placement
result and the first papers; the daily view always has a sensible action (take a paper / placement).

---

## What already exists (reused, not rebuilt)

| Capability | Existing seam | Phase 3 use |
|---|---|---|
| Similar-mistake drill | `generateSimilarMistakeDrillAction` ([src/actions/practice.ts](src/actions/practice.ts)) | Driven by the review queue |
| Similar drill SET | `generateSimilarDrillSetAction` | Batch drilling a weak cluster |
| Contextual word drill | `generateContextualDrillAction(word, exam, partType)` | One-tap drill of a missed word (feature #5) |
| Custom drill sets | `custom_drill_sets` + `getCustomDrillSet*` ([src/actions/history.ts](src/actions/history.ts)) | Saved targeted sets |
| Mistake records | `history.mistake_log` + `updateMistakeLog` ([src/lib/exercises/mistakeLog.ts](src/lib/exercises/mistakeLog.ts)) | Source of the queue + pattern tags |
| Drill runner | [MistakePracticeSession.tsx](src/components/MistakePracticeSession.tsx) | Review-queue runner |
| Weak-area data | `getDiagnostics` ([src/actions/diagnostics.ts](src/actions/diagnostics.ts)) | Weakest skill/part for "do next" + planner |
| Readiness % | Phase 2 diagnostics | Daily triage header |
| Exam date / target | `profiles.exam_date`, `target_exam` (Phase 0b) | Study planner schedule |

---

## Key Technical Decisions

1. **No migration — ship naive and stateless.** (a) Spaced repetition orders unresolved mistakes
   **oldest-missed-first** from existing `mistake_log` timestamps; no stored interval/ease. (b)
   Pattern tags are written onto `mistake_log` entries (JSONB) via the existing `updateMistakeLog`
   seam — no new column. (c) The study planner is computed on the fly from `profiles.exam_date` +
   diagnostics; "done today" is inferred from today's `history` rows. **True SM-2** (stored
   ease/interval, review intervals that grow) is a deliberate fast-follow (roadmap open-decision
   #4) and is the only piece that would add persistence.

2. **Phase 3 is a layer over existing generators.** New code selects, schedules, classifies, and
   plans; it calls `generateContextualDrillAction` / `generateSimilarMistakeDrillAction` /
   `generateSimilarDrillSetAction` for the actual drills. No new generation pipeline.

3. **The pattern classifier mirrors `aiCheck`/`aiExplain`.** One batched `chatJson` call over a set
   of mistakes returns `{ mistakeKey → { category, label } }`; timeout + graceful empty-map
   fallback; gated by an env flag. Tags are advisory (they guide grouping/summaries), never alter a
   grade, so a wrong tag is low-harm.

4. **Reuse the Phase 2 weak-area data, don't recompute.** The "do this next" engine and the planner
   read `getDiagnostics()` (weakest skill/part, readiness) rather than re-deriving accuracy.

5. **Cold-start seeding.** When the review queue is empty, surface the placement test and a first
   paper; the planner degrades to a generic schedule when `exam_date` is unset.

6. **Daily triage is one computed view, not stored tasks.** `/dashboard/today` recomputes each load
   from (due review queue + weakest-area drill + a paper) and marks items done from today's
   attempts — no task table, no cron.

---

## High-Level Technical Design

Phase 3 inserts a connective layer between the existing data/generators and a small set of new
views.

```mermaid
flowchart TD
  ML[(history.mistake_log)] --> Q[Review queue - naive oldest-first]
  ML --> CL[Pattern classifier - AI, tags on mistake_log]
  DIAG[getDiagnostics: weak skills + readiness] --> NX[Next-best-action engine]
  PROF[profiles.exam_date / target_exam] --> PL[Study planner - backward schedule]
  DIAG --> PL
  Q --> NX

  CL --> PAT[Patterns + weekly summary view]
  NX --> TODAY[/dashboard/today - daily triage/]
  Q --> TODAY
  PL --> TODAY
  PL --> PLANVIEW[/dashboard/plan - study schedule/]

  Q -. drills via .-> GEN[existing generators:<br/>contextual / similar-mistake / drill-set]
  PAT -. drill word/pattern via .-> GEN
  HIST[(today's history rows)] -. marks done .-> TODAY
```

New modules are thin: pure scheduling/planning logic in `src/lib/study/*`, one AI classifier in
`src/lib/exercises/aiClassify.ts`, read actions, and presentational views. Everything drillable
routes back into the existing generators.

---

## Scope Boundaries

### In scope (all 7 roadmap items)
- Automatic weak-area "do this next" surfacing.
- Naive spaced-repetition mistake queue (oldest-unresolved-first).
- Mistake-pattern classifier + weekly summary.
- One-tap drills for specific missed words/structures (reusing `generateContextualDrillAction`).
- Exam-date study planner (backward-scheduled).
- Daily triage view combining planner + readiness + review queue.

### Deferred to Follow-Up Work
- **True SM-2 scheduling** (stored ease/interval, growing intervals) — fast-follow; the only piece
  needing a migration.
- **First-mock cold-start seeding** — depends on the Phase 5 timed mock, which does not exist yet;
  seed from placement for now.

### Out of scope (non-goals)
- New exercise generators or a new generation pipeline.
- Notifications / email digests / calendar export (roadmap Phase 8).
- Any change to grading, scoring, or the mistake-capture path itself.

---

## Implementation Units

### U1. Next-best-action engine ("do this next")

**Goal:** A single source of truth for what the learner should do now.

**Dependencies:** none (reads existing data).

**Files:**
- `src/lib/study/nextUp.ts` (create) — pure ranking logic.
- `src/actions/study.ts` (create) — `getStudyFocus()` read action.

**Approach:** `getStudyFocus()` reads `getDiagnostics()` (weakest skill/part, readiness) and a
count of due review items (U2 helper), and returns a ranked recommendation: drill-due-mistakes vs
practise-weakest-part vs take-a-paper vs take-placement (cold start). Pure ranking in `nextUp.ts`
(input: diagnostics summary + due count → ordered actions) so it is testable without a DB.

**Patterns to follow:** `nextAction` logic now on [src/app/(app)/dashboard/page.tsx](<src/app/(app)/dashboard/page.tsx>);
`getClaims()` + RLS read pattern in [src/actions/diagnostics.ts](src/actions/diagnostics.ts).

**Test scenarios (verify):**
- No attempts → top action is "take placement / first paper".
- Due mistakes > 0 → top action is "drill due mistakes".
- No due mistakes, has history → top action is "practise <weakest part>".

**Verification:** `tsc` green; `getStudyFocus()` returns a consistent ranking for seeded inputs.

---

### U2. Naive spaced-repetition review queue

**Goal:** A "Today's review" queue that resurfaces unresolved mistakes oldest-first and drills them.

**Dependencies:** U1 (shares the due-count helper).

**Files:**
- `src/lib/study/reviewQueue.ts` (create) — pure ordering/cap logic.
- `src/actions/study.ts` (modify) — `getReviewQueue()` returning ordered `MistakeRow[]`.
- `src/app/(app)/dashboard/review/page.tsx` (create) — the queue UI.
- `src/components/ReviewQueue.tsx` (create) — list + "start review" entry into the existing drill flow.

**Approach:** `getReviewQueue()` reuses `getMistakeLog()`/`getAllMistakes()` ([src/actions/history.ts](src/actions/history.ts)),
filters to unresolved + non-dismissed, orders by oldest `lastMissedAt`/`created_at`, caps to a
daily N. Drilling reuses `generateSimilarMistakeDrillAction` / `MistakePracticeSession` — no new
generator. Empty queue → cold-start CTA (placement + practice).

**Patterns to follow:** the mistakes hub drill flow ([src/components/MistakePracticeSession.tsx](src/components/MistakePracticeSession.tsx),
`submitSimilarMistakeDrillAction`); `MistakeRow` shape in [src/actions/history.ts](src/actions/history.ts).

**Test scenarios (verify):**
- Mistakes across dates → queue ordered oldest-missed-first, capped at N.
- Resolved/dismissed mistakes excluded.
- Empty → cold-start CTA, no crash.
- Completing a drill updates `similarPractice` via the existing submit path.

**Verification:** build green; review page drills a real mistake end-to-end on the preview.

---

### U3. Mistake-pattern classifier

**Goal:** Tag mistakes with named linguistic categories ("negative prefixes", "preposition choice").

**Dependencies:** none (operates on mistake data).

**Files:**
- `src/lib/exercises/aiClassify.ts` (create) — `classifyMistakePatterns(mistakes)`.
- `src/lib/exercises/mistakeLog.ts` (modify) — carry an optional `pattern` field on log entries.
- `src/actions/study.ts` (modify) — wire classification into the patterns read (compute-on-view or
  persist tag via `updateMistakeLog`).

**Approach:** One batched `chatJson` over a set of mistakes (prompt: each item's prompt + correct
vs given answer → a short category + human label), returns `{ mistakeKey → { category, label } }`.
Timeout + graceful empty-map fallback; env-gated (`DISABLE_AI_CLASSIFY`). Tags stored on the
`mistake_log` JSONB entry (no migration) so they compute once. Advisory only — never affects a grade.

**Patterns to follow:** [src/lib/exercises/aiCheck.ts](src/lib/exercises/aiCheck.ts) and
[src/lib/exercises/aiExplain.ts](src/lib/exercises/aiExplain.ts) (batched verdict map, timeout,
empty fallback, env gate); `updateMistakeLog` JSONB write in [src/lib/exercises/mistakeLog.ts](src/lib/exercises/mistakeLog.ts).

**Test scenarios (verify):**
- A batch of varied mistakes returns a category+label per key; malformed/empty model output →
  empty map, no throw.
- Re-classifying an already-tagged mistake reuses the stored tag (no duplicate AI call).
- A word-formation negative-prefix miss and a preposition miss get distinct categories.

**Verification:** `tsc` + build; classifier returns sane categories for seeded mistakes on preview.

---

### U4. Patterns view + weekly summary

**Goal:** Show the learner their recurring patterns with a short written analysis.

**Dependencies:** U3.

**Files:**
- `src/components/study/PatternSummary.tsx` (create) — grouped categories + counts.
- `src/lib/exercises/aiClassify.ts` (modify) — `summarizeWeek(patterns)` one-paragraph summary.
- Surface on the Diagnostics page ([src/app/(app)/dashboard/diagnostics/page.tsx](<src/app/(app)/dashboard/diagnostics/page.tsx>)) or a `patterns` section.

**Approach:** Group the U3-tagged mistakes by category, count + list examples, and render a single
AI paragraph summarising the week's dominant patterns and one focus suggestion. Each category links
to a targeted drill (U5). Summary is best-effort (degrades to the grouped list if the AI call
fails).

**Patterns to follow:** grouping style in [src/lib/exercises/mistakeGrouping.ts](src/lib/exercises/mistakeGrouping.ts);
panel style of [src/components/diagnostics/SkillBreakdown.tsx](src/components/diagnostics/SkillBreakdown.tsx).

**Test scenarios (verify):**
- Mistakes across 3 categories render grouped with counts.
- No tagged mistakes → panel hidden / empty-state, no crash.
- Summary failure → grouped list still renders.

**Verification:** build green; patterns panel reads correctly on preview.

---

### U5. One-tap targeted drills for missed words/structures

**Goal:** Drill the specific word or structure a learner keeps missing, in context.

**Dependencies:** U3 (provides the word/structure list), U4 (entry points).

**Files:**
- `src/components/study/PatternSummary.tsx` (modify) — "Drill this" buttons.
- `src/actions/study.ts` (modify) — thin wrapper if needed to collect the target word/part.

**Approach:** Collect the recurring missed words/structures from tagged mistakes and offer a one-tap
drill via the **existing** `generateContextualDrillAction(word, exam, partType)` (already renders a
`ContextualDrill`). Mostly wiring; no new generator. For a structural pattern (not a single word),
route to `generateSimilarDrillSetAction` on the relevant part.

**Patterns to follow:** existing contextual-drill call sites and `ContextualDrill` rendering;
`generateSimilarDrillSetAction` usage.

**Test scenarios (verify):**
- "Drill this word" → contextual drill renders and is answerable.
- A structural pattern routes to a similar drill set on the right part.
- An over-long/invalid word is rejected by the existing action guard.

**Verification:** build green; a tapped pattern produces a real drill on preview.

---

### U6. Exam-date study planner

**Goal:** A backward-scheduled plan from today to the exam date, weighted by weak areas.

**Dependencies:** none for the math; reads diagnostics + profile.

**Files:**
- `src/lib/study/planner.ts` (create) — pure schedule builder.
- `src/actions/study.ts` (modify) — `getStudyPlan()` reading `profiles.exam_date`/`target_exam` + diagnostics.
- `src/app/(app)/dashboard/plan/page.tsx` (create) — the plan view.

**Approach:** `planner.ts` takes `exam_date`, today, and ranked weak areas → a per-week (or
per-block) focus schedule that front-loads the weakest skills and tapers to mixed review near the
exam. Stateless. Degrades to a generic "keep practising / take placement" plan when `exam_date` is
unset. No persistence.

**Patterns to follow:** date handling in [src/actions/diagnostics.ts](src/actions/diagnostics.ts)
(`weekStartIso`); profile read in [src/actions/diagnostics.ts](src/actions/diagnostics.ts).

**Test scenarios (verify):**
- Exam in 6 weeks + 3 weak skills → schedule front-loads weak skills, mixed review in the final week.
- Exam date in the past / today → "exam is here" state, no negative weeks.
- No exam_date → generic plan, no crash.

**Verification:** `tsc` + build; plan view renders a sensible schedule for a seeded profile.

---

### U7. Daily triage view ("do this today")

**Goal:** One screen that says exactly what to do today.

**Dependencies:** U1, U2, U6, Phase 2 readiness.

**Files:**
- `src/app/(app)/dashboard/today/page.tsx` (create) — the triage view.
- `src/components/study/DailyTriage.tsx` (create) — the checklist UI.
- `src/actions/study.ts` (modify) — `getDailyTriage()` composing the pieces.

**Approach:** `getDailyTriage()` composes: today's due review items (U2), the weakest-area drill
(U1), one suggested paper, and the readiness % header (Phase 2). "Done today" is inferred from
today's `history` rows (e.g., a paper completed, drills done) — no task storage. Link each item to
its action. Add a Dashboard tile / nav entry to reach it.

**Patterns to follow:** the launchpad next-action card in [src/app/(app)/dashboard/page.tsx](<src/app/(app)/dashboard/page.tsx>);
readiness display in [src/components/diagnostics/ReadinessPanel.tsx](src/components/diagnostics/ReadinessPanel.tsx).

**Test scenarios (verify):**
- New user → triage shows placement + first paper, nothing errors.
- Due mistakes + weak area + readiness all present → all three triage items render with correct links.
- After completing today's paper, that item shows done (inferred from history).

**Verification:** build green; daily triage is coherent and links work on preview.

---

## System-Wide Impact

- **Auth/RLS:** all new reads use `getClaims()` + RLS scoping; no new policy. The classifier writes
  only the caller's own `mistake_log` (via the existing `updateMistakeLog` path).
- **AI cost:** one new batched classifier call (env-gated, cached on the log entry) + one optional
  weekly-summary call. Drilling reuses existing generators. No change to the submit hot path.
- **No migration**, no new table, no change to grading or mistake capture.

---

## Risks & Mitigations

- **Cold start (no mistakes yet).** Mitigation: queue + triage seed from the placement result and
  always offer a first paper; planner degrades gracefully without `exam_date`.
- **Classifier mislabels a pattern.** Mitigation: tags are advisory (grouping/summary only), never
  touch a grade; graceful empty fallback; categories are coarse and human-readable.
- **Naive SR resurfaces too much at once.** Mitigation: cap the daily queue to N; oldest-first so
  the backlog drains predictably. SM-2's smarter spacing is the deferred fast-follow.
- **Planner over-promises with a far exam date.** Mitigation: schedule is advisory and recomputed
  daily; no stored commitments to drift out of date.

---

## Testing note

The repo has **no test runner** (project CLAUDE.md). Verification per unit is `npx tsc --noEmit`,
`npm run build`, and a manual preview walk-through. Pure modules (`nextUp.ts`, `reviewQueue.ts`,
`planner.ts`) have their input → expected-output cases enumerated above; confirm them with a
throwaway script or by reading seeded output.

---

## Sequencing

Phase A: U1 (next-best-action) → U2 (review queue). Phase B: U3 (classifier) → U4 (patterns +
summary). Phase C: U5 (targeted drills, needs U3/U4). Phase D: U6 (planner) → U7 (daily triage,
composes U1/U2/U6). U1, U3, and U6 are independent and could be built in parallel; U7 is last.
