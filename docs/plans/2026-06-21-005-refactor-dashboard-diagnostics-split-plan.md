---
title: "refactor: Split Dashboard (launchpad) from Diagnostics (analytics)"
type: refactor
status: completed
date: 2026-06-21
origin: user request (chat) + docs/roadmap.md (Phase 2)
---

# refactor: Split Dashboard (launchpad) from Diagnostics (analytics)

## Summary

Today the Dashboard and the new Diagnostics page overlap: both show per-part accuracy and
progress data. This refactor gives each a single clear job. **Diagnostics owns all measurement** —
it keeps readiness, the score report, skill/sub-skill breakdown, and the progress chart, and
absorbs the Dashboard's stat cards, recommended-focus, and completed-papers table. **Dashboard
becomes a pure launchpad** — a greeting, the single best next action, and navigation tiles into
Practice / Diagnostics / Mistakes. No metrics, no tables, no activity feed on the Dashboard.

No data model, auth, or generation changes. This is a presentational reorganisation of two
existing read-only pages, reusing the two existing read actions (`getDashboardSummary`,
`getDiagnostics`).

---

## Problem Frame

The Dashboard ([src/app/(app)/dashboard/page.tsx](<src/app/(app)/dashboard/page.tsx>)) was the
app's analytics surface before Diagnostics existed: it shows 4 stat cards, a "recommended focus"
(weakest/strongest part), a flat part-accuracy table, recent activity, and a completed-papers
table. Diagnostics ([src/app/(app)/dashboard/diagnostics/page.tsx](<src/app/(app)/dashboard/diagnostics/page.tsx>))
now shows the same accuracy data grouped by skill, plus readiness and a progress chart. The two
duplicate each other, which is confusing.

The fix is a clean division of labour: Diagnostics = *know where you stand*; Dashboard = *do
something now*. A first-time user lands on the Dashboard and is pushed straight into an action,
not a wall of numbers.

---

## Key Technical Decisions

1. **Dashboard is a pure launchpad.** It renders a greeting, ONE adaptive next-action card, and
   navigation tiles. It does NOT display metrics, glance stats, recent activity, or tables. It may
   still read `getDashboardSummary` to *choose* the next action (drill mistakes vs build baseline
   vs keep momentum), but it shows no numbers from it. The recommendation is an action, not a stat.

2. **Diagnostics is the sole analytics owner.** Everything data-bearing currently on the Dashboard
   moves here: the 4 stat cards (overall accuracy, recent trend, unresolved mistakes, completed
   papers), the recommended-focus (weakest + strongest), and the completed-papers table. The flat
   per-part table is NOT carried over — the skill breakdown already supersedes it.

3. **Reuse both existing actions; add no new ones.** Diagnostics calls `getDiagnostics()` (already)
   plus `getDashboardSummary()` (for the absorbed stat cards / focus / papers table). Dashboard
   calls only `getDashboardSummary()` for the next-action decision. No new server action, no query
   shape change.

4. **Move the absorbed sections into small presentational components** under
   `src/components/diagnostics/`, carrying their helper functions (`attemptHref`, `partLabel`,
   `activityLabel`, `trendLabel`) with them, rather than leaving them inline on a now-deleted
   Dashboard. This keeps the Diagnostics page readable and removes the duplication at the source.

5. **The in-flight Dashboard draft is the starting point for the launchpad, trimmed.** A draft
   action-hub Dashboard was written earlier this session (uncommitted). U3 strips its glance stats
   and recent-activity strip down to the pure-launchpad shape rather than starting from scratch.

---

## High-Level Technical Design

What lives where after the split:

