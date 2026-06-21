---
title: "feat: Phase 2 — Know where you stand (diagnostics, read-only)"
type: feat
status: completed
date: 2026-06-21
origin: docs/roadmap.md (Phase 2)
---

# feat: Phase 2 — Know where you stand (diagnostics, read-only)

## Summary

Turn the data already sitting in `history` into an "am I ready?" layer. Four read-only
diagnostics computed from past attempts (skill/sub-skill breakdown, a transparent
mark-scheme-weighted readiness estimate, an official Cambridge statement-of-results-style
score report, and a progress-over-time chart), plus one light placement test that sets a
cold-start CEFR level. The score report is built as **the reusable score-renderer** that the
Phase 5 timed mock and Phase 7 teacher gradebook will reuse, so its props are source-agnostic
from day one.

This is the cheapest high-value phase: items 1-4 read existing data, and item 3 is a primitive
later phases depend on. Build it once, well.

---

## Problem Frame

The app already grades every attempt and stores `score`, `max_score`, `part`, `created_at`, and
a per-item right/wrong map (`per_item`) per row in `public.history`. The existing dashboard
([src/app/(app)/dashboard/page.tsx](src/app/(app)/dashboard/page.tsx)) surfaces accuracy **per
part** and a weakest/strongest part, but it never answers the learner's real question: *which
exam skill am I weak in, and am I ready to sit the exam?*

Phase 2 closes that gap without requiring any new practice. The only genuinely new flow is the
placement test (the cold-start fix for users with no history), scoped to a **light** fixed test
per the planning decision below.

---

## Scope Boundaries

### In scope
- A 5-skill diagnostic taxonomy (Reading, Use of English, Writing, Listening, Speaking) and a
  part → skill mapper covering **all** parts (the existing `skillForPart` only covers three).
- Per-skill and per-sub-skill (per-part) accuracy over `history`.
- A transparent, mark-scheme-weighted readiness % (per-skill + overall), no AI.
- A reusable Cambridge statement-of-results-style score report component (CEFR band per skill).
- A progress-over-time accuracy chart (hand-rolled SVG, no new dependency).
- A diagnostics page wiring all four read-only pieces + a nav entry.
- A **light** placement test: a fixed, audio-free, text-only cross-skill item bank rendered on a
  single page, exact-match scored, mapped to a CEFR band, saved to `profiles.cefr_level`.

### Deferred to Follow-Up Work
- **Adaptive placement** — needs the refresh-safe `sessions` table (a Phase 5 primitive). Light
  placement is deliberately single-page/single-submit so it needs no session storage.
- **Phase 3 consumption of the placement seed** (drilling queue seeding) — Phase 3.
- **Phase 5 mock-exam reuse** of the score-renderer and **Phase 7 gradebook reuse** — those
  phases; this plan only guarantees the renderer's props are source-agnostic.
- **Per-skill progress series / multi-line chart** — v1 ships overall accuracy-by-week; per-skill
  trend is a later enhancement.
- **Listening/Writing/Speaking items inside placement** — light placement uses only text-only,
  exact-match parts (Use of English + Reading) so it stays instant, AI-free, and audio-free.

### Out of scope (non-goals)
- Any predicted official Cambridge Scale score. Readiness is an internal, clearly-labeled
  estimate (see Key Technical Decisions).
- SM-2 / spaced-repetition scheduling (Phase 3).

---

## Key Technical Decisions

1. **Readiness is a transparent "% of marks, mark-scheme weighted" estimate, not a score
   prediction.** Per the roadmap risk-killer, the UI shows the weights and the formula
   (e.g., "Listening 20% × 82% + Reading 20% × 74% + …"). Weights live in a static per-exam table
   and default to **equal per-skill weighting**, which matches Cambridge's own practice of
   averaging the individual skill scale scores into the overall. Tunable in one place.

2. **Five skills, not the official four papers.** Cambridge B2 First reports five scales
   (Grammar & Vocabulary = Use of English, Reading, Writing, Listening, Speaking); we mirror that.
   The existing `skillForPart` in [src/lib/exercises/mistakeGrouping.ts](src/lib/exercises/mistakeGrouping.ts)
   returns only `use-of-english | reading | listening` (it is intentionally narrow — mistakes never
   include writing/speaking). Phase 2 needs a **separate, broader** mapper that includes writing and
   speaking; do not widen `MistakeSkillId` (that would change mistake-grouping semantics).

