---
title: "refactor: Replace home launchpad with a welcoming Dashboard (merge Progress)"
status: completed
date: 2026-06-26
type: refactor
---

# refactor: Replace home launchpad with a welcoming Dashboard (merge Progress)

## Summary

Remove the design-heavy home launchpad at `/dashboard` (animated readiness ring, drifting blobs, misty ridge, botanical flourishes, and the three nav tiles) and make the analytics surface — currently `/dashboard/diagnostics`, labeled "Progress" — the new welcoming landing page at `/dashboard`, renamed **"Dashboard"**.

The new `/dashboard` keeps the genuinely useful, non-decorative parts of the old launchpad (the greeting and the single adaptive "next step" cluster) on top, then shows the full Progress analytics below. Login already lands on `/dashboard`, so this becomes the first screen a returning learner sees. The old `/dashboard/diagnostics` URL redirects to `/dashboard`; navigation collapses the separate "Home" and "Progress" entries into one "Dashboard" entry.

No database, migration, env, auth, or CSP changes. Pure routing + composition + navigation + i18n copy.

---

## Problem Frame

The app currently has two overlapping top-level surfaces:

- `/dashboard` ("Home") — a calm warm-paper **launchpad**: greeting, an animated `ReadinessRing` + `ExamCountdown` hero, a `ConsistencyStrip`, the adaptive `DoThisNextCard` + `LooseEndCard`, and three `ActionTile` nav cards, all wrapped in a full-page `BlobField` + misty-ridge + botanical ambience.
- `/dashboard/diagnostics` ("Progress") — all the **analytics**: stat cards, readiness panel, CEFR score report, skill breakdown, pacing, mistake-pattern summary, recommended focus, weekly progress chart, completed-papers table.

The user wants the launchpad and its decorative design removed, and the Progress analytics to become the welcoming main page, renamed "Dashboard". The result should feel welcoming (a greeting + an actionable next step on top) rather than a cold analytics screen, while keeping every analytics section intact.

This reverses part of the Phase-2 "dashboard ↔ diagnostics split" (which deliberately kept the home metric-free): the two surfaces are being re-merged into one welcoming Dashboard. That earlier split was about not duplicating analytics tables across two pages — merging into a single page does not reintroduce duplication.

---

## Requirements

- **R1.** `/dashboard` renders a welcoming greeting, then the adaptive "next step" cluster (`DoThisNextCard` + `LooseEndCard`), then the full Progress analytics — or a coherent first-run empty state when the learner has no data.
- **R2.** The decorative launchpad layer is removed: animated `ReadinessRing` hero, `ExamCountdown`, `ConsistencyStrip`, `BlobField`, misty ridge, botanical leaves, and the three `ActionTile` cards no longer render.
- **R3.** The surface is named **"Dashboard"** in navigation (desktop NavPill + mobile BottomTabBar), replacing both the "Home" and "Progress" entries with a single entry pointing at `/dashboard`.
- **R4.** `/dashboard/diagnostics` redirects to `/dashboard` so existing bookmarks/inbound links do not 404.
- **R5.** Inbound references to `/dashboard/diagnostics` (post-placement link, cache revalidation) point at `/dashboard`.
- **R6.** No regression for English or the other three locales; `npm run i18n:check` stays green (no key-parity drift).
- **R7.** No behavior change to `/dashboard/today` ("Focus"), `/practice`, `/dashboard/mistakes`, or `/classes`.

---

## Key Technical Decisions

- **Merge into the existing `/dashboard` route rather than move files.** The new Dashboard is a rewrite of `src/app/(app)/dashboard/page.tsx` that composes the greeting + next-step cluster (from the old launchpad) with the analytics body (from the diagnostics page). This keeps the canonical URL `/dashboard` (the login landing target, confirmed in `src/app/(auth)/actions.ts`) and avoids a redirect on the hottest route.

- **`/dashboard/diagnostics` becomes a thin redirect, not a deletion.** Replace its page body with `redirect("/dashboard")` (from `next/navigation`). Keeping the route file means old bookmarks and any missed inbound link resolve cleanly instead of 404ing. (`permanentRedirect`/308 is a reasonable alternative; a normal `redirect` is fine for an authed app and is the default here.)