| Element | Before | After |
|---|---|---|
| Greeting + next-action | Dashboard | **Dashboard** |
| Navigation tiles (Practice / Diagnostics / Mistakes) | — | **Dashboard** (new) |
| Glance stats (readiness %, CEFR level) | — (draft only) | removed from Dashboard |
| Recent activity / jump-back-in | Dashboard | removed (papers table on Diagnostics covers it) |
| 4 stat cards (accuracy, trend, mistakes, papers) | Dashboard | **Diagnostics** |
| Recommended focus (weakest + strongest) | Dashboard | **Diagnostics** |
| Flat per-part accuracy table | Dashboard | dropped (skill breakdown supersedes) |
| Completed-papers table | Dashboard | **Diagnostics** |
| Readiness, score report, skill breakdown, progress chart | Diagnostics | **Diagnostics** (unchanged) |

Data sources are unchanged: `getDashboardSummary` feeds the stat cards / focus / papers table and
the Dashboard's next-action choice; `getDiagnostics` feeds the skill/readiness/chart blocks.

---

## Scope Boundaries

### In scope
- Strip the Dashboard to a pure launchpad (greeting + next-action + nav tiles).
- Move stat cards, recommended-focus, and completed-papers table from Dashboard to Diagnostics.
- Extract the moved sections into `src/components/diagnostics/` components with their helpers.
- Keep all existing Diagnostics content as-is.

### Deferred to Follow-Up Work
- **First-run onboarding tutorial / product tour** — explicitly its own phase (roadmap Phase 8
  guided-help). The launchpad Dashboard is intentionally the clean surface that tour will later
  plug into; this refactor does not build the tour.

### Out of scope (non-goals)
- New metrics, charts, or server actions.
- Data-model, migration, auth, or generation changes.
- Nav / Settings changes (already shipped this session).

---

## Implementation Units

### U1. Extract the absorbed analytics sections as components

**Goal:** The Dashboard's data sections become reusable components so Diagnostics can host them
without inlining, and the Dashboard can shed them.

**Dependencies:** none.

**Files:**
- `src/components/diagnostics/StatCards.tsx` (create) — the 4 cards: overall accuracy, recent
  trend, unresolved mistakes, completed papers.
- `src/components/diagnostics/RecommendedFocus.tsx` (create) — weakest part + strongest part block.
- `src/components/diagnostics/CompletedPapersTable.tsx` (create) — the full attempts table with
  review links.
- `src/lib/dashboard/format.ts` (create) — shared helpers `attemptHref`, `partLabel`,
  `activityLabel`, `trendLabel` (lifted verbatim from the current Dashboard page).

**Approach:** All three components are server components (no `"use client"`). Props are the
relevant slices of `DashboardSummary` (e.g., `StatCards` takes the totals/trend/mistakes;
`CompletedPapersTable` takes `history`). Reuse `Card`, `.paper-table`, `formatPartLabel`,
`isWritingPart`/`writingExamSpec`, matching the current Dashboard markup so the visual output is
unchanged when re-hosted.

**Patterns to follow:** the existing JSX in
[src/app/(app)/dashboard/page.tsx](<src/app/(app)/dashboard/page.tsx>) (current stat-card grid,
"Recommended focus" card, completed-papers `paper-table`); component style of
[ScoreReport.tsx](src/components/diagnostics/ScoreReport.tsx).

**Test scenarios (verify):**
- `StatCards` renders from a literal summary slice (accuracy %, trend label, mistake count, paper
  count) with no query.
- `CompletedPapersTable` with an empty `history` renders the existing empty-state, not a broken
  table.
- Writing rows link to `/dashboard/writing/[id]`; non-writing rows to `/dashboard/history/[id]`.

**Verification:** `tsc` green; components importable; visual parity with the old Dashboard sections.

---

### U2. Diagnostics page hosts the absorbed sections

**Goal:** Diagnostics shows the full analytics picture.

**Dependencies:** U1.

**Files:**
- `src/app/(app)/dashboard/diagnostics/page.tsx` (modify)