3. **Per-skill accuracy = Σscore / Σmax_score over that skill's rows, as a %.** All five skills
   store `score`/`max_score` in `history` (verified: reading/UoE/listening via `scoreExercise`;
   writing via `WRITING_MAX_BAND`; speaking via its grade total). Writing/speaking band-% is a
   different construct from objective accuracy, so the UI labels each skill's number as
   "skill accuracy (normalised to that skill's max)", not a unified mark.

4. **CEFR band per skill comes from a static threshold table keyed by exam**, expressed relative
   to the exam's target level (e.g., FCE target = B2 → "Approaching B2" / "B2" / "Above B2").
   Documented and tunable; explicitly an estimate.

5. **Light placement uses a curated fixed item bank, not live generation.** Reuses the
   `reading_part5`-style fallback authoring pattern in
   [src/lib/exercises/fallbacks.ts](src/lib/exercises/fallbacks.ts). Text-only (Use of English +
   Reading) so it is instant, AI-free, audio-free, and exact-match scorable by the existing
   `scoreExercise`. Single page, single submit → fully stateless, no `sessions` table needed.

6. **The score report is a pure presentational component with source-agnostic props.** It takes a
   normalised `SkillResult[]` + overall, never a query, so Phase 5/7 can feed it from a mock
   sitting or a teacher's view of a student.

7. **No migration required.** `profiles.cefr_level` already exists (Phase 0b migration `0017`).
   Diagnostics are read-only; placement upserts the existing column.

8. **Charts and the score report render as server components.** No interactivity in v1, so no
   `"use client"`; the chart is server-rendered inline SVG (matches the app's hand-rolled visual
   style — no chart library is installed).

---

## High-Level Technical Design

Data flows from the single `history` table through one read-only aggregation action into four
presentational surfaces; the score report is the node reused by later phases.

```mermaid
flowchart TD
  H[(public.history<br/>score, max_score, part, created_at, per_item)] --> D[getDiagnostics action]
  P[profiles.cefr_level / target_exam] --> D
  D --> SB[Skill + sub-skill breakdown]
  D --> RE[Readiness % - mark-scheme weighted]
  D --> SR[ScoreReport renderer<br/>CEFR band per skill]
  D --> PC[Progress-over-time SVG chart]
  SB & RE & SR & PC --> PAGE[/dashboard/diagnostics page/]

  PLB[Curated placement item bank] --> PR[Placement runner - single page]
  PR --> SC[scoreExercise - existing] --> CEFR[raw % -> CEFR band] --> WR[(profiles.cefr_level)]
  SR -. reused by .-> MOCK[Phase 5 timed mock]
  SR -. reused by .-> GB[Phase 7 teacher gradebook]
```

Pure-math nodes (skill mapping, readiness, band thresholds) are isolated in
`src/lib/diagnostics/*` so the transparent calculation is testable in isolation and the action is
a thin orchestrator.

---

## Output Structure

```
src/lib/diagnostics/
  skills.ts          # 5-skill taxonomy + diagnosticSkillForPart
  readiness.ts       # mark-scheme weights, CEFR thresholds, pure compute fns
src/lib/placement/
  bank.ts            # curated fixed placement items + blueprint
  scoring.ts         # raw % -> CEFR band mapping for placement
src/actions/
  diagnostics.ts     # getDiagnostics() read-only aggregation
  placement.ts       # submitPlacementAction() -> profiles.cefr_level
src/components/diagnostics/
  ScoreReport.tsx    # THE reusable score-renderer (source-agnostic props)
  SkillBreakdown.tsx # per-skill + per-sub-skill table/cards
  ReadinessPanel.tsx # overall + per-skill readiness with the visible formula
  ProgressChart.tsx  # server-rendered SVG accuracy-by-week
src/components/placement/
  PlacementRunner.tsx
src/app/(app)/dashboard/diagnostics/page.tsx
src/app/(app)/placement/page.tsx
```