- **Carry only the non-decorative launchpad pieces.** Keep the greeting block (`dashboard.home` copy) and `DoThisNextCard` + `LooseEndCard` (both standalone `Card`s driven by `getStudyFocus()` props — no dependency on the removed hero/blob layout). Drop `ReadinessRing`, `ExamCountdown`, `ConsistencyStrip`, `BlobField`, the misty ridge, the botanical leaves, and the three `ActionTile`s. The analytics `ReadinessPanel` already presents readiness, so dropping the animated ring loses no information.

- **One page, both data sources.** The new page runs `getStudyFocus()` (next-step + greeting context like `attemptsToday`) and `getDiagnostics()` + `getDashboardSummary()` + `getPacing()` (analytics) in a single `Promise.all`. Known minor inefficiency: `getStudyFocus()` already calls `getDiagnostics()` internally, so `getDiagnostics` runs twice on this page. Accepted for now (each was already running on its own page pre-merge); a future optimization could thread one diagnostics result through both — see Deferred.

- **Greeting replaces the diagnostics page's own H1.** The welcoming header uses the `dashboard.home` greeting (eyebrow / title / lede / `papersToday`). The diagnostics page's top eyebrow/title/lede ("Diagnostics" / "Am I ready?") are not rendered on the merged page; the analytics **section sub-headings** (skill breakdown, pacing, progress over time, completed papers) and the empty-state keys are kept and reused.

- **Empty state is composed, not branched away.** Greeting + `DoThisNextCard` always render (the card already handles the no-data → placement case). The analytics region renders the full sections when `diag.hasData`, otherwise the existing diagnostics empty-state card (take placement / start a paper). This gives a coherent first-run screen.

- **Copy fix for the merged context.** `dashboard.home.lede` currently says progress is "tracked over in Diagnostics" — false once merged. Reword to reference this page (e.g. "tracked right here") in all four locales.

---

## Implementation Units

### U1. Rebuild `/dashboard` as the welcoming Dashboard

**Goal:** Replace the launchpad page with the merged welcoming Dashboard: greeting → next-step cluster → full analytics (or empty state). Satisfies R1, R2.

**Requirements:** R1, R2, R7.

**Dependencies:** none.

**Files:**
- `src/app/(app)/dashboard/page.tsx` (rewrite)
- `messages/en/dashboard.json`, `messages/ro/dashboard.json`, `messages/es/dashboard.json`, `messages/fr/dashboard.json` (modify — reword `home.lede` to drop the "Diagnostics" reference)

**Approach:**
- Fetch in one `Promise.all`: `getStudyFocus()` (from `@/actions/study`), `getDiagnostics()` + `getPacing()` (from `@/actions/diagnostics`), `getDashboardSummary()` (from `@/actions/history`).
- Render order:
  1. **Greeting header** — reuse the `dashboard.home` eyebrow/title/lede + the `papersToday` line when `focus.attemptsToday > 0`. Plain `Section` (no `BlobField`, no ridge, no botanical, no reveal/motion required).
  2. **Next-step cluster** — `DoThisNextCard` (always) + `LooseEndCard` (when `focus.looseEnd`), same props as the current launchpad passes.
  3. **Analytics** — when `diag.hasData`: the full diagnostics body (`StatCards`; `ReadinessPanel` + `ScoreReport`; `SkillBreakdown`; `PacingPanel` when `pacing.length > 0`; `PatternSummary`; `RecommendedFocus` + `ProgressChart`; `CompletedPapersTable`) reusing `dashboard.diagnostics` + `dashboard.scoreReport` translations and the existing section sub-headings. When `!diag.hasData`: the existing diagnostics empty-state card (placement / start-a-paper CTAs).
- Remove all imports/usage of `ReadinessRing`, `ExamCountdown`, `ConsistencyStrip`, `BlobField`, `LeafSprig`/`LeafSpark` (Botanical), the misty-ridge block, and the `ActionTile` component + the three tiles.
- Replace the launchpad `DESIGN NOTE` comment with a short note describing the merged welcoming Dashboard.

**Patterns to follow:**
- Greeting + next-step block: current `src/app/(app)/dashboard/page.tsx` (lines that build the eyebrow/title/lede and the `DoThisNextCard`/`LooseEndCard` grid).
- Analytics body + empty state: current `src/app/(app)/dashboard/diagnostics/page.tsx` (the full return, including the `!diag.hasData` early return).

