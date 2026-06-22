---
title: "feat: Phase 5 — exam realism + shared primitives (sessions, timed mock, pacing, PDF, custom test builder)"
type: feat
status: completed
date: 2026-06-22
origin: docs/roadmap.md (Phase 5)
---

# feat: Phase 5 — Exam realism + shared primitives

## Summary

Build the heavy reusable infrastructure the roadmap front-loads, scoped to the **core primitives** confirmed with the user:

1. A refresh-safe **`sessions`** table (the keystone) powering timed mock sittings.
2. **Timed mock — both shapes:** per-paper timed sittings (Reading & Use of English; Listening) *and* a full all-skills mock that chains every paper in official order, all on the one session runner.
3. **Timed part-pacing trainer** — elapsed-vs-budget per part, with a trend.
4. **PDF export via print-to-PDF** — print-styled routes + the browser's "Save as PDF" (zero new dependencies), covering a completed-attempt export, a blank worksheet, and an assembled test, each with a separate answer key.
5. **Custom test builder** — pick level/parts/topic, save the definition, launch it through the session runner.

**Deferred to a fast-follow** (out of scope this plan): paste-your-own-text → exercises, custom word-list → in-context drill, and any `@react-pdf/renderer` upgrade.

The phase reuses the existing single-part engine almost entirely: each part submission is *already* its own `history` row, so a "mock" is a set of linked attempts plus a server-persisted session that tracks the live sitting. The Phase-2 `ScoreReport` was explicitly built source-agnostic for exactly this reuse, and Phase-4's `Speaking.onSpeakingComplete` + `InterviewSession` give the full-mock speaking leg for free.

**No automated test runner exists in this repo** (`CLAUDE.md`: "No test runner configured"). Per project convention, verification is `npx tsc --noEmit` + `npm run build` + manual preview. Each feature-bearing unit's **Verification** field therefore enumerates concrete manual scenarios (input → action → expected outcome) rather than test-file paths.

---

## Problem Frame

Today every paper is practised one part at a time, untimed, and marked immediately. There is no way to:
- sit a paper (or a whole exam) under official **time pressure** with a single submit, surviving a refresh/tab-close;
- see whether the learner is **pacing** correctly against the official per-part budget;
- take a test **off-screen** (printable sheet + answer key) for offline or classroom use;
- assemble a **custom** test from chosen parts/level/topic and reuse it.

All four need two new shared primitives — a `sessions` table and a print/PDF path — that later phases (full timed mock variants, teacher printable/assigned tests, completed-test export) reuse. This plan builds those primitives once.

---

## Requirements

Traced to `docs/roadmap.md` Phase 5. IDs are plan-local.

- **R1 — Sessions + timed mock (both shapes).** A `sessions` table holds live multi-step state server-side (refresh-safe). A per-paper timed mock (Reading & Use of English; Listening) runs all its parts under one paper-level countdown with a single submit, ending in the Phase-2 score report. A full all-skills mock chains every paper in official order on the same runner. (Roadmap 5.1)
- **R2 — Pacing trainer.** Per-part elapsed time is captured and shown against the official budget, with a trend over recent attempts. (Roadmap 5.2)
- **R3 — PDF test + answer-key export.** Any exercise or assembled test renders to a printable student sheet plus a separate answer key, exported via the browser's Save-as-PDF. Listening degrades to transcript + an audio link/note. (Roadmap 5.3)
- **R4 — Printable worksheet + completed-test export.** The same print renderer serves a blank worksheet (fresh exercise, no answers) and a completed attempt + key, from different entry points. (Roadmap 5.4)
- **R5 — Custom test builder.** Pick parts/level/topic → save a reusable test definition → launch it (parallel generation) through the session runner. (Roadmap 5.5)

**Risk-killers carried from the roadmap:**
- R1: mock session state must be **server-persisted**, not localStorage-only, so a refresh/tab-close never loses a live sitting.
- R2: pacing budgets must be a transparent, hardcoded table (no AI).
- R3: listening can't be printed as audio — degrade to transcript + a clearly-labelled audio link.

---

## Key Technical Decisions

