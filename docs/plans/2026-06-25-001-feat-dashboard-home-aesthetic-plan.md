---
title: "feat: Dashboard home aesthetic redesign (warm-paper launchpad)"
status: completed
date: 2026-06-25
type: feat
origin: none (solo plan; mockup + prior /ce-ideate consensus on this session)
depth: standard
---

# feat: Dashboard home aesthetic redesign (warm-paper launchpad)

## Summary

Rebuild the logged-in home (`src/app/(app)/dashboard/page.tsx`) to match the approved mockup: a calm, warm-paper, **one-screen launchpad**. The composition is greeting + readiness ring (with an exam countdown), a quiet "this week" consistency strip, a paired **Do this next** / **One loose end** card row, and three restyled nav tiles. Every element is wired to **real data with honest fallbacks** (no placeholder numbers like the mockup's samples). It stays a launchpad (all analytics remain on `/dashboard/diagnostics`), uses no streak/XP gamification, and adds no new dependencies. `/design-taste-frontend` is honored as the taste authority in **redesign-preserve** mode (see Key Technical Decisions).

The "Full build" scope was chosen: the honest exam-pacing verdict and the mistake quality filter are included. The "One loose end" card reuses the existing review-queue drain mechanism, so **no database migration is required**.

---

## Design Read (per /design-taste-frontend §0.B)

> Reading this as: a **redesign-preserve of a logged-in exam-prep dashboard home (launchpad)** for an anxious returning student, with a **calm warm-paper editorial** language, leaning toward the app's existing design system (Fraunces display + moss/clay/navy + organic `Card` shapes + CSS/IntersectionObserver motion), applying `/design-taste-frontend`'s anti-slop discipline **within the established brand**.

Dials (per §1, "minimalist / calm" row, dashboard context): **DESIGN_VARIANCE 5 · MOTION_INTENSITY 4 · VISUAL_DENSITY 3**. Calm, low-motion, airy — not an Awwwards landing.

---

## Problem Frame

The current dashboard already has the right bones (greeting, readiness ring, a single "Do this next" card, three nav tiles) but it under-surfaces the data the app already computes and lacks the warmth and the daily-pull elements shown in the mockup. The redesign answers the three questions a returning student asks on open, on three timescales, each with one calm signal:

- "What did I just miss?" → the **One loose end** card (last session)
- "Am I showing up?" → the **This week** consistency strip (this week)
- "Is there time?" → the **exam countdown** under the ring (months)

This is an aesthetic + light-data-wiring redesign of one page and a small set of new components. It must not become an analytics screen and must not invent data.

---

## Requirements

- **R1.** Match the mockup's composition and warm-paper aesthetic on `/dashboard`, honoring the Design Read and dials above.
- **R2.** Exam countdown under the readiness ring from `profiles.exam_date`, with an **honest** directional pacing verdict only when the data supports it; otherwise days-only; otherwise a "Set your exam date" link.
- **R3.** A calm **This week** 7-day consistency strip derived from real attempt dates (no streak counter, no flame, recoverable weekly framing).
- **R4.** Upgrade the **Do this next** card: surface the weakest-area accuracy as a chip, a due-review pill when review is not the top action, vary the card shape by action kind, and add a static session-length sublabel.
- **R5.** A **One loose end** card surfacing one real, quality-filtered recent mistake with a one-tap drill, reusing the existing review-queue drain (so it disappears once drilled).
- **R6.** Restyle the three nav tiles to match the mockup (organic cards, real Phosphor icons), keeping the current destinations (Practice / Diagnostics / Mistakes).
- **R7.** No fabricated numbers; complete interactive states (loading skeleton, composed empty states via a fallback ladder, `:active` feedback); reduced-motion safe; responsive; zero new dependencies.
- **R8.** All new visible strings localized across `en/ro/es/fr` with key parity.

---

## Key Technical Decisions

### KTD1 — Honor /design-taste-frontend as redesign-PRESERVE, not a fresh build

`/design-taste-frontend` explicitly scopes itself to "landing pages, portfolios, redesigns — **not dashboards**," and bans this app's exact aesthetic as lazy defaults: **Fraunces is named-banned** (§4.1), the **warm cream + clay palette is named-banned** (§4.2 premium-consumer ban), **Motion library is the default animation lib** (§3.A), and **hand-rolled SVG icons are banned** (§3.C). These conflicts are resolved by treating this as a **redesign-preserve** of a product with a strong **established brand identity** (the skill's own §0.A.5 / §1.B: existing brand assets are starting material, "match existing"):

