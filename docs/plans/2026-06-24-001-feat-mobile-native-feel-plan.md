---
title: "feat: Mobile native-feel layer (bottom tab bar + tamed cards)"
type: feat
status: completed
date: 2026-06-24
plan_depth: standard
---

# feat: Mobile native-feel layer (bottom tab bar + tamed cards)

## Summary

The responsive-fit pass (plan 2026-06-23-005) made every screen *fit* on a phone, but
it still reads like a shrunk desktop site: the warm "paper card" design keeps its desktop
24-32px padding, giant organic corner radii (up to 5rem), and soft shadows; sections keep
40px desktop vertical rhythm; the display-serif headings dominate a ~280px content column;
and the floating top pill nav is a website pattern, not an app one. The result feels
"squished" — big empty cards with cramped content.

This plan adds a **mobile-only native-feel layer**, breakpoint-gated so desktop is
untouched (user constraint). Two halves, both confirmed with the user:

1. **Bottom tab bar** — on phones, the 5 primary destinations move to a fixed,
   thumb-reachable bottom tab bar (icons + labels, active state, safe-area aware). The top
   pill's primary links + hamburger menu are hidden on mobile; the top bar slims to brand +
   Settings + Log out.
2. **Tame the paper cards** — keep the warm paper identity but make it breathe on mobile:
   tighter card padding, capped corner radii, flatter shadow, tighter section rhythm and
   heading density.

Scope is deliberately the "tame + bottom bar" route, **not** the edge-to-edge flattening
option and **not** a visual-identity redesign.

---

## Problem Frame

Concrete sources of the "squished" feel, all on phones:

- **Cards** ([Card.tsx](../../src/components/ui/Card.tsx)) apply `p-6 md:p-8` (24px on
  mobile), organic corner radii from 2rem up to **5rem**, and `shadow-soft` at every width.
  At a 360px screen the 5rem corners look like blobs and the 24px padding + 16px section
  gutter leaves a ~280px content column inside a chrome-heavy card.
- **Sections** ([Section.tsx](../../src/components/ui/Section.tsx)) use `py-10 md:py-14`
  (40px) default vertical rhythm on mobile — large gaps that make sparse cards feel emptier.
- **Headings** use the display tokens (`--text-3xl/4xl/5xl`); even after the 005 `clamp()`
  they're large for a phone, and their `margin: 0 0 0.4em` + line-heights are desktop-tuned.
- **Navigation** ([NavPill.tsx](../../src/components/ui/NavPill.tsx)) is a floating top pill
  with a hamburger drawer on mobile — functional, but not the native pattern a phone user
  expects; primary destinations aren't thumb-reachable.

The goal: on a phone the app should feel like an app — a bottom tab bar for getting around,
and content surfaces that are dense and intentional rather than shrunk-desktop.

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | On phones (<768px) the 5 primary destinations (Home, Focus, Progress, Practice, Mistakes) render as a fixed bottom tab bar — icon + label per tab, thumb-reachable (≥56px row, ≥44px targets), safe-area-inset aware, with an active state that tracks the current route (longest-prefix match, same as the existing nav). |
| R2 | On phones the top bar slims: primary links + hamburger drawer are hidden; brand, Settings, and Log out remain reachable. Desktop top nav is unchanged. |
| R3 | Page content and the footer never sit behind the fixed bottom bar (content gets bottom padding on mobile); the practice selector's sticky "Begin" bar sits above the tab bar, not behind it. |
| R4 | On phones, cards breathe: reduced padding, capped corner radius (no giant organic blobs), and a flatter shadow — while keeping the warm paper-card identity (border, tone, base shape on desktop). |
| R5 | On phones, section vertical rhythm and heading sizes/margins are tightened so screens feel dense and intentional. |
| R6 | Desktop (≥1024px) rendering is byte-equivalent to before — every change is breakpoint-gated (`max-md:` / mobile-first tokens that the `md:` value overrides). |
| R7 | No new user-facing strings (bottom tabs reuse the existing `nav` catalog labels). If any string is added, it ships in all four locales and passes `npm run i18n:check`. |
| R8 | `npx tsc --noEmit` and `npm run build` stay green; the Vercel preview builds. |

---

## Scope Boundaries

**In scope**
- A mobile bottom tab bar for primary navigation + the slimmed mobile top bar.
- Mobile-gated taming of the card visual treatment and the spacing/heading scale.
- The integration glue (content bottom padding, sticky-control offset).

