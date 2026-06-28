---
status: active
date: 2026-06-28
slug: whole-site-mobile-native
title: Whole-site mobile-native upgrade
origin: direct request (no upstream brainstorm), autonomous run
branch: feat/teaching-mode
deepened: 2026-06-28
---

# Whole-site mobile-native upgrade

## Problem frame

The app already has a strong mobile foundation — a `md:hidden` bottom tab bar, Card/Section mobile taming, a `@media (max-width:767px)` heading block, an **already-shipped** iOS-zoom input backstop (`globals.css` `@media (max-width:640px)` lifts all `input/select/textarea` to ≥16px), a shared `Button` that already meets 44px + `:active`, and a just-finished Learn-surface pass. So this is a **targeted finish-the-gaps pass**, not a from-scratch mobile build. The audit + doc-review found the genuine remaining gaps:

- **Page headers**: ~21 app pages roll their own large serif H1 that eats the first mobile screen.
- **Per-component `text-sm` inputs** override the global 16px backstop via specificity → still zoom on iOS.
- **Ad-hoc tap targets**: raw `<button>`/`<a>`/radio/checkbox rows and the audio seek bar (28px) are under 44px (the shared `Button` is already fine).
- **~15 wide-table/`min-w-[…]` surfaces** (gradebook, completed-papers, skill-breakdown, mistakes hub, classes) squish or only horizontal-scroll.
- **Sticky action reachability**: long exercises + Settings have no always-reachable primary action above the tab bar.
- **Back-navigation** jumps to top (global `scrollRestoration='manual'` from the landing leaks to the whole app) — a classic non-native tell.
- **`ConfirmDialog`** bottom buttons can fall behind the fixed tab bar on short phones.
- **Writing textarea** is `min-h-[380px]` with no mobile override → taller than the visible area when the keyboard is up.

## Assumptions (autonomous scope bets — no confirmation taken)

- **A1 — Scope = the authenticated app** (dashboard, diagnostics, practice + exercises, mock, settings, classes, history/review/plan/today, placement). Public landing **excluded**; auth gets a light pass via the forms unit.
- **A2 — "Mobile-native" = the proven pattern kit, NOT a redesign** (compact headers, real 44px tap targets, mobile-safe inputs, mobile-native tables, sticky reachable actions, correct back-nav + safe-area). Visual identity preserved.
- **A3 — Desktop stays byte-identical, ENFORCED structurally** (see KTD1): no new **un-gated** element selector in `globals.css`; every shared-primitive change uses a `max-md:` variant or lives inside an existing `@media (max-width:…)` block; each `globals.css`/shared-primitive unit shows a nil ≥768px before/after diff before commit.
- **A4 — Reuse what exists; do NOT re-add shipped baselines.** The 16px input backstop, Button 44px+`:active`, `.reading-option:active`, and PaperShell safe-area are already in the codebase — the work is the *gaps around* them, not the baselines.
- **A5 — Edge-to-edge is selective** (feeds/cards/tables/media yes; reading text/forms/centered content no).
- **A6 — Pure presentation.** No route/data/auth/logic change, no migration, no env, no new dependency, no new i18n keys (sticky bars reuse the existing primary-action label verbatim).
- **A7 — This is a MULTI-SESSION plan.** Phase A + Phase B realistically land in one `/ce-work` pass; Phase C (U5, the exercise seam) is its own careful pass. Per-unit commits make a checkpoint-and-resume clean.

## Scope boundaries (non-goals)

- **Not** the public landing; **not** a redesign or new design system; **not** Capacitor/native packaging.
- **Not** any server action, data shape, auth, scoring, or `ExerciseProps` change — presentation only.
- **Not** desktop changes of any kind.
- **Cut from this plan (was a unit, now dropped):** a per-page `.reveal` page-entrance animation. The review found it unsafe here — `.reveal` rests at `opacity:0` and only the **intentionally-disabled** reduced-motion block (`globals.css` `@media (… ) and (min-width:100000px)`) restores visibility, so under the app's force-motion regime a failed paint (the documented GPU-compositor failure mode) leaves the **whole page blank**; and on the persistent shell `<main>` it fires once, not per-navigation. Lowest ROI, highest tail-risk → removed.