- **Keep** Fraunces, the cream/moss/clay/navy palette, the organic `Card` radii, and CSS + IntersectionObserver motion (the project's no-new-deps ethos overrides the skill's Motion default — R7).
- **Apply** the skill's transferable anti-slop discipline: honest numbers only (§4.9 fake-precise-number ban), full interactive states (§4.5), real icons via the **already-installed `@phosphor-icons/react`** (replace the dashboard's hand-rolled tile SVGs), one-accent/shape lock discipline within the brand's 3-color system, motion-must-be-motivated + reduced-motion, and the mandatory copy self-audit (§4.9) on every new string.

This reconciliation is the load-bearing taste decision; record it in a code comment on the page so future work does not "fix" the brand to the skill's defaults.

### KTD2 — No migration: the "One loose end" card reuses the review-queue drain

The prior ideation suggested a `surfaced_at` suppression column. Reading the code shows it is unnecessary: `isDueForReview` in `src/lib/study/reviewQueue.ts` already excludes mistakes `reviewedToday` (drilling sets `similarPractice.lastPracticedAt`, which drops the item from today's queue). So the card selects a quality-filtered item from the **same** `isDueForReview` set; drilling it (via the existing similar-practice flow) drains it for the rest of the day with **no new column and no custom suppression**. This is strictly simpler than the accepted "tiny migration" and is the chosen approach.

### KTD3 — Honest pacing verdict, gated; days-only is the always-correct fallback

The countdown shows `N days to <exam>` whenever `exam_date` is set and future. A directional verdict ("gaining" / "holding") is shown **only** when all hold: `days_remaining ≥ 14`, `attempts_last_14_days ≥ 3`, and a comparable prior window exists (so a real accuracy delta is computable). Otherwise show **days-only**. No `exam_date` → a "Set your exam date" link to Settings, never a broken skeleton. The verdict basis is a **recent-vs-prior accuracy delta** computed from existing history rows (cheaper and honest), not a stored readiness snapshot. If the windowed delta proves more than a small helper at execution time, days-only ships and the verdict is deferred (see Open Questions) — honesty and "ships clean" win over the verdict.

### KTD4 — Data stays in the existing study-action layer; components are presentational

New data (exam countdown + pacing, 7-day activity, the loose-end mistake) is added to the `"use server"` action layer (`src/actions/study.ts`), reusing `readExamDate`, `countAttemptsToday`, `getMistakeLog` + `isDueForReview`, and `describeExerciseItem`. New components are server components by default; only motion leaves (the ring already, and any `:active`/dismiss interaction) carry `"use client"`. No client component reads the DB. This preserves the launchpad↔diagnostics split: the home reads only what it needs to render one signal each, never the analytics tables.

### KTD5 — No test runner: verification is build + typecheck + i18n parity + headless probe + manual preview

This repo has **no test runner** (per project conventions). Feature units are verified by `npx tsc --noEmit`, `npm run build`, `npm run i18n:check`, a headless CDP screenshot/measurement probe (the pattern used in `active/*.mjs` this session), and a manual preview review against the mockup + the skill's Pre-Flight checklist. Test scenarios below are written as these checks, not `.test.ts` files.

---

## High-Level Technical Design

Composition (top to bottom) and the data source feeding each block:

```
src/app/(app)/dashboard/page.tsx  (server component, composes the below)
│
├─ HERO  (Section, greeting left + ReadinessRing right)
│    greeting ............... static i18n (dashboard.home.*)
│    "N papers today" ....... getStudyFocus → attemptsToday   (hidden at 0)
│    ReadinessRing .......... getStudyFocus → readiness/band/cefrLevel (existing)
│    ExamCountdown caption .. getStudyFocus → examDate/daysUntil/pacing   [U1]
│
├─ ConsistencyStrip  (this week, 7 cells)   getStudyFocus → weekActivity[7]  [U2]
│
├─ ACTION ROW  (2-col on desktop, stacked on mobile)
│    DoThisNextCard ......... getStudyFocus → top + weakest + dueReviewCount [U3]
│    LooseEndCard ........... getStudyFocus → looseEnd (quality-gated)        [U4]
│
└─ TILE ROW  (3 organic Cards, Phosphor icons)  static + existing hrefs      [U5]
```

Data flow: `getStudyFocus()` (or a thin `getDashboardHome()` wrapper around it) returns one composed object so the page does a single server fetch. Honest fallback ladder for the action row: qualifying loose-end mistake → else a "weakest area: [part] at [X]%" chip → else the existing "first paper" CTA.

```mermaid
flowchart LR
  H[history rows] --> D[getDiagnostics]
  H --> M[getMistakeLog]
  P[profiles.exam_date] --> RX[readExamDate]
  H --> AT[attemptsToday / weekActivity]
  D --> F[getStudyFocus / getDashboardHome]
  M --> F
  RX --> F
  AT --> F
  M --> LE[isDueForReview + quality gate + most-recent] --> F
  F --> PAGE[dashboard/page.tsx]
```

---

## Implementation Units

### U1. Exam countdown + honest pacing under the ring

**Goal:** Render `N days to <exam>` (and a gated directional verdict) beneath the `ReadinessRing`, replacing the bare "Exam readiness" label.

**Requirements:** R2, R7.

**Dependencies:** none.

**Files:**
- `src/actions/study.ts` — extend `StudyFocusResult` with `examDate`, `daysUntilExam`, and `pacing` (`{ verdict: "gaining" | "holding" | null }`); reuse `readExamDate`; compute `daysUntilExam` (reuse `buildStudyPlan().daysUntil` or `planner` math); compute the accuracy-delta pacing signal behind the KTD3 gate.
- `src/lib/study/pacing.ts` (new) — pure helper: given current date, exam date, and recent-vs-prior accuracy windows, return the gated verdict or `null`. Keep it pure + unit-checkable by node probe.
- `src/components/dashboard/ExamCountdown.tsx` (new, server) — the caption + verdict pill (muted moss / muted clay, never red) + the "Set your exam date" link fallback.
- `src/app/(app)/dashboard/page.tsx` — render `<ExamCountdown>` under the ring.

**Approach:** Days-only is the default; the verdict only renders when the gate passes (KTD3). The pacing helper takes already-fetched history/diagnostics windows (no new query if the rows are already in hand from `getDiagnostics`). The pill copy is honest and calm. Pre-Flight: button/pill contrast AA, no fake numbers.

**Patterns to follow:** the existing `readExamDate` + `buildStudyPlan` in `src/actions/study.ts`; the muted-pill styling on the existing "Do this next" card; the eyebrow/caption type scale already on the page.

**Test scenarios (per KTD5):**
- exam_date in 18 days + ≥3 attempts in last 14d + prior window present → renders "18 days to FCE" + a verdict pill; verify via headless probe that the pill text matches the gate result.
- exam_date in 5 days (< 14) → renders days-only, no verdict (gate fails on days_remaining).
- exam_date set but < 3 attempts in last 14d → days-only.
- no exam_date → renders the "Set your exam date" link, not a skeleton.
- `npx tsc --noEmit` clean; `pacing.ts` returns `null` on thin data (node probe asserting the three gate conditions).

**Verification:** Headless screenshot shows the caption under the ring matching the mockup; days-only and verdict states both reachable by toggling a test profile's exam_date; no red pill.

### U2. "This week" consistency strip

**Goal:** A slim full-width 7-day strip (Mon–Sun) showing which days had ≥1 attempt, with a calm "N days this week" label — no streak, no flame.

**Requirements:** R3, R7.

**Dependencies:** none.

**Files:**
- `src/actions/study.ts` — add `weekActivity: boolean[7]` to the focus result, derived from history `created_at` grouped by UTC day over the current week (reuse the `countAttemptsToday` query shape; the reviewQueue comment confirms UTC-day bucketing is the convention).
- `src/components/dashboard/ConsistencyStrip.tsx` (new, server) — 7 rounded cells, filled moss for active days, cream outline otherwise, a 2px moss ring on today's cell; the eyebrow `THIS WEEK` + a right-aligned "N days this week".
- `src/app/(app)/dashboard/page.tsx` — render under the hero.

**Approach:** Pure attendance (always honest). 7-day "this week" framing only — the 28-day grid is explicitly out (reads as a guilt-grid; belongs on Diagnostics). Day-1 state (one filled + six outlines) reads as a week-in-progress. Cells are CSS only; reduced-motion needs nothing here.

**Patterns to follow:** the `eyebrow` label style; the warm cell colors from the design tokens; `Section` spacing rhythm.

**Test scenarios (per KTD5):**
- 4 active days this week → 4 filled + 3 outline cells, label "4 days this week", today's cell ringed.
- 0 attempts this week → 7 outline cells, label "0 days this week" (honest, not hidden), no guilt styling.
- new user, 1 attempt today → 1 filled + 6 outline, reads as in-progress.
- `npx tsc --noEmit` clean; headless probe asserts exactly 7 cells and the filled count matches the data.

**Verification:** Strip matches the mockup row; filled-cell count equals real active-day count for a seeded test account.

### U3. "Do this next" card upgrade

**Goal:** Make the primary card more legible and alive: weakest-accuracy chip, due-review pill, shape-by-kind, and a static session-length sublabel.

**Requirements:** R4, R7.

**Dependencies:** none (uses data already in `getStudyFocus`).

**Files:**
- `src/lib/study/sessionLength.ts` (new) — static `Record<PartId, { descriptionKey: string; minutes: number }>` for the "what this session is" sublabel (copy via i18n keys, minutes static).
- `src/components/dashboard/DoThisNextCard.tsx` (new, extracted from `page.tsx`) — renders the card with: navy accuracy chip when `top.kind === "weak-area"`, a muted-amber `N due ▸` pill linking `/dashboard/review` when `dueReviewCount > 0` and review is not the top action, a `shapeIndex` chosen by `top.kind`, and the session-length sublabel.
- `src/app/(app)/dashboard/page.tsx` — use the extracted card.

**Approach:** All inputs already exist on `StudyFocusResult` (`top`, `weakest.accuracyPct`, `dueReviewCount`). The accuracy currently flows into unemphasized blurb text — lift it to a bold chip. Shape-by-kind reuses `Card shapeIndex` + the existing blob tint. No new data fetch. Copy audit: no fake numbers; the minutes are honest static estimates labeled as "~N min".

**Patterns to follow:** the existing "Do this next" `Card` in `page.tsx` (shapeIndex, BlobField, Button); `rankStudyActions` action kinds in `src/lib/study/nextUp.ts`.

**Test scenarios (per KTD5):**
- top action is weak-area at 64% → navy "64%" chip visible; sublabel shows the part's "~N min" description.
- due-review count 4 and top action is weak-area → "4 due ▸" pill present, links `/dashboard/review`.
- due-review count 0 → no pill.
- action kind changes → card `shapeIndex` differs (probe reads the rendered class).
- `npx tsc --noEmit` clean.

**Verification:** Card matches the mockup (title, accuracy chip, button); pill appears only when due>0 and review isn't primary.

### U4. "One loose end" miss card

**Goal:** Surface one real, quality-filtered recent mistake (stem + correct answer +, if available, one sentence of the stored explanation) with a one-tap "Fix it" drill that drains it for the day.

**Requirements:** R5, R7.

**Dependencies:** none (reuses review-queue machinery — KTD2).

**Files:**
- `src/actions/study.ts` — add `looseEnd` to the focus result: from `getMistakeLog()`, filter `isDueForReview`, apply the quality gate (`timesMissed ≥ 2`; the "≥2 distinct attempts" axis applied if cheaply derivable from the same set, else `timesMissed ≥ 2` alone), sort by `lastMissedAt` desc, take the first; resolve its renderable stem/correct answer via `describeExerciseItem`; attach the stored explanation from `history.explanations[itemKey]` if present.
- `src/components/dashboard/LooseEndCard.tsx` (new, server) — the card: eyebrow `ONE LOOSE END` (clay), stem, correct answer, optional one-line explanation, and a `Fix it ▸` button → `/dashboard/review`.
- `src/app/(app)/dashboard/page.tsx` — render in the action row beside `DoThisNextCard`; when `looseEnd` is null, fall through the fallback ladder (weakest-area chip → first-paper CTA).

**Approach:** No migration (KTD2): the card never needs to "remember" a dismissal because drilling sets `similarPractice.lastPracticedAt`, which makes `isDueForReview` false → the card advances or hides on next load. "Fix it" reuses `/dashboard/review` (the draining queue); a single-item deep-link is a deferred refinement. Explanation line is shown only if a real stored explanation exists (no fabrication). Copy: "loose end" / "Fix it", never "you failed".

**Patterns to follow:** `selectReviewQueue` / `isDueForReview` / `MistakeRow` in `src/lib/study/reviewQueue.ts` + `src/actions/history.ts`; `describeExerciseItem` in `src/lib/exercises/itemDetails.ts`; the `SimilarMistakePracticeSession` review flow.

**Test scenarios (per KTD5):**
- one due mistake with `timesMissed ≥ 2` and a stored explanation → card shows stem + correct answer + the explanation line + "Fix it" → `/dashboard/review`.
- a due mistake with `timesMissed = 1` only → does NOT qualify; card falls to the next qualifying item or the fallback ladder.
- after drilling (simulate `lastPracticedAt = today`) → `isDueForReview` false → `looseEnd` is null → fallback ladder renders (weakest chip or first-paper CTA), no blank card.
- no qualifying mistakes, weakest exists → "weakest area" chip renders; brand-new user → "first paper" CTA.
- mistake with no stored explanation → stem + correct answer only, no fabricated explanation line.
- `npx tsc --noEmit` clean.

**Verification:** Card matches the mockup's "One loose end"; drilling removes it for the day; the action row never renders empty.

### U5. Nav tiles restyle + page composition + interactive states (the aesthetic pass)

**Goal:** Restyle the three tiles and assemble the whole page to match the mockup and the Design Read, with full interactive states and reduced-motion safety.

**Requirements:** R1, R6, R7.

**Dependencies:** U1, U2, U3, U4 (composes them).

**Files:**
- `src/app/(app)/dashboard/page.tsx` — final composition: hero (greeting + "N papers today" + ring + countdown), consistency strip, the 2-col action row (stacks < md), the tile row; staggered `.reveal` order; the KTD1 brand-preserve comment; a loading skeleton matching this layout; the fallback ladder.
- `src/components/dashboard/` tile component — keep the three destinations (`/practice`, `/dashboard/diagnostics`, `/dashboard/mistakes`); replace the hand-rolled `TILE_ICON` SVGs with `@phosphor-icons/react` glyphs (`/dist/ssr`, standardized weight) per §3.C; keep hover-lift + `:active` `scale-[0.98]` tactile feedback.
- `src/app/globals.css` — only if a new keyframe/utility is genuinely needed (prefer reusing existing `.reveal`, ring, blob tokens); keep GPU budget tight (no new `will-change` sprawl, no backdrop-blur on moving elements).

**Approach:** Apply the Design Read + dials: VARIANCE 5 (calm, the existing hero is greeting-left / ring-right, not centered — good), MOTION 4 (entrance reveals + ring draw only; no marquees, no parallax), DENSITY 3 (airy). Pre-Flight checklist before "done" (§ Pre-Flight): one accent system locked (moss primary, clay/navy support), one radius scale (organic Card), button contrast AA, CTA labels one line, no duplicate-intent CTAs, copy self-audit on all strings, reduced-motion kills all decorative motion, mobile collapse declared per row. Honor the hero top-padding cap (the page already uses the tightened top padding).

**Patterns to follow:** the existing `Section`/`Card`/`BlobField`/`Button` usage in `page.tsx`; the landing's Phosphor `/dist/ssr` import pattern; the `@media (prefers-reduced-motion: reduce)` block in `globals.css`.

**Test scenarios (per KTD5):**
- desktop (≥ lg): hero is 2-col, action row is 2-col, tiles are 3-up — headless probe at 1440px asserts the layout and that no element overlaps.
- mobile (390px): everything stacks single-column, action cards stack with Do-this-next first, tap targets ≥ 44px — device-emulation probe + screenshot.
- reduced-motion emulation on → ring jumps to final state, reveals appear without transition, no decorative motion; content fully intact.
- loading state renders a skeleton matching the final shape (no generic spinner).
- Pre-Flight: probe asserts a single accent family, no `will-change` sprawl beyond budget, Phosphor icons rendered (viewBox `0 0 256 256`), CTA labels single-line.
- `npx tsc --noEmit` + `npm run build` clean.

**Verification:** Side-by-side with the mockup at desktop + mobile; the skill's Pre-Flight checklist passes; build green.

### U6. Localization of all new strings

**Goal:** Add every new visible string to the `dashboard` (and any new) namespace across `en/ro/es/fr` with key parity.

**Requirements:** R8.

**Dependencies:** U1, U2, U3, U4, U5 (their copy must exist first).

**Files:**
- `messages/<locale>/dashboard.json` (or the relevant namespace files) for `en/ro/es/fr` — countdown labels + verdict pills + "Set your exam date", consistency "THIS WEEK" + "N days this week", the accuracy-chip/due-pill/session-length copy, the "One loose end" eyebrow + "Fix it", "N papers today".
- `src/i18n/config.ts` — only if a new namespace is introduced (prefer extending `dashboard`).

**Approach:** Native-quality RO (reviewable), ES/FR authored carefully; ICU plural where counts appear ("N days", "N papers", "N due"). Exercise/AI content stays untranslated (R6 of the i18n charter) — these are chrome strings only.

**Patterns to follow:** existing `dashboard` namespace keys + the ICU plural usage already in the catalogs; `scripts/check-i18n-parity.mjs`.

**Test scenarios (per KTD5):**
- `npm run i18n:check` passes (no missing keys in any locale vs en).
- each locale renders the home without missing-key fallbacks (spot-check RO + one of ES/FR via the locale cookie).
- plural forms correct for 1 vs N (e.g. "1 day this week" / "4 days this week").

**Verification:** `npm run i18n:check` green; manual locale spot-check.

---

## Scope Boundaries

### Deferred to Follow-Up Work
- **Today's-paper inline ritual** (server-seed a question answered inline on the home). High value, higher fragility — ship after this redesign proves out, as a non-blocking island with a skeleton fallback.
- **Single-item deep-link for "Fix it"** (drill exactly the loose-end item rather than routing to the draining queue).
- **SM-2 / interval spaced repetition** for the review queue (already a documented fast-follow).
- **The pacing verdict's windowed accuracy delta** if it proves more than a small pure helper at execution time — days-only ships instead (KTD3).

### Non-Goals (out of this product surface's identity)
- Turning the home into an analytics screen — all tables/score-reports/trends stay on `/dashboard/diagnostics`.
- Streaks, XP, badges, leaderboards, or any guilt-driven gamification.
- New runtime dependencies (no Motion/GSAP/chart libs); CSS + IntersectionObserver + localStorage + existing server actions only.
- Re-theming the brand to `/design-taste-frontend`'s default palette/type — the established warm-paper brand is preserved (KTD1).

---

## Risks & Dependencies

- **Pacing-verdict honesty (KTD3).** A wrong "on track" erodes trust in the whole dashboard. Mitigation: the three-condition gate + days-only fallback; the verdict is the first thing cut if the windowed delta isn't cheap.
- **Loose-end selection drift.** The card prefers most-recent while the review queue drains oldest-first, so "Fix it" → `/dashboard/review` may start the session on a different (older) item. Acceptable for v1 (it still drills the backlog and the loose-end item drains); the single-item deep-link is the deferred fix.
- **`/design-taste-frontend` conflict (KTD1).** The skill bans the brand's core aesthetic; the redesign-preserve posture is the resolution and must be documented in-code so it is not "corrected" later.
- **No test runner (KTD5).** Verification leans on build/typecheck/i18n-parity/headless-probe/manual review; budget time for the probe + manual Pre-Flight pass.

---

## Open Questions (resolve at execution)

- **Pacing-verdict data source:** confirm at execution whether a recent-vs-prior accuracy window is cheaply derivable from the `getDiagnostics` rows already fetched. If not, ship days-only (decided fallback, not a blocker).
- **"≥2 distinct attempts" quality axis (U4):** include only if it falls out cheaply from the mistake set; otherwise `timesMissed ≥ 2` is the gate.
- **Namespace:** extend `dashboard` (preferred) vs a new `home` namespace — decide when authoring U6 copy.