### Deferred to Follow-Up Work
- **Edge-to-edge / flat app-surface treatment** (the other visual route the user did not pick).
- **Hiding the tab bar during immersive single-task flows** (exercise/speaking/mock). This
  plan keeps the tab bar visible app-wide and offsets the one conflicting sticky control; a
  later pass can add immersive-mode tab-hiding if desired.
- **Native gesture/page-transition animations** (swipe-between-tabs, shared-element
  transitions). The bar uses standard tap navigation.
- **A "More" sheet / secondary-nav reorganization.** Settings + Log out stay in the top bar.

### Out of scope
- Changing the color system, fonts, or the desktop visual language.
- Any change to data, auth, generation/scoring/audio pipelines, or routing/middleware.
- New screens, features, or content.

---

## Key Technical Decisions

**KTD1 — Bottom tab bar, tamed cards; mobile-gated; desktop untouched (R6).** Confirmed with
the user (AskUserQuestion): bottom tab bar over keeping the top pill, and "tame the paper
cards" over edge-to-edge flattening or spacing-only. Every change is gated below `md` (the
existing breakpoint where desktop layouts already diverge) so the ≥768px experience is
unchanged and ≥1024px is byte-equivalent.

**KTD2 — The bottom tab bar is a new mobile-only component, not a NavPill rewrite.** A new
`BottomTabBar` client component (rendered `md:hidden`) takes the same `links` the
[(app) layout](../../src/app/(app)/layout.tsx) already builds and passes to
[PaperShell.tsx](../../src/components/PaperShell.tsx). NavPill's existing desktop nav stays
as-is; only its **mobile** branch (the hamburger button + drawer) is removed, since the
bottom bar now owns mobile primary nav. This isolates the change and avoids touching the
proven desktop nav. Labels are already localized (reused from the `nav` namespace), so R7
needs no new strings.

**KTD3 — Active state + icons reuse existing patterns.** The active-tab logic is the same
longest-prefix `pathname` match NavPill already uses. Tab icons reuse the inline-SVG style
already in the codebase (the dashboard's `TILE_ICON` for practice/diagnostics/mistakes plus
two new simple glyphs for Home and Focus), mapped by `href` inside the client component.

**KTD4 — Tame via mobile-first token overrides, not new components.** Card/Section taming is
done by editing the shared primitives' class strings so the **mobile** value is tighter and
the existing `md:` value is preserved (e.g., `p-6 md:p-8` → `p-4 sm:p-5 md:p-8`; desktop
`p-8` unchanged). Corner radii are capped on mobile with a single `max-md:!rounded-[1.25rem]`
utility on the Card base (a scoped, justified `!important` — the alternative is rewriting the
six organic `cardShapes` strings; desktop keeps the organic shapes). This is the minimal,
lowest-risk way to rescale every card/section at once.

**KTD5 — One sticky-control conflict, offset not hidden.** The only fixed/sticky bottom
control that collides with the tab bar is the practice selector's "Begin" bar
([PracticeSelectorForm.tsx](../../src/components/PracticeSelectorForm.tsx),
`sticky bottom-[max(1rem,env(safe-area-inset-bottom))]`). On mobile its bottom offset is
raised to clear the tab-bar height; on desktop (no tab bar) it stays at `bottom-4`. Exercise
submit buttons are in-flow (not fixed), and the mock timer is sticky-**top**, so neither
conflicts — content bottom padding (R3) covers them.

---

## High-Level Technical Design

### Mobile token changes (the "tame" layer)

All values below apply **only below `md` (768px)**; the `md:` value is the current desktop
value, preserved (R6).

| Surface | Token today | Mobile (new) | Desktop (unchanged) |
|---|---|---|---|
| Card padding | `p-6 md:p-8` | `p-4` (<640), `p-5` (640-768) | `p-8` |
| Card radius | organic 2rem–5rem | capped `1.25rem` | organic 2rem–5rem |
| Card shadow | `shadow-soft` | flat (border only) | `shadow-soft` |
| Section rhythm (default) | `py-10 md:py-14` | `py-6` | `py-14` |
| Section rhythm (sm / lg) | `py-6/py-16` → `md:py-8/py-20` | `py-5` / `py-10` | `py-8` / `py-20` |
| Display heading floors | 005 `clamp()` | slightly lower floors + tighter heading margin/line-height | clamp ceiling (current) |