### Deferred to follow-up work

- A reusable `<PageHeader>` component refactor (this plan compacts headers in place).
- Per-exercise immersive/full-screen mode; native swipe-back gestures; bottom-sheet conversion of centered dialogs (beyond the safe-area clearance fix in U1).
- A *failsafe* (visible-resting) page-entrance animation, if ever wanted — only with an `opacity:1` resting state.

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| Q1 | Real 44px tap targets on ad-hoc controls + seek bar; mobile-safe inputs incl. `text-sm` overrides; `overscroll`; native back-nav; dialog clears tab bar | U1 |
| Q2 | App page headers compact on mobile (high-traffic first) | U2 |
| Q3 | Wide tables read mobile-native by an explicit per-table rule | U3 |
| Q4 | Forms mobile-native (correct `inputmode`/`type`, sticky reachable Settings save) | U4 |
| Q5 | Core exercise flow comfortable + tappable; sticky submit that clears the tab bar; Writing textarea fits the keyboard viewport | U5 |
| Q6 | Desktop byte-identical (structurally enforced); no migration/env/i18n churn; build + i18n green | all (A3) |

## Key technical decisions

**KTD1 — Desktop parity is an ENFORCED invariant, not a hope.** Every shared-primitive / `globals.css` edit must be confined to mobile by an `@media (max-width:…)` block or a `max-md:` Tailwind variant; **no new un-gated element selector**. The shared `Button` classes have no breakpoint variants, so any Button change must be a `max-md:` variant. Each unit touching global CSS proves a nil ≥768px before/after diff before commit (the characterization control, applied per-unit, not just U1).

**KTD2 — Don't re-add shipped baselines; fix the gaps around them.** Already shipped (do not duplicate): 16px input backstop (`@media max-width:640px`), Button 44px+`:active`, `.reading-option:active`, PaperShell top/bottom safe-area. The real tap-target work is: (a) audit components that set explicit sub-16px `font-size` on inputs (`text-sm` etc.) and bump to ≥16px on mobile (these override the backstop); (b) ad-hoc clickable rows — wrap radio/checkbox inputs in a `label` with `min-height:44px; display:flex; align-items:center` so the whole row is the hit area; (c) expand the audio seek bar's coarse-pointer height 28px→44px; (d) `overscroll-behavior-y: contain` on the app shell (mobile-gated).

**KTD3 — Wide tables: an explicit per-table rule.** **Card-list on mobile** when a row's primary action is "open the full record" (completed-papers, history, class student list, mistakes hub). **Horizontal scroll-snap + sticky first column** when a row requires comparing values across columns (gradebook, diagnostics skill-breakdown). Assign each named table to one pattern in U3; the existing `overflow-x-auto` stays the fallback for the long tail.

**KTD4 — Forms: target the real gaps.** The 16px backstop + email keyboard already work — do NOT re-do them. Real work: add `inputmode`/`type` to numeric/date fields where missing (custom-test builder counts, exam-date); fix any `text-sm` input override (KTD2a); and a sticky Settings save bar reusing the proven offset (KTD5) so "Save" is reachable, with `dvh`/safe-area so it isn't hidden by the keyboard. Reuse the existing "Save" label (no new key).

**KTD5 — Sticky bars reuse the PROVEN offset + z-order.** Any sticky submit/save bar uses `sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-4 z-30` (the exact pattern already shipped in [PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx) — lifts above the `z-40` bottom tab bar, sits below it). Gate it on `mode === "active"` (no Submit on a graded review). Honest scope: the submit button lives **inside** each per-type component (the renderer is a stateless dispatch `switch`), so a sticky submit touches submit-bearing component internals — done carefully, NOT by changing `ExerciseProps`/scoring.

**KTD6 — Back-navigation feels native.** The global `scrollRestoration='manual'` (added for the landing) makes every app back-nav jump to top. Scope that override to the landing route only and let app routes use the browser default, so returning from an exercise/record restores scroll position.

## Implementation units