The per-unit Files lists remain authoritative; this tree is the expected shape.

---

## Testing note

The repo has **no test runner configured** (see project CLAUDE.md). Verification for every unit is
`npx tsc --noEmit` + `npm run build` + manual checks on the Vercel preview. For the pure-function
units (U1, U2, U5-data) the "test scenarios" below are the concrete input → expected-output cases
an implementer should confirm (a throwaway `node`/`tsx` scratch script is the cheapest way), not
automated test files.

---

## Implementation Units

### U1. Diagnostic skill taxonomy + part→skill mapper

**Goal:** A 5-skill taxonomy covering every part, including writing and speaking.

**Dependencies:** none.

**Files:**
- `src/lib/diagnostics/skills.ts` (create)

**Approach:** Define `DiagnosticSkillId = "reading" | "use-of-english" | "writing" | "listening" | "speaking"`,
`diagnosticSkillForPart(part: string): DiagnosticSkillId`, `diagnosticSkillLabels`, and an ordered
skill list (Reading, Use of English, Writing, Listening, Speaking). Reuse the existing
`skillForPart` logic for the three shared skills; add `part.startsWith("writing_") → writing` and
`part.startsWith("speaking_") → speaking`. Do **not** modify `MistakeSkillId`.

**Patterns to follow:** [src/lib/exercises/mistakeGrouping.ts](src/lib/exercises/mistakeGrouping.ts)
(`skillForPart`, `skillLabels`).

**Test scenarios (verify):**
- `use_of_english_part4 → "use-of-english"`, `reading_part5 → "reading"`, `reading_part7 → "reading"`.
- `listening_part2 → "listening"`, `writing_part1 → "writing"`, `speaking_part3 → "speaking"`.
- Every value of `partSchema` maps to exactly one skill (no unmapped part).

**Verification:** `tsc` green; mapping table covers all `PartId` values.

---

### U2. Mark-scheme weights + readiness/band compute (pure)

**Goal:** The transparent math: per-skill accuracy → CEFR band, and the weighted overall
readiness %.

**Dependencies:** U1.

**Files:**
- `src/lib/diagnostics/readiness.ts` (create)

**Approach:**
- `SKILL_WEIGHTS: Record<Exam, Record<DiagnosticSkillId, number>>` defaulting to equal weights per
  exam (weights for skills with zero attempts are renormalised so the overall isn't dragged by
  untested skills — document this).
- `CEFR_THRESHOLDS: Record<Exam, …>` mapping an accuracy % to a band label relative to the exam's
  target level.
- Pure fns: `skillAccuracy(score, max) → pct`, `bandForAccuracy(exam, pct) → label`,
  `overallReadiness(perSkillPct, weights) → pct`, and a `readinessFormula()` helper returning the
  human-readable breakdown string the UI renders (transparency requirement).

**Patterns to follow:** `accuracy()` helper in [src/actions/history.ts](src/actions/history.ts).

**Test scenarios (verify):**
- Equal weights, three skills at 80/70/60, two untested → overall renormalises over the three
  tested skills (= 70), not diluted by zeros.
- `bandForAccuracy("FCE", 50)` is below target; `…("FCE", 85)` is at/above B2 (exact cut points per
  the documented table).
- `readinessFormula()` output lists each contributing skill, its weight, and its %.

**Verification:** `tsc` green; the formula string matches the rendered number.

---

### U3. `getDiagnostics()` read-only aggregation action

**Goal:** One server action that returns everything the diagnostics page needs.

**Dependencies:** U1, U2.

**Files:**
- `src/actions/diagnostics.ts` (create)

**Approach:** Mirror `getDashboardSummary` ([src/actions/history.ts](src/actions/history.ts)):
`getClaims()` for the user id (RLS scopes the query), select the light columns
(`id, exam, part, score, max_score, created_at`), `.limit(200)`, then compute:
- per-skill `{ skill, label, attempts, accuracyPct, band }` via U1+U2,
- per-sub-skill (per-part) accuracy nested under each skill,
- overall readiness % + the formula string,
- a weekly progress series `{ weekStart, accuracyPct, attempts }[]` bucketed from `created_at`.
Return a single typed `Diagnostics` object; return an empty/zero shape when no user or no rows
(same guard style as `getDashboardSummary`).