**Test scenarios:**
- Returning learner with data: greeting, then `DoThisNextCard` (+ `LooseEndCard` if a loose end exists), then every analytics section renders, with no `ReadinessRing`/blobs/ridge/tiles present.
- First-run learner (`diag.hasData === false`): greeting + `DoThisNextCard` render, and the analytics region shows the empty-state card (placement / start-a-paper), not a broken/empty analytics layout.
- `focus.attemptsToday > 0`: the "papers today" line shows; `=== 0`: it is absent.
- `pacing.length === 0`: the pacing section is omitted (no empty pacing block).
- Type/build: `npx tsc --noEmit` and `npm run build` pass with the removed components no longer imported (no unused-import errors).

**Verification:** Visiting `/dashboard` shows a welcoming greeting + next step on top and the full analytics below; the decorative launchpad layer is gone; a fresh account shows the empty state.

---

### U2. Redirect `/dashboard/diagnostics` and fix inbound references

**Goal:** Old Progress URL and inbound links resolve to the new Dashboard. Satisfies R4, R5.

**Requirements:** R4, R5.

**Dependencies:** U1 (target must exist in its new form).

**Files:**
- `src/app/(app)/dashboard/diagnostics/page.tsx` (replace body with `redirect("/dashboard")`)
- `src/components/placement/PlacementRunner.tsx` (link `/dashboard/diagnostics` → `/dashboard`)
- `src/actions/placement.ts` (`revalidatePath("/dashboard/diagnostics")` → `revalidatePath("/dashboard")`)

**Approach:**
- Diagnostics page: import `redirect` from `next/navigation`, make the default export call `redirect("/dashboard")`. Remove the now-unused analytics imports/data fetching from that file.
- Update the post-placement "see your results" `Link` in `PlacementRunner.tsx` to `/dashboard`.
- Update the placement action's `revalidatePath` so the merged Dashboard's analytics refresh after a placement submission.

**Patterns to follow:** existing `redirect()` usage in `src/app/(auth)/actions.ts`.

**Test scenarios:**
- Navigating to `/dashboard/diagnostics` (and a deeper `/dashboard/diagnostics` bookmark) lands on `/dashboard`.
- Completing the placement test routes to `/dashboard` and the readiness/level there reflects the new placement (revalidation hit the right path).
- Grep confirms no remaining runtime `Link`/`href`/`router.push`/`redirect` to `/dashboard/diagnostics` outside this redirect file and `docs/`.

**Verification:** No 404 on the old URL; placement flow ends on the welcoming Dashboard with fresh data.

---

### U3. Rename navigation to a single "Dashboard" entry

**Goal:** Desktop and mobile nav show one "Dashboard" entry (replacing "Home" + "Progress"); i18n parity preserved. Satisfies R3, R6.

**Requirements:** R3, R6, R7.

**Dependencies:** U1.

**Files:**
- `src/app/(app)/layout.tsx` (rebuild the `navLinks` array)
- `messages/en/nav.json`, `messages/ro/nav.json`, `messages/es/nav.json`, `messages/fr/nav.json` (add `dashboard`; remove `home` and `progress`)
- `src/components/ui/BottomTabBar.tsx` (remove the now-dead `/dashboard/diagnostics` icon branch; keep the `/dashboard` glyph)

**Approach:**
- `navLinks` becomes: `{ /dashboard → t("dashboard") }`, `{ /dashboard/today → t("focus") }`, `{ /practice → t("practice") }`, `{ /dashboard/mistakes → t("mistakes") }`, `{ /classes → t("classes") }`. (Drop the `/dashboard` "home" and `/dashboard/diagnostics` "progress" links.)
- Add `"dashboard": "Dashboard"` to all four `nav.json` files; remove `home` and `progress` from all four (after confirming no other `t("home")`/`t("progress")` references the `nav` namespace — grep `nav.home`/`nav.progress` and `t("home"`/`t("progress"` first; the only known consumer is `layout.tsx`).
- BottomTabBar: labels arrive already-localized via the same `links` array, so it auto-reflects the new nav. Remove the unreachable `href.startsWith("/dashboard/diagnostics")` branch in `iconFor`; the `/dashboard` house glyph and longest-prefix active logic (so `/dashboard` does not swallow `/dashboard/today`) stay as-is.