**KTD1 — A "session" is a server-persisted overlay on existing attempts, not a new submission path.** Each part submitted inside a mock is stored as an ordinary `history` row by the *same* scoring/insert logic `submitAttemptAction` already uses (extracted into a shared `persistAttempt` helper). The `sessions` row stores the sitting's definition, generated exercises, current step, per-paper deadline, and the resulting `history` ids. This keeps mistake-log, explanations, diagnostics, and review pages working unchanged for mock attempts.

**KTD2 — Timing is per-PAPER, not per-part, for the mock (authentic + matches "single submit").** Real Cambridge gives one countdown for the whole Reading & Use of English paper; the candidate self-paces across parts 1–7. So the runner generates all of a paper's part-exercises up front, shows one paper-level timer, lets the learner step through the parts without intermediate marking, and scores everything at paper end (or auto-submits at 0). The **pacing trainer (R2)** is the separate per-part budget feature and uses a different, per-part timing table.

**KTD3 — "Single submit per paper" reuses `ExerciseRenderer`'s existing `onSubmit` contract with new semantics — no component changes.** Inside a mock paper, a part's `onSubmit` means "lock in these answers and advance to the next part" (no feedback shown), not "grade now." The runner accumulates `answersByPart` and calls one `submitMockPaperAction` at paper end. This avoids adding an `onAnswersChange` prop to every exercise component.

**KTD4 — Refresh-safety comes from a server-stamped per-paper deadline.** When a paper starts, the server stamps `deadline_at = now + timeLimitSec`. The client computes remaining time from that timestamp, so a refresh resumes with the correct clock and the already-generated exercises. No client timer is authoritative.

**KTD5 — Print-to-PDF renders STATIC content from the exercise JSONB, not the interactive `ExerciseRenderer`.** A dedicated `PrintableTest` renders questions/options as static text via the existing `itemKeysForExercise` + `describeExerciseItem` seams (the same ones the mistake hub uses), and `PrintableAnswerKey` lists the correct answers. A `@media print` stylesheet hides app chrome; a button calls `window.print()`. This is zero-dependency and reuses proven data accessors. Listening degrades to transcript + a labelled CDN audio link.

**KTD6 — Custom tests store the DEFINITION (specs), not generated content.** A `custom_tests` row holds `{ exam, name, parts: [{part, genre?}], topic? }`. Launch creates a `sessions` row from the spec and generates fresh exercises in parallel (reusing the `runWithConcurrency` helper already in `practice.ts`). Lighter to store, and every launch is fresh practice — matching the engine's variety design. Mirrors the existing `custom_drill_sets` table's shape/RLS exactly.

**KTD7 — One additive migration, applied live via Supabase MCP.** `0019_mock_sessions.sql` creates `sessions`, `custom_tests`, and adds nullable `history.elapsed_sec`. All additive (`create table if not exists`, `add column if not exists`), so production (which never reads them) is unaffected — same pattern as Phase 0b/1/2. RLS scopes everything to `auth.uid() = user_id`.

**KTD8 — Mock generation latency is bounded by route `maxDuration` + parallel generation.** A Reading+UoE paper = 7 `chatJson` calls (parts 1–7) + the Part 1/4/5 key-check passes. Generated in parallel (concurrency 4) this is a few seconds; the mock start/run routes export `maxDuration = 200` (matching the practice route) as a backstop. The key-check is kept (quality matters for the jury), accepted as latency cost.

---

## High-Level Technical Design

### Mock paper lifecycle (state machine)

```mermaid
stateDiagram-v2
    [*] --> generating: startMockAction / startCustomTestAction
    generating --> running: first paper's exercises generated, deadline_at stamped
    running --> running: part onSubmit locks answers, advance part (no marking)
    running --> scoring: last part submitted OR deadline reached (auto-submit)
    scoring --> running: more papers remain -> generate next paper, stamp new deadline
    scoring --> complete: no papers remain -> session.status = submitted
    complete --> [*]: render combined ScoreReport
    running --> abandoned: abandonMockAction / expired
```

### Data flow: start → run → submit → report

```mermaid
flowchart TD
    A[Pick mock or custom test] --> B[startMockAction]
    B --> C[(sessions row:\ndefinition + progress\n+ generated exercises\n+ deadline_at)]
    C --> D[MockRunner client]
    D -->|part onSubmit| D
    D -->|paper end / timeout| E[submitMockPaperAction]
    E --> F[persistAttempt x N parts]
    F --> G[(history rows)]
    E --> H{more papers?}
    H -->|yes| C
    H -->|no| I[session.status = submitted]
    I --> J[Mock results page]
    G --> J
    J --> K[ScoreReport: group history rows\nby diagnosticSkillForPart]
```