### Mobile shell anatomy (bottom tab bar)

```
┌─────────────────────────────┐
│ ( brand            ⚙  ⏻ )   │  ← slim top bar (NavPill, mobile): brand + Settings + Log out
├─────────────────────────────┤
│  [ InstallPrompt banner ]   │
│                             │
│      page content           │  ← main, with pb to clear the bottom bar
│                             │
│   …sticky "Begin" bar sits  │  ← offset above the tab bar on the selector page
├─────────────────────────────┤
│  ⌂      ✎     ◩     ◉    ⟳  │  ← BottomTabBar: fixed, md:hidden,
│ Home  Pract Prog  Miss Focus│     safe-area-inset-bottom, active tint, hairline top + blur
└─────────────────────────────┘
```

Directional: tab order/icons are finalized in U3; the active tab tints to the moss brand
color and tracks the route.

---

## Implementation Units

### Phase A — Tame the visual treatment

### U1. Tame card chrome on mobile

**Goal:** Cards keep the warm paper identity but stop looking like chrome-heavy blobs on a
phone.

**Requirements:** R4, R6.

**Dependencies:** none.

**Files:**
- `src/components/ui/Card.tsx` — base class string: padding `p-6 md:p-8` → `p-4 sm:p-5
  md:p-8`; add `max-md:!rounded-[1.25rem]` (cap organic radii on mobile); add
  `max-md:shadow-none` (flat on mobile, border remains).
- `src/app/globals.css` — apply the same taming to the hand-written card-like classes so
  they match: `.app-card` (`padding: 28px` → mobile media-query to ~16-18px + smaller
  radius), `.paper-body` / `.paper-page` paddings, and `.reading-question-card`
  (`padding: clamp(16px,2vw,22px)` is fine; verify radius/shadow read OK on mobile).

**Approach:** Mobile-first token edits + a `max-md:` cap; desktop (`md:` / ≥768) keeps the
current padding, organic radii, and soft shadow (R6). For the globals card classes, add a
single `@media (max-width: 767px)` block rather than per-class edits where possible.

**Patterns to follow:** the existing `max-md:`/responsive utility usage and the
`@media (max-width: 720px/980px)` blocks already in [globals.css](../../src/app/globals.css).

**Test scenarios:**
- Covers R4. At 360px a `Card` shows ~16px padding, a ~1.25rem (not 5rem) corner radius, and
  no heavy drop shadow; the warm paper background + border remain.
- Covers R6. At ≥1024px the same card is unchanged — `p-8`, its organic `cardShapes` radius,
  and `shadow-soft` (visual diff vs `main`).
- The reading-question cards and `.app-card`/`.paper-body` surfaces look consistent with the
  tamed `Card` at 360px (no one surface still blobby/over-padded).

**Verification:** Build green; emulate 360/390 across dashboard + a practice page; desktop
diff clean at 1280px.

---

### U2. Tighten mobile spacing rhythm and heading density

**Goal:** Screens feel dense and intentional on a phone, not big-gaps-with-cramped-content.

**Requirements:** R5, R6.

**Dependencies:** none (pairs with U1).

**Files:**
- `src/components/ui/Section.tsx` — `spacings`: `sm` `py-6 md:py-8` → `py-5 md:py-8`;
  `default` `py-10 md:py-14` → `py-6 md:py-14`; `lg` `py-16 md:py-20` → `py-10 md:py-20`.
- `src/app/globals.css` — modestly lower the `--text-3xl/4xl/5xl` `clamp()` floors for
  denser phone headings; add a `@media (max-width: 767px)` rule tightening `h1`–`h4`
  bottom-margin and line-height; tighten `.lede` size on mobile.

**Approach:** Mobile values shrink; the `md:` Section value and the `clamp()` ceilings (hit
by ~830px) are preserved, so desktop is unchanged (R6). Keep changes modest — the goal is
density, not cramping; pair visually with U1.

**Patterns to follow:** the 005 display-type `clamp()` tokens and existing heading rules in
globals.css.

**Test scenarios:**
- Covers R5. At 360px, vertical gaps between sections are visibly tighter and a page
  `h1`/`h2` reads as a dense app heading, not an oversized desktop title.
- Covers R6. At ≥1024px section rhythm and heading sizes are unchanged (clamp ceiling +
  `md:` spacing hold).