**Patterns to follow:** existing `navLinks` construction in `src/app/(app)/layout.tsx`; `BottomTabBar` `iconFor` mapping.

**Test scenarios:**
- Desktop NavPill and mobile BottomTabBar each show exactly: Dashboard · Focus · Practice · Mistakes · Classes.
- On `/dashboard`, the Dashboard tab is active; on `/dashboard/today`, Focus is active (longest-prefix match holds — Dashboard does not stay highlighted).
- `npm run i18n:check` passes (the `dashboard` key exists in all four locales; `home`/`progress` removed from all four — no parity drift).
- `npx tsc --noEmit` passes (no dangling `t("home")`/`t("progress")` for the `nav` namespace).

**Verification:** One "Dashboard" entry across both nav surfaces in all four languages; active-state highlighting is correct.

---

## Scope Boundaries

In scope: the four files of nav/i18n above, the two page files, and the two inbound-link references — as enumerated in U1–U3.

### Deferred to Follow-Up Work
- **Remove dead i18n keys.** `dashboard.home.tile*` (the three nav-tile strings) and the `dashboard.diagnostics` top `eyebrow`/`title`/`lede` become unused after the merge. Leaving them in all four locales does not break parity; removing them is optional cleanup across four files and is deferred to avoid churn/risk in this change.
- **De-duplicate the diagnostics computation.** `getStudyFocus()` calls `getDiagnostics()` internally while the page also calls `getDiagnostics()` directly, so it runs twice on the merged page. A future optimization could compute diagnostics once (e.g. thread the result through, building on the existing `computeDiagnostics()` helper) and feed both the next-step and analytics needs.
- **Welcoming extras.** `ExamCountdown` ("days to exam") and `ConsistencyStrip` ("this week") are real, non-decorative data widgets from the launchpad that are dropped here to match the chosen "greeting + next step + full analytics" scope. They could later be folded into the greeting header if more welcoming context is wanted.

### Out of scope
- Any change to `/dashboard/today` ("Focus"), `/practice`, `/dashboard/mistakes`, `/classes`.
- Any new analytics, metrics, or visual redesign of the analytics sections themselves.
- Database, migration, env, auth, or CSP changes (none required).

---

## System-Wide Impact

- **Landing experience:** the post-login screen (`/dashboard`) changes from the launchpad to the welcoming Dashboard. Same URL — no redirect on the hot path.
- **Bookmarks:** `/dashboard/diagnostics` now redirects; no 404.
- **Mobile:** the bottom tab bar shows "Dashboard" in place of "Home"; the dead Progress branch is removed.
- **No data layer impact:** same server actions, RLS, and Supabase queries; no migration.

---

## Risks & Dependencies

- **Risk — orphaned i18n references.** Removing `nav.home`/`nav.progress` could break a consumer outside `layout.tsx`. Mitigation: grep `nav.home`/`nav.progress` and `t("home"`/`t("progress"` before removal (known sole consumer is `layout.tsx`); `tsc` + `i18n:check` are the safety net.
- **Risk — double diagnostics query on the landing page.** Mitigation: accepted as a minor, bounded cost (documented in Deferred); both queries already ran pre-merge on separate pages.
- **Risk — active-tab highlighting regressions** when two nav entries shared the `/dashboard` prefix. Mitigation: BottomTabBar/NavPill already use longest-prefix matching; verified by the U3 active-state scenarios.
- **Dependency:** U2 and U3 depend on U1 (the new `/dashboard` must exist before redirecting to it and renaming nav).

---

## Verification Strategy

No test runner is configured (per project conventions). Verify with:
- `npx tsc --noEmit` — green after each unit (catches removed-component imports, dangling i18n keys).
- `npm run build` — green before push.
- `npm run i18n:check` — green (nav `dashboard` added in all four locales; `home`/`progress` removed in all four).
- Manual on the Vercel preview: login lands on the welcoming Dashboard; greeting + next step on top, full analytics below; fresh account shows the empty state; `/dashboard/diagnostics` redirects to `/dashboard`; nav shows one "Dashboard" entry on desktop + mobile; placement flow returns to `/dashboard` with fresh data; spot-check one non-English locale.