### Session shape (directional, not implementation spec)

```
session.definition = {
  exam: Exam,
  template: "reading_uoe" | "listening" | "full" | "custom",
  papers: [
    { id, label, kind: "auto" | "writing" | "listening" | "speaking",
      parts: [{ part: PartId, genre?: WritingGenre }],
      timeLimitSec }
  ]
}
session.progress = {
  stepIndex,                       // current paper
  papers: [
    { exercises: Exercise[],       // generated, stored for refresh-safety
      deadlineAt?: ISO,            // server-stamped when paper starts
      attemptIds: string[],        // history ids once scored
      status: "pending"|"running"|"done" }
  ]
}
```

---

## Output Structure

New files cluster in three new directories plus two new action modules:

```
src/
├── actions/
│   ├── mock.ts                 (U3 — session lifecycle actions)
│   └── customTests.ts          (U4 — custom test CRUD)
├── lib/
│   └── mock/
│       ├── types.ts            (U1 — client-safe Zod session/definition schemas)
│       ├── timing.ts           (U2 — per-paper + per-part time budgets)
│       └── papers.ts           (U2 — official paper assembly per exam)
├── components/
│   ├── mock/
│   │   ├── MockRunner.tsx       (U5 — timed paper loop, resume, auto-submit)
│   │   ├── MockTimer.tsx        (U5 — deadline-driven countdown)
│   │   ├── MockPicker.tsx       (U5 — choose a mock)
│   │   └── CustomTestBuilder.tsx(U4)
│   ├── print/
│   │   ├── PrintableTest.tsx    (U8 — static student sheet)
│   │   └── PrintableAnswerKey.tsx(U8)
│   └── diagnostics/
│       └── PacingPanel.tsx      (U7)
└── app/(app)/
    ├── mock/
    │   ├── page.tsx             (U5 — pick a mock)
    │   ├── [sessionId]/page.tsx (U5 — run; + loading.tsx)
    │   └── [sessionId]/results/page.tsx (U6 — combined report)
    ├── practice/builder/page.tsx(U4)
    └── print/
        ├── attempt/[id]/page.tsx        (U8 — completed attempt + key)
        ├── worksheet/[exam]/[part]/page.tsx (U8 — blank worksheet)
        └── test/[sessionId]/page.tsx    (U8 — assembled test + key)

supabase/migrations/0019_mock_sessions.sql  (U1)
```

The per-unit **Files** lists remain authoritative; the implementer may adjust layout.

---

## Implementation Units

### U1. `sessions` + `custom_tests` schema, `history.elapsed_sec`, and session Zod types

**Goal:** Land the keystone data model and the client-safe types every later unit imports.

**Requirements:** R1, R2 (elapsed_sec), R5.

**Dependencies:** none.

**Files:**
- `supabase/migrations/0019_mock_sessions.sql` (create)
- `src/lib/mock/types.ts` (create)

**Approach:**
- Migration (all additive; apply live via Supabase MCP `apply_migration` after pre-checking `list_migrations`):
  - `public.sessions`: `id uuid pk`, `user_id uuid → auth.users on delete cascade`, `exam text`, `template text`, `definition jsonb`, `progress jsonb`, `status text default 'in_progress'`, `created_at`, `updated_at`. Index `(user_id, created_at desc)`. RLS: select/insert/update/delete own — copy the four policies verbatim from `0008_custom_drill_sets.sql`.
  - `public.custom_tests`: `id`, `user_id`, `name text check 1..80`, `definition jsonb`, `created_at`, `updated_at`. Same RLS pattern.
  - `alter table public.history add column if not exists elapsed_sec integer;` (nullable — old rows and writing/speaking stay null).
- `src/lib/mock/types.ts` (no `"use server"`, no DB imports — client-safe, mirroring `audioKeys.ts`): Zod schemas + inferred types for `MockPaperKind`, `MockPaperDefinition`, `MockSessionDefinition`, `MockPaperProgress`, `MockSessionProgress`, and a `mockTemplateSchema` enum. Reuse `partSchema`/`examSchema`/`exerciseSchema` from `types.ts`.