**Patterns to follow:** `getDashboardSummary` (claims, RLS, light-column select, empty-state guard).

**Test scenarios (verify):**
- No rows → empty shape, no throw.
- Rows across 3 skills + 2 weeks → correct per-skill accuracy, correct weekly buckets, overall
  matches U2 formula.
- A writing row (band/20) and a speaking row both contribute to their skill's accuracy.

**Verification:** `tsc` + build green; values cross-checked against a hand calc for a seeded user
on the preview.

---

### U4. ScoreReport (reusable renderer) + SkillBreakdown + ReadinessPanel

**Goal:** The shared score-renderer and the two read-only diagnostic panels.

**Dependencies:** U2 (types), U3 (data on the page).

**Files:**
- `src/components/diagnostics/ScoreReport.tsx` (create)
- `src/components/diagnostics/SkillBreakdown.tsx` (create)
- `src/components/diagnostics/ReadinessPanel.tsx` (create)

**Approach:** All three are server components (no `"use client"`).
- `ScoreReport` props are **source-agnostic**: `{ exam, skills: SkillResult[], overallBand }` where
  `SkillResult = { skill, label, accuracyPct, band }`. Cambridge statement-of-results styling
  (skill rows + CEFR band per skill + overall). No data fetching inside.
- `SkillBreakdown` renders per-skill cards with the per-sub-skill (per-part) accuracy nested,
  reusing `formatPartLabel` ([src/lib/exercises/itemDetails.ts](src/lib/exercises/itemDetails.ts))
  and the `.paper-table` style already used on the dashboard.
- `ReadinessPanel` shows overall + per-skill readiness and a "How this is calculated" disclosure
  rendering `readinessFormula()` (transparency risk-killer).

**Patterns to follow:** `Card`/`Section` usage and `.paper-table` in
[src/app/(app)/dashboard/page.tsx](src/app/(app)/dashboard/page.tsx); `ScoreSummary` tone bands in
[src/components/ScoreSummary.tsx](src/components/ScoreSummary.tsx).

**Test scenarios (verify):**
- `ScoreReport` renders from a literal `SkillResult[]` with no query (proves source-agnostic).
- Untested skill renders as "no data", not 0%.
- Readiness disclosure shows the same number as the headline.

**Verification:** `tsc` + build; visual check on the preview.

---

### U5. Progress-over-time chart (server SVG)

**Goal:** Accuracy-by-week trend with no new dependency.

**Dependencies:** U3 (series shape).

**Files:**
- `src/components/diagnostics/ProgressChart.tsx` (create)

**Approach:** Server component taking `{ weekStart, accuracyPct }[]`; render an inline SVG
line/area chart (axes, week ticks, point markers) sized responsively via `viewBox`. Empty/one-point
states render a friendly placeholder. No interactivity in v1.

**Patterns to follow:** the hand-rolled inline SVGs already in the dashboard and listening player
([src/components/exercises/listeningAudio.tsx](src/components/exercises/listeningAudio.tsx)).

**Test scenarios (verify):**
- 0 points → placeholder; 1 point → single marker, no broken path; N points → monotonic x by week.
- accuracyPct clamps to 0-100 on the y-axis.

**Verification:** `tsc` + build; visual check.

---

### U6. Diagnostics page + nav

**Goal:** One route assembling the four read-only pieces.

**Dependencies:** U3, U4, U5.

**Files:**
- `src/app/(app)/dashboard/diagnostics/page.tsx` (create)
- `src/app/(app)/layout.tsx` (modify — add nav link)

**Approach:** Server page calls `getDiagnostics()` and lays out ReadinessPanel → ScoreReport →
SkillBreakdown → ProgressChart inside `Section`/`Card`. Empty state (no history) points to the
placement test and to `/practice`. Add a "Diagnostics" nav entry next to the existing dashboard
links.

**Patterns to follow:** [src/app/(app)/dashboard/page.tsx](src/app/(app)/dashboard/page.tsx)
structure and nav wiring in [src/app/(app)/layout.tsx](<src/app/(app)/layout.tsx>).