### U1. Foundation: real tap targets, input overrides, overscroll, back-nav, dialog clearance
- **Goal:** Close the genuine global gaps (Q1, Q6).
- **Files:** `src/app/globals.css` (seek-bar height, `overscroll`, any radio/checkbox row helper — all mobile-gated), `src/components/ui/ConfirmDialog.tsx` (tab-bar clearance), the landing root/layout + `src/app/layout.tsx` (scope `scrollRestoration`), plus the specific input components that set sub-16px font (found by audit).
- **Approach:** per KTD1/KTD2/KTD6 — bump `text-sm` inputs to ≥16px on mobile (`max-md:text-base`); 44px label-wrapped radio/checkbox rows; seek bar 28→44 (coarse-pointer); `overscroll-behavior-y: contain` (mobile); scope `scrollRestoration` to landing; `ConfirmDialog` inner gets `pb-[calc(env(safe-area-inset-bottom)+16px)]` so its buttons clear the tab bar. Do NOT re-add the shipped baselines.
- **Execution note:** characterization-first — capture desktop (≥768px) rendering of any touched primitive BEFORE editing; every change mobile-gated; prove nil desktop diff before commit (KTD1).
- **Patterns to follow:** the existing `@media (max-width:640px)` input rule + `@media (max-width:767px)` blocks in [globals.css](src/app/globals.css); the `:active` press on [NewsCard.tsx](src/components/learn/NewsCard.tsx).
- **Test scenarios:** `Test expectation: none — global styling`, plus visual: a `text-sm` input no longer zooms on iOS focus; a radio/checkbox row is a ≥44px tap target; the seek bar is grabbable; back-nav from a record restores scroll; ConfirmDialog buttons sit above the tab bar; **desktop pixel-identical at ≥768px**.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; desktop before/after nil; iOS no-zoom on the fixed inputs.

### U2. Compact app page headers (high-traffic first)
- **Goal:** Content starts higher on mobile (Q2).
- **Files:** **U2a (commit first):** dashboard, practice selector, settings, mistakes, history index, diagnostics — `src/app/(app)/{dashboard,practice,settings}/page.tsx`, `src/app/(app)/dashboard/{mistakes,history,diagnostics}/page.tsx` + their header components. **U2b (then):** classes (+ subpages), mock, plan/today/review, placement, writing/speaking review.
- **Approach:** per KTD2-headers — mobile-shrink each big H1 (`text-xl sm:…`) + tighten eyebrow/lede top spacing on mobile. Mechanical; desktop unchanged. Commit U2a before U2b so a context limit still ships the high-traffic pages.
- **Test scenarios:** `Test expectation: none — styling`. Visual: each page's first interactive element is meaningfully higher on a phone; desktop headers unchanged.
- **Verification:** build green; spot-check the U2a pages phone vs desktop.

### U3. Wide tables → mobile-native (by the KTD3 rule)
- **Goal:** Tabular surfaces read natively (Q3).
- **Files:** `src/components/diagnostics/CompletedPapersTable.tsx` (card-list), `src/components/diagnostics/SkillBreakdown.tsx` (scroll-snap), `src/components/DashboardMistakesHub.tsx` (card-list), `src/app/(app)/classes/[classId]/gradebook/page.tsx` (scroll-snap + sticky first col), `src/app/(app)/classes/[classId]/page.tsx` (student list → card-list), + the long tail keeps `overflow-x-auto`.
- **Approach:** apply the KTD3 per-table assignment above; card-list = `md:table`/`max-md:block` stacked rows; scroll-snap = `snap-x` + a sticky first column. Upgrade the named high-traffic ones; leave the rest on the existing fallback.
- **Test scenarios:** `Test expectation: none — styling`. Visual: each upgraded table is readable on a phone with no data loss; desktop table unchanged.
- **Verification:** build green; phone-width check of the upgraded tables.