**Patterns to follow:** `supabase/migrations/0008_custom_drill_sets.sql` (table + RLS), `0017`/`0018` (additive column), `src/lib/listening/audioKeys.ts` (client-safe pure module).

**Test expectation:** none — schema + types, no behavior. **Verification:** `npx tsc --noEmit` clean; Supabase MCP `list_tables` shows `sessions` + `custom_tests` with RLS enabled and `history.elapsed_sec` present; a manual `insert` as one user is not readable by another (RLS) via the SQL editor.

---

### U2. Mock timing config + official paper assembly

**Goal:** Encode the official per-paper time budgets, per-part pacing budgets, and which parts compose each paper for every exam.

**Requirements:** R1, R2.

**Dependencies:** U1.

**Files:**
- `src/lib/mock/timing.ts` (create)
- `src/lib/mock/papers.ts` (create)

**Approach:**
- `timing.ts`:
  - `PAPER_TIME_SEC: Record<Exam, Record<MockPaperKind | template, number>>` — e.g. FCE Reading+UoE = 75 min, Listening ≈ 40 min, Writing = 80 min. (KET/PET/CAE/CPE values per their real durations; a single source-of-truth table.)
  - `PART_BUDGET_SEC: Record<Exam, Partial<Record<PartId, number>>>` — suggested per-part budget (the Reading+UoE paper time split across parts 1–7) for the pacing trainer. Document that these are *guidance* splits, not official per-part limits.
- `papers.ts`:
  - `mockPapers(exam, template): MockPaperDefinition[]` — returns the ordered papers. `reading_uoe` → one `auto` paper with parts 1–7. `listening` → one `listening` paper with `listening_part1..4`. `full` → `[reading_uoe paper, writing paper (writing_part1+writing_part2), listening paper, speaking paper (speaking_part1..4)]`. Pull `timeLimitSec` from `timing.ts`.
- Keep all values hardcoded and commented with their source (Cambridge published durations) — no AI (R2 risk-killer).

**Patterns to follow:** `src/lib/exercises/questionNumbers.ts` (`Record<PartId, …>` tables), `src/lib/diagnostics/readiness.ts` (hardcoded transparent tables).

**Test expectation:** none — pure config. **Verification:** `tsc` clean; `mockPapers("FCE","full")` returns 4 papers with the expected parts and non-zero `timeLimitSec`; `mockPapers("FCE","reading_uoe")` returns 1 paper with parts 1–7.

---

### U3. Mock session server actions + shared `persistAttempt` helper

**Goal:** Create/resume/advance/score a session server-side, reusing the existing scoring/insert logic.

**Requirements:** R1.

**Dependencies:** U1, U2.

**Files:**
- `src/actions/mock.ts` (create)
- `src/actions/practice.ts` (modify — extract `persistAttempt`)

**Approach:**
- Refactor `submitAttemptAction` in `practice.ts`: extract the score → verify → explain → insert body into an internal `persistAttempt({ supabase, userId, exercise, userAnswers, elapsedSec? })` returning `{ id, score, maxScore }`. `submitAttemptAction` becomes a thin auth+quota wrapper around it. **Smallest-change rule: behavior identical for normal practice.**
- `src/actions/mock.ts` (`"use server"`):
  - `startMockAction({ exam, template })` — auth (`getClaims`), quota, build `definition` from `mockPapers`, generate the **first** paper's exercises in parallel (`runWithConcurrency`, reuse from practice.ts — export it), stamp `deadlineAt`, insert the `sessions` row, return `{ sessionId }`.
  - `startCustomTestAction({ customTestId })` — load the saved `custom_tests` definition (RLS-scoped), build a one-paper `auto`/mixed definition, same generation, insert session.
  - `getMockSessionAction({ sessionId })` — RLS-scoped read; returns definition + progress (the runner resumes from this).
  - `lockMockPartAction` is NOT needed — part locking is client-side state; only paper submission hits the server.
  - `submitMockPaperAction({ sessionId, answersByPart })` — load session (RLS), for each auto-marked part call `persistAttempt`; for writing parts call the writing path (`submitWritingAction` internals — extract a `persistWriting` helper or call the action), record `attemptIds`, advance `stepIndex`; if more papers remain, generate the next paper + stamp a new `deadlineAt`; else set `status = 'submitted'`. Return `{ done, nextPaper? }`.
  - `abandonMockAction({ sessionId })` — set `status = 'abandoned'`.