**Test scenarios (verify):**
- New user (no rows) → empty state with placement CTA, no crash.
- User with history → all four panels populated and internally consistent.

**Verification:** build green; preview walk-through.

---

### U7. Light placement test → CEFR level

**Goal:** Cold-start level estimate from a fixed, audio-free test, saved to the profile.

**Dependencies:** U2 (band thresholds), U4 (reuse ScoreReport for the result), profiles schema
(exists).

**Files:**
- `src/lib/placement/bank.ts` (create — curated items + blueprint)
- `src/lib/placement/scoring.ts` (create — raw % → CEFR band)
- `src/actions/placement.ts` (create — `submitPlacementAction`)
- `src/components/placement/PlacementRunner.tsx` (create — `"use client"`, justified: collects
  answers + submit)
- `src/app/(app)/placement/page.tsx` (create)

**Approach:**
- `bank.ts`: ~6-8 curated text-only items spanning Use of English + Reading at A2→C1 difficulty
  (mirror the authored-item shape in [src/lib/exercises/fallbacks.ts](src/lib/exercises/fallbacks.ts)),
  each with a known answer key.
- Page renders all items on one page; `PlacementRunner` collects answers and calls
  `submitPlacementAction`.
- `submitPlacementAction`: Zod-validate answers, score via the existing `scoreExercise`
  ([src/lib/exercises/validators.ts](src/lib/exercises/validators.ts)) per item, sum raw %, map to a
  CEFR band (`scoring.ts`), upsert `profiles.cefr_level` (reuse the profile upsert pattern in
  [src/actions/profile.ts](src/actions/profile.ts)), re-check `getClaims()`/auth. Returns the band +
  per-skill snapshot for a result screen that reuses `ScoreReport`.

**Execution note:** keep the action's write surface minimal — it only sets `cefr_level`; do not
touch other profile fields.

**Patterns to follow:** `submitAttemptAction` auth/Zod pattern
([src/actions/practice.ts](src/actions/practice.ts)); `updateProfileAction`
([src/actions/profile.ts](src/actions/profile.ts)); curated items in
[src/lib/exercises/fallbacks.ts](src/lib/exercises/fallbacks.ts).

**Test scenarios (verify):**
- All-correct → top band for the test's range; all-wrong → lowest band.
- Submitting persists `profiles.cefr_level` (reload Settings shows the new level).
- Invalid/blank answers are scored as wrong, never throw; action rejects malformed payloads (Zod).
- Result screen renders via the shared `ScoreReport`.

**Verification:** `tsc` + build; on the preview, take the placement test as the demo user and
confirm the level lands in Settings and on diagnostics.

---

## System-Wide Impact

- **Auth/RLS:** all reads use `getClaims()` + RLS scoping (no new policy). Placement writes only the
  caller's own `profiles` row.
- **Performance:** `getDiagnostics` is one `history` select (light columns, `limit 200`), same cost
  profile as the existing dashboard summary. No AI calls anywhere in this phase.
- **Reuse downstream:** `ScoreReport`'s source-agnostic props are a contract Phase 5 (mock) and
  Phase 7 (gradebook) depend on — keep it query-free.

---

## Risks & Mitigations

- **Readiness over-claims.** Mitigation: label it an internal estimate, show the weights+formula,
  never call it a predicted Cambridge Scale score (KTD 1).
- **Untested-skill dilution.** A learner who never did Speaking shouldn't read as "0% ready overall."
  Mitigation: renormalise weights over skills with ≥1 attempt (U2).
- **Writing/Speaking band-% vs objective accuracy mismatch.** Mitigation: label each skill's number
  as normalised-to-its-own-max, don't imply cross-skill comparability of the raw construct (KTD 3).
- **Placement coarseness.** A fixed test yields a coarse band. Mitigation: it's a starting estimate
  the learner can override in Settings; adaptive precision is deferred until the Phase 5 `sessions`
  primitive exists.

---

## Sequencing

U1 → U2 → U3 (data layer), then U4 + U5 (presentational, parallelizable), then U6 (page assembly).
U7 (placement) depends on U2 + U4 and can be built after U4 in parallel with U6.