- The dashboard hero + the practice selector heading look balanced at 360px (heading not
  wrapping awkwardly, lede legible).

**Verification:** Emulate 360/390 on dashboard, selector, diagnostics; desktop diff clean.

---

### Phase B — Bottom tab bar

### U3. Bottom tab bar component

**Goal:** A native-feeling, fixed bottom tab bar for the 5 primary destinations on mobile.

**Requirements:** R1, R7.

**Dependencies:** none (component built in isolation; wired in U4).

**Files:**
- `src/components/ui/BottomTabBar.tsx` (new, client) — props: the same `NavLink[]` the shell
  builds. Renders `md:hidden fixed inset-x-0 bottom-0 z-40` with a hairline top border +
  backdrop blur, `pb-[env(safe-area-inset-bottom)]`, a row of ≥56px tab buttons (icon +
  small label, ≥44px target). Active tab (longest-prefix `usePathname` match, mirroring
  [NavPill.tsx](../../src/components/ui/NavPill.tsx)) tints to the moss brand color; uses
  `Link` with `prefetch`. Icon resolved by `href` from a small inline-SVG map (reuse the
  dashboard `TILE_ICON` glyphs for practice/diagnostics/mistakes; add Home + Focus glyphs).

**Approach:** Self-contained, no new strings (labels arrive localized via `links`). Mirror
NavPill's `routeActiveHref` + `optimisticHref` active logic so tab highlight matches the
existing nav exactly. `md:hidden` keeps it phone-only.

**Patterns to follow:** [NavPill.tsx](../../src/components/ui/NavPill.tsx) (active-href logic,
prefetch, optimistic highlight); the dashboard `TILE_ICON` SVGs in
[dashboard/page.tsx](../../src/app/(app)/dashboard/page.tsx).

**Test scenarios:**
- Covers R1. At 360px the bar shows 5 tabs (icon + label), each ≥44px tappable; the bar sits
  above the iOS home indicator (safe-area padding).
- Covers R1. Navigating to `/dashboard/diagnostics` highlights the Progress tab; a sub-route
  like `/dashboard/diagnostics/...` keeps Progress active (longest-prefix match).
- Covers R6. At ≥768px the bar is not rendered (`md:hidden`).
- Tapping a tab navigates and the highlight updates optimistically (no wait for route
  commit), matching NavPill behavior.

**Verification:** Emulate 360/390 across all 5 destinations; confirm active state + safe-area;
confirm absent at desktop widths.

---

### U4. Integrate the bottom bar; slim the mobile top bar; clear the bar

**Goal:** Wire the tab bar into the app shell, remove the now-redundant mobile top nav, and
ensure nothing hides behind or collides with the bar.

**Requirements:** R1, R2, R3, R6.

**Dependencies:** U3.

**Files:**
- `src/components/PaperShell.tsx` — render `<BottomTabBar links={links} />` (mobile-only);
  add `pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0` to the `<main>` (or a wrapper) so
  content + footer clear the fixed bar on mobile.
- `src/components/ui/NavPill.tsx` — remove the mobile hamburger button + the `open` drawer
  block (primary links now live in the bottom bar). The desktop links (`hidden md:flex`)
  stay; on mobile the top bar shows brand (`leftSlot` = Settings gear) + `rightSlot`
  (Log out). Confirm `rightSlot` (Log out) is visible on mobile now that the drawer is gone
  (it's currently `hidden sm:flex` — widen so Log out is reachable on phones, or rely on the
  Settings gear + bottom bar; decide during execution).
- `src/components/PracticeSelectorForm.tsx` — raise the sticky Begin bar's mobile bottom
  offset to clear the tab bar (e.g. `bottom-[calc(4rem+env(safe-area-inset-bottom))]
  md:bottom-4`).