- Speaking papers in the full mock are NOT submitted through `submitMockPaperAction` (speaking is live + graded by `gradeSpeakingAction`); the runner handles the speaking leg client-side and POSTs the resulting attempt ids back via a small `recordSpeakingAttemptsAction({ sessionId, attemptIds })`.
- Validate every input with Zod (`mockTemplateSchema`, `examSchema`, uuid checks). Never trust client-sent scores — always re-score server-side via `persistAttempt`.

**Patterns to follow:** `submitAttemptAction` + `runWithConcurrency` + `generateExerciseAction` (collision exclusion) in `src/actions/practice.ts`; `getClaims()` auth shortcut; `safeActionError`.

**Execution note:** Extract `persistAttempt` first and confirm normal practice still scores identically (manual submit of one part) before building the mock actions on top.

**Test scenarios / Verification (manual — no runner):**
- *Happy path:* `startMockAction({exam:"FCE",template:"reading_uoe"})` returns a sessionId; the session row has 7 generated exercises and a `deadlineAt` ~75 min out.
- *Single submit:* `submitMockPaperAction` with answers for all 7 parts creates 7 `history` rows, sets `status='submitted'` (no further papers), and `attemptIds.length === 7`.
- *Multi-paper advance:* `template:"full"` — after submitting the Reading+UoE paper, `stepIndex` becomes 1 and the writing paper's exercises are generated with a fresh `deadlineAt`.
- *Refresh-safety:* `getMockSessionAction` after start returns the same exercises and a `deadlineAt` in the past-relative remaining window (client recomputes remaining).
- *Auth/RLS:* a second user's `getMockSessionAction` on someone else's sessionId returns not-found.
- *Re-score integrity:* answers are scored server-side; a tampered client score is ignored (only `userAnswers` is read).
- *Regression:* a normal single-part `submitAttemptAction` still returns the same `{id,score,maxScore}` and writes the same columns as before the `persistAttempt` extraction.

---

### U4. Custom test builder (CRUD + UI + launch)

**Goal:** Let the learner assemble, save, and launch a custom test.

**Requirements:** R5.

**Dependencies:** U1 (table), U3 (launch path), U5 (runner it launches into).

**Files:**
- `src/actions/customTests.ts` (create)
- `src/components/mock/CustomTestBuilder.tsx` (create)
- `src/app/(app)/practice/builder/page.tsx` (create)
- `src/components/PracticeSelectorForm.tsx` (reference only — reuse `PART_OPTIONS` shape; consider lifting `PART_OPTIONS` into a shared module if duplication is undesirable)

**Approach:**
- `customTests.ts` (`"use server"`): `saveCustomTestAction({ name, exam, parts, topic? })` (Zod-validate; insert), `listCustomTestsAction()`, `deleteCustomTestAction({ id })` — all RLS-scoped, modeled on the custom_drill_sets CRUD pattern.
- `CustomTestBuilder.tsx` (`"use client"`): level picker (reuse the `EXAMS` array shape), multi-select parts grouped like `PracticeSelectorForm`, optional topic text, name field. "Save" → `saveCustomTestAction`. Saved tests list with "Launch" (→ `startCustomTestAction` → push `/mock/[sessionId]`) and "Delete".
- Route `/practice/builder` renders the builder + saved list (server component reads `listCustomTestsAction`).
- Surface an entry tile on `/practice`.

**Patterns to follow:** `PracticeSelectorForm.tsx` (part/level selection UI), the `custom_drill_sets` action style, `getStudyFocus`-style server-read-then-render.

**Test scenarios / Verification (manual):**
- *Save:* building FCE with parts 1,2,5 + name "My UoE+R set" creates a `custom_tests` row; it appears in the saved list on reload.
- *Launch:* clicking Launch generates those 3 exercises and opens the runner at the first part.
- *Validation:* empty name or zero parts disables Save; a >80-char name is rejected.
- *RLS:* another user cannot list/delete this test.
- *Delete:* removes the row and the list entry.

---

### U5. Session runner (timed paper loop, resume, auto-submit)

**Goal:** The client surface that runs a mock paper-by-paper under the server deadline and survives a refresh.