### U4. Forms mobile-native (real gaps only)
- **Goal:** Forms are iOS-safe + reachable (Q4).
- **Files:** `src/components/SettingsForm.tsx` (sticky save bar), `src/components/mock/CustomTestBuilder.tsx` + `src/components/classroom/*Form.tsx` (`inputmode`/`type` on numeric/date), any input setting sub-16px font.
- **Approach:** per KTD4 — `inputmode="numeric"`/`type="date"` where missing; bump `text-sm` inputs (covered by U1); a sticky Settings save bar (KTD5 offset, `dvh`/safe-area so the keyboard doesn't hide it). Do NOT touch Auth's already-correct `type="email"` or re-add the 16px backstop.
- **Test scenarios:** `Test expectation: none — styling`, plus: a numeric field shows the numeric keyboard; Settings save is reachable with the keyboard up; desktop forms unchanged.
- **Verification:** build green; phone check of Settings + the builder.

### U5. Exercise surfaces comfortable + tappable (Phase C — own pass)
- **Goal:** Core learner flow mobile-native (Q5). Highest-care unit.
- **Files:** `src/app/globals.css` (`.reading-option`/`.answer-input`/`.answer-select` min-height — mobile-gated), `src/components/exercises/Writing.tsx` (textarea), `src/components/exercises/Speaking.tsx` (mic-phase buttons), the submit-bearing per-type components for the sticky bar, `src/components/PracticeSelectorForm.tsx` if its bar pattern is extracted. **Priority within unit: reading/UoE (highest traffic) → listening/speaking → writing.**
- **Approach:** per KTD5 — `.reading-option` gets `min-height` + a small mobile gap (its `:active` is already shipped); `.answer-input`/`.answer-select` get a 44px min-height; a sticky submit bar reusing the proven offset/z-order gated on `mode==="active"`; Writing textarea `max-md:min-h-[180px] max-md:resize-y` (fits above the keyboard); Speaking mic-phase action buttons `w-full sm:w-auto` with clear weight. All presentational.
- **Execution note:** the exercise renderer is the app's core seam. Do NOT change `ExerciseProps`, the `switch (exercise.type)`, or any submit/scoring path. After the sticky-bar change, smoke-test that one reading + one listening exercise still submit and score identically.
- **Patterns to follow:** the sticky bar in [PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx); the existing `.audio-player__*` `@media (max-width:460px)` block.
- **Test scenarios:** `Test expectation: none — styling` for the geometry, plus integration smoke: a reading MCQ option is a ≥44px tap target with press feedback; Submit is reachable on a long exercise AND does not overlap the bottom tab bar (active mode) / is absent (review mode); the Writing textarea bottom is visible with the keyboard up; one reading + one listening exercise submit + score unchanged.
- **Verification:** `npx tsc --noEmit` + build green; preview smoke-test one reading + one listening; scoring identical.

## Sequencing & dependencies

**Pass 1 — Phase A: U1** (foundation; everything inherits the parity rule + tap fixes), then **Phase B: U2a → U3 → U4 → U2b** (surface application; independent, all mobile-only). **Pass 2 — Phase C: U5** (the exercise seam, its own careful pass with the submit/scoring smoke test). Commit per unit; `tsc` + build after each; full build + `i18n:check` at each phase boundary. If context runs low mid-Phase-B, U2a + U3 + U4 is a complete, valuable ship.

## Risks & dependencies

- **Global mobile CSS regressing desktop** — the #1 risk, now structurally gated (KTD1: no un-gated element selector, `max-md:` only, per-unit ≥768px nil-diff proof).
- **Sticky submit touches per-type component internals** (not just CSS) — mitigated by the KTD5 offset/z-order reuse + the `mode==="active"` gate + the submit/scoring smoke test; the `ExerciseProps`/switch/scoring paths stay untouched.
- **Breadth → multi-session** (A7) — per-unit commits + U2a/U5 priority ordering make any checkpoint a valuable ship.
- **iOS-only behaviors** (focus-zoom, safe-area, keyboard viewport, momentum) — RUNTIME-UNVERIFIED without a real device; the CSS is standard and degrades safely.
- **No new i18n keys** — sticky bars reuse the existing primary-action label verbatim.

## Deferred to implementation

- Per-table card-list vs scroll-snap is assigned in KTD3, but the exact stacked-row layout per card-list table is decided by reading its real columns during U3.
- The Settings sticky-save trigger threshold + the mobile input min-height value — tuned on the preview.
- Whether `.reading-option`'s mobile gap needs bumping alongside `min-height` — decided by eye during U5.