**Approach:** The shell already threads `links` to NavPill; pass the same array to
BottomTabBar. Removing NavPill's mobile drawer is a deletion (no behavior moves — the bar
replaces it). The `4rem` offset/padding matches the tab-bar height from U3 (keep them in
sync; if U3's height differs, update both).

**Patterns to follow:** the existing `links` threading in
[(app)/layout.tsx](../../src/app/(app)/layout.tsx) → PaperShell → NavPill; the 005 safe-area
offset pattern already on the selector Begin bar.

**Test scenarios:**
- Covers R3. At 360px, scrolling to the bottom of a long page shows the footer fully above
  the tab bar (no content hidden behind it).
- Covers R3. On `/practice` at 360px the sticky "Begin" bar sits directly above the tab bar
  (both visible, not overlapping).
- Covers R2. On mobile the top bar shows brand + Settings + Log out and no hamburger; tapping
  Settings/Log out works. Primary navigation is only via the bottom bar.
- Covers R6. At ≥768px: no bottom bar, the top nav (desktop links + hamburger-free) and the
  Begin bar at `bottom-4` are unchanged; `main` has no extra bottom padding.
- Covers R1/R2 integration: from the dashboard, tab to Practice → Progress → Mistakes via the
  bottom bar; each loads and highlights correctly; Settings still reachable from the top.

**Verification:** Real-device (or emulated) tab-through of all destinations + Settings/Log
out; confirm no overlap/hidden content; desktop diff clean at 1280px; build green.

---

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Fixed bottom bar overlaps content / the selector Begin bar | Medium | Medium | R3: mobile bottom padding on `main` + raised offset on the Begin bar (KTD5); the `4rem` height is shared between U3 and U4. |
| `max-md:!rounded` `!important` fights a future card style | Low | Low | Scoped to the Card base radius on mobile only; documented as the deliberate alternative to rewriting `cardShapes`. |
| Removing NavPill's mobile drawer strands Log out / a secondary link | Low | Medium | U4 explicitly verifies Settings + Log out remain reachable on mobile before the drawer is deleted; all 5 primary links are in the bottom bar. |
| Tab bar shown during an immersive exercise feels heavy | Low | Low | Accepted for this pass (deferred: immersive-mode hiding); exercise pages have no fixed bottom control, so it's only a visual-density choice, not a breakage. |
| Heading floor / padding reductions overshoot into "too cramped" | Medium | Low | U1+U2 are modest, visually paired, and tuned against a real 360px emulation before commit; desktop is gated out. |

---

## System-Wide Impact

- **Every authed page** gains the bottom bar on mobile (it's in the shared shell) and the
  tamed card/section tokens (shared primitives) — this is the intended app-wide effect, the
  reason the work lives in `Card`/`Section`/`PaperShell` rather than per-page.
- **Auth pages** (`/login`, `/signup`, …) are outside the `(app)` shell, so they get the
  tamed tokens (shared `Card`/`Section` if used) but **not** the bottom bar — correct (no
  primary nav pre-login).
- **No backend/data/routing impact** — pure client/presentation; no migration, env var, or
  middleware change.

---

## Execution Notes

- **No test runner** in this repo — "test scenarios" are concrete emulation/visual/build
  checkpoints (360/390/414 widths + a ≥1024px desktop no-regression check), consistent with
  prior phases.
- **Verify-then-tune:** U1/U2 token values are starting points; check them against a real
  360px emulation and adjust before committing (the difference between "dense" and "cramped"
  is a few px).
- **Keep U3's tab-bar height and U4's content padding/offset in sync** (the shared `4rem`).
- **Desktop no-regression (R6)** is a gate on every unit.
- Standing repo rule: build locally, then commit + push the working branch so the Vercel
  preview rebuilds; batch the two token units and the two nav units into sensible pushes.

---

## Sources & Research

- **Codebase (inline, no subagents):** [Card.tsx](../../src/components/ui/Card.tsx),
  [Section.tsx](../../src/components/ui/Section.tsx),
  [NavPill.tsx](../../src/components/ui/NavPill.tsx),
  [PaperShell.tsx](../../src/components/PaperShell.tsx),
  [(app)/layout.tsx](../../src/app/(app)/layout.tsx),
  [dashboard/page.tsx](../../src/app/(app)/dashboard/page.tsx),
  [PracticeSelectorForm.tsx](../../src/components/PracticeSelectorForm.tsx),
  [globals.css](../../src/app/globals.css).
- **Prior art:** the responsive-fit pass (plan 2026-06-23-005) established the `md` breakpoint
  conventions, safe-area patterns, and display-type `clamp()` tokens this layer builds on.
- **Confirmed scope (AskUserQuestion):** bottom tab bar (over keeping the top pill) + tame
  the paper cards (over edge-to-edge flattening or spacing-only). 5 primary tabs in the bar;
  Settings + Log out in a slim top bar.