**Requirements:** R1.

**Dependencies:** U2, U3.

**Files:**
- `src/components/mock/MockRunner.tsx` (create)
- `src/components/mock/MockTimer.tsx` (create)
- `src/components/mock/MockPicker.tsx` (create)
- `src/app/(app)/mock/page.tsx` (create)
- `src/app/(app)/mock/[sessionId]/page.tsx` (create)
- `src/app/(app)/mock/[sessionId]/loading.tsx` (create)

**Approach:**
- `/mock` server page renders `MockPicker` (Reading+UoE, Listening, Full mock buttons → `startMockAction` → push `/mock/[sessionId]`).
- `/mock/[sessionId]` server page reads `getMockSessionAction`, exports `export const maxDuration = 200`, and passes definition+progress to `MockRunner`. If `status === 'submitted'`, redirect to the results page (U6).
- `MockRunner` (`"use client"`):
  - Holds `partIndex` within the current paper and `answersByPart` (lifted from each part's `onSubmit` — KTD3). Renders the current part via `ExerciseRenderer mode="active"`; listening parts render the existing `Listening` component (audio warms as usual); the full-mock **speaking** paper renders the existing `Speaking` with `onSpeakingComplete` (Phase 4) chained like `InterviewSession`, then calls `recordSpeakingAttemptsAction`.
  - `MockTimer` computes remaining from `deadlineAt` (KTD4); at 0 it force-submits the paper with whatever answers exist.
  - Part `onSubmit` stores answers + advances `partIndex` (no marking). After the last part (or on timeout) → `submitMockPaperAction`. On `{done:false}` reset to the next paper; on `{done:true}` push the results page.
  - A "Submit paper early" button and a visible part-stepper ("Part 3 of 7"). Resume on refresh = re-read session (server is the source of truth).
- Reuse the `play()`-in-gesture and autoplay rules already documented for listening/speaking — no new audio plumbing.

**Patterns to follow:** `src/components/PracticeSession.tsx` (transition + submit), `src/components/speaking/InterviewSession.tsx` (remount `<Speaking key={i}>` chaining + completion guard), the practice route's `maxDuration` export.

**Test scenarios / Verification (manual on preview):**
- *Timed sitting:* start a Reading+UoE mock → a 75:00 countdown, parts 1–7 steppable, one final submit lands on the results page with 7 scored parts.
- *Auto-submit:* let the timer hit 0 → the paper submits whatever is filled; unanswered items score 0.
- *Refresh-safety:* mid-paper refresh → same exercises, clock continues from the server deadline (not reset).
- *Full mock:* Reading+UoE → Writing → Listening (audio plays) → Speaking (live, records attempts) → results.
- *Abandon:* navigating away then returning shows the in-progress session resumable; "End" sets abandoned.
- *No feedback mid-paper:* submitting Part 1 inside the mock shows no marking — only the combined report at the end.

---

### U6. Mock combined score report

**Goal:** End a sitting in the Phase-2 statement-of-results style, aggregating the sitting's attempts.

**Requirements:** R1.

**Dependencies:** U3 (attempt ids on the session).

**Files:**
- `src/app/(app)/mock/[sessionId]/results/page.tsx` (create)
- `src/lib/mock/report.ts` (create — pure helper)

**Approach:**
- Server page reads the session (RLS), loads the `history` rows in `attemptIds`, and `report.ts` groups them by `diagnosticSkillForPart`, computing per-skill `score/max` → `ScoreReportSkill[]` via `skillAccuracy` + `bandForAccuracy`, and overall via `overallReadiness`. Feed `ScoreReport` (source-agnostic — KTD from Phase 2). Caption: "Based on this mock sitting."
- List each part with its score and a link to its existing review page (`/dashboard/history/[id]` or `/dashboard/writing/[id]` or `/dashboard/speaking/[id]`).
- A "Print this test + key" link → `/print/test/[sessionId]` (U8).

**Patterns to follow:** `src/actions/diagnostics.ts` `getDiagnostics` (building `ScoreReportSkill[]`), `ScoreReport.tsx`, `InterviewSession.tsx` results layout.

**Test scenarios / Verification (manual):**
- *Aggregation:* a completed Reading+UoE mock shows Reading and Use of English bars populated, others "No data yet"; overall % matches `readinessFormula`.
- *Full mock:* all five skills populated (writing/speaking once graded).
- *Links:* each part row opens its correct review page.
- *Renormalisation:* a Reading+UoE-only sitting's overall is the weighted avg of just the attempted skills (untested skills don't drag it to 0).