**Approach:** Call `getDashboardSummary()` alongside the existing `getDiagnostics()` (via
`Promise.all`). Render order: header → `StatCards` → ReadinessPanel + ScoreReport (existing) →
`RecommendedFocus` → SkillBreakdown (existing) → ProgressChart (existing) → `CompletedPapersTable`.
Keep the existing empty-state (no history → placement CTA) as the early return.

**Patterns to follow:** the current Diagnostics page layout (`Section`/`Card` rhythm); the
`Promise.all([...])` dual-fetch pattern used on the draft Dashboard.

**Test scenarios (verify):**
- User with history: all blocks populate and the stat-card numbers match the skill-breakdown data.
- New user (no history): still shows the placement empty-state, no stat cards rendered.
- Writing/speaking attempts appear in the papers table and contribute to the stat totals.

**Verification:** build green; preview shows one coherent analytics page with no duplication.

---

### U3. Redesign the Dashboard as a pure launchpad

**Goal:** Dashboard = greeting + next action + navigation tiles, nothing data-bearing.

**Dependencies:** U2 (so the moved sections already have a home before the Dashboard sheds them).

**Files:**
- `src/app/(app)/dashboard/page.tsx` (modify — trim the in-flight draft)

**Approach:** Starting from the draft written this session, REMOVE the glance-stats block
(readiness %, CEFR level) and the recent-activity strip. Keep: the greeting hero, the adaptive
next-action card (`nextAction` logic over `getDashboardSummary`, framed as an action with a CTA,
showing no raw numbers), and the three navigation tiles (Practice → `/practice`, Diagnostics →
`/dashboard/diagnostics`, Mistakes → `/dashboard/mistakes?mode=drill`). Add a Placement CTA when no
CEFR level is set (cold-start path). The page reads only `getDashboardSummary()` for the next-action
branch; it displays no metric from it.

**Patterns to follow:** `Section`/`Card`/`BlobField`/`Button` usage already in the draft; tile/icon
style from the draft's `ActionTile`.

**Test scenarios (verify):**
- New user (0 attempts): next-action = "build your baseline" + placement CTA; tiles present; no
  numbers anywhere on the page.
- User with unresolved mistakes: next-action routes to the drill; still no metric displayed.
- No glance stats, no activity feed, no tables present (pure launchpad confirmed).

**Verification:** build green; Dashboard shows only greeting + action + tiles; Diagnostics holds all
data.

---

### U4. Cleanup and dead-code check

**Goal:** No orphaned helpers/imports after the move.

**Dependencies:** U2, U3.

**Files:**
- `src/app/(app)/dashboard/page.tsx`, `src/app/(app)/dashboard/diagnostics/page.tsx` (verify)

**Approach:** Remove now-unused imports/helpers from the Dashboard page (the helpers moved to
`src/lib/dashboard/format.ts`). Confirm no component imports the deleted inline functions. Run a
full `npx tsc --noEmit` + `npm run build`.

**Test scenarios (verify):** `Test expectation: none — cleanup/no behavioural change.` Confirm
`tsc` reports no unused-symbol or missing-import errors.

**Verification:** `tsc` + build clean; grep shows no references to removed inline helpers.

---

## System-Wide Impact

- **Routes:** Diagnostics now triggers two read queries per load (`getDiagnostics` +
  `getDashboardSummary`), both light-column `history` selects scoped by RLS — same cost class as
  the old Dashboard. Dashboard drops to one (or zero, if the next-action is made static later).
- **No auth / data / migration impact.**
- **Visual:** moved sections keep their existing markup, so the analytics look identical, just
  re-hosted.

---

## Testing note

The repo has **no test runner** (project CLAUDE.md). Verification per unit is `npx tsc --noEmit`,
`npm run build`, and a manual preview check that (a) Diagnostics shows the full analytics with no
duplication and (b) the Dashboard shows only greeting + next-action + tiles.

---

## Sequencing

U1 (extract components) → U2 (Diagnostics hosts them) → U3 (strip Dashboard to launchpad) → U4
(cleanup). U2 before U3 so the data sections always have a home.