---

### U7. Pacing trainer (per-part elapsed vs budget + trend)

**Goal:** Capture per-part time and surface elapsed-vs-budget with a trend.

**Requirements:** R2.

**Dependencies:** U1 (`elapsed_sec`), U2 (`PART_BUDGET_SEC`).

**Files:**
- `src/actions/practice.ts` (modify — `submitAttemptAction`/`persistAttempt` accept optional `elapsedSec`)
- `src/components/PracticeSession.tsx` (modify — start a client timer on mount, pass elapsed on submit)
- `src/components/mock/MockRunner.tsx` (modify — pass per-part elapsed into the paper submit, persisted by `persistAttempt`)
- `src/components/diagnostics/PacingPanel.tsx` (create)
- `src/actions/diagnostics.ts` (modify — expose recent `{part, elapsed_sec, created_at}` rows)
- `src/app/(app)/dashboard/diagnostics/page.tsx` (modify — render `PacingPanel`)

**Approach:**
- Record wall-clock elapsed from exercise mount to submit (client `Date.now()` delta) for auto-marked parts; thread through to `persistAttempt` → `history.elapsed_sec`. Writing/speaking stay null (no meaningful per-part budget there).
- `PacingPanel` reads recent rows with a non-null `elapsed_sec`, compares each to `PART_BUDGET_SEC[exam][part]`, shows over/under per part and a simple trend (last N), reusing the inline-SVG style from `ProgressChart`. Pure read; no AI.

**Patterns to follow:** `src/components/diagnostics/ProgressChart.tsx` (hand-rolled SVG trend), `getDiagnostics` query shape.

**Test scenarios / Verification (manual):**
- *Capture:* completing an FCE Part 1 stores a plausible `elapsed_sec`; the panel shows it vs the budget.
- *Over/under:* a part done faster than budget reads "under"; slower reads "over."
- *Null-safe:* writing/speaking and pre-migration rows (null elapsed) are excluded, not shown as 0.
- *Trend:* multiple attempts of the same part render a trend line.

---

### U8. Print-to-PDF: student sheet, answer key, worksheet, completed-attempt + test export

**Goal:** A zero-dependency printable path covering all R3/R4 entry points.

**Requirements:** R3, R4.

**Dependencies:** none hard (uses exercise data accessors); test-export entry uses U3 sessions.

**Files:**
- `src/components/print/PrintableTest.tsx` (create)
- `src/components/print/PrintableAnswerKey.tsx` (create)
- `src/components/print/PrintButton.tsx` (create — `window.print()` in a gesture)
- `src/app/(app)/print/attempt/[id]/page.tsx` (create)
- `src/app/(app)/print/worksheet/[exam]/[part]/page.tsx` (create)
- `src/app/(app)/print/test/[sessionId]/page.tsx` (create)
- `src/app/globals.css` (modify — `@media print` rules)
- `src/components/exercises/WritingFeedbackPanel.tsx` / review page (modify — add a "Print / Save as PDF" link on `/dashboard/history/[id]`)

**Approach:**
- `PrintableTest` renders, for each part in an exercise (or list of exercises), the part heading/instruction (from `PART_INSTRUCTIONS`), question numbering (from `PART_QUESTION_RANGE`), and each item's prompt/choices as **static text** via `itemKeysForExercise` + `describeExerciseItem`. No inputs. Listening → render the transcript (`listeningSegments`) + a labelled "Audio: <CDN link>" note (KTD5). Speaking/writing → render the prompt/task only.
- `PrintableAnswerKey` renders the correct answers per item (from `describeExerciseItem().correctAnswer`), on its own page (`break-before: page`).
- `@media print`: hide nav/sidebar/buttons (`.no-print`), set black-on-white, page-break rules between parts and before the key.
- Routes:
  - `/print/attempt/[id]` — load a `history` row (RLS) → `PrintableTest` (with the learner's answers optionally shown) + key. The completed-test export (R4).
  - `/print/worksheet/[exam]/[part]` — generate a fresh exercise (server) → blank `PrintableTest` (no key, or key on demand). The offline worksheet (R4).
  - `/print/test/[sessionId]` — load the mock/custom session's exercises → assembled `PrintableTest` + key (R3).
- `PrintButton` calls `window.print()` inside the click handler (gesture rule).

**Patterns to follow:** `src/lib/exercises/itemDetails.ts` (`itemKeysForExercise`, `describeExerciseItem`), `questionNumbers.ts`, `src/lib/listening/audioKeys.ts` (`listeningSegments`), existing review page data loading.

**Test scenarios / Verification (manual):**
- *Student sheet:* `/print/worksheet/FCE/part1` renders a clean, numbered, input-free Part 1; browser Print preview shows app chrome hidden, key on a separate page.
- *Answer key:* the key lists the correct option/word per item and starts on a new page.
- *Completed export:* `/print/attempt/[id]` shows the learner's answers + the key; Save-as-PDF produces a readable PDF.
- *Listening degrade:* a listening exercise prints the transcript + a labelled audio link (no broken audio element).
- *Assembled test:* `/print/test/[sessionId]` prints all of a mock's parts in order + a combined key.
- *RLS:* `/print/attempt/[id]` for another user's attempt is not-found.

---

## Scope Boundaries

**In scope:** the four core primitives above (sessions+both mock shapes, pacing, print-to-PDF, custom test builder) for the existing five Cambridge exams.

### Deferred to Follow-Up Work
- **Paste-your-own-text → exercises** (Roadmap 5.6) and **custom word-list → in-context drill** (Roadmap 5.7) — explicitly deferred per the user's "core infra first" choice. Note: a `generateContextualDrillAction` already exists in `practice.ts` and is most of 5.7's engine, so the follow-up is mainly UI.
- **`@react-pdf/renderer` upgrade** — only if print-to-PDF proves insufficient for a one-click download; current choice is browser Save-as-PDF.
- **SM-2 / adaptive timing**, per-part hard limits inside the mock, and a downloadable audio bundle/QR for printed listening.
- **Teacher printable/assigned tests** (Phase 7) reuse this print + builder + sessions infra — not built here.

### Not in this product's scope here
- Exam/language expansion (Phase 6), teacher/classroom multi-tenancy (Phase 7), billing/payments.

---

## Risks & Dependencies

- **Mock generation latency / timeout.** A full paper is several `chatJson` calls + key-checks. *Mitigation:* parallel generation (concurrency 4), `maxDuration = 200` on mock routes, generate per-paper (not the whole exam) at start. (KTD8)
- **Listening/speaking inside a timed mock.** Audio synth (Azure) and live speaking add latency and external-dependency risk. *Mitigation:* listening warms audio as it does today and degrades to transcript on failure (existing behavior); the speaking leg reuses the proven Phase-4 live flow and is recorded out-of-band, never blocking paper submission.
- **`persistAttempt` extraction regressing normal practice.** *Mitigation:* extract first, verify a normal single-part submit is byte-identical (Execution note on U3), keep the public `submitAttemptAction` signature unchanged.
- **ElevenLabs/Azure quota under a full mock** (4 listening parts synth at once). *Mitigation:* content-hash cache means repeat sittings are free; cold full-mock listening is the same cost as practising those 4 parts once.
- **Print fidelity across browsers.** Save-as-PDF layout varies by browser. *Mitigation:* conservative `@media print` CSS, tested in Chrome (the demo target); acceptable per the print-to-PDF decision.
- **Migration must be applied to the shared live DB** before mock/builder work on preview (same as Phase 0b/1/2). Additive, so production is safe.

---

## Open / Deferred Questions (implementation-time)

- **Exact official durations for KET/PET/CAE/CPE papers** — fill the `timing.ts` table from Cambridge published specs during U2 (FCE values are known: R+UoE 75 min, Listening ~40 min, Writing 80 min).
- **Whether to show the learner's answers on `/print/attempt/[id]`** by default or only the key — decide during U8 (likely a toggle).
- **Writing inside the full mock grades async** — confirm during U5/U6 whether the results page polls/refreshes for the writing band or links out to the writing review while the grade settles.
- **Whether to lift `PART_OPTIONS` into a shared module** (U4) or duplicate the small array — decide when wiring the builder.
