---
title: "refactor: Merge Focus (daily triage) into the Mistakes page, delete Focus"
status: completed
date: 2026-06-26
type: refactor
---

# refactor: Merge Focus (daily triage) into the Mistakes page, delete Focus

## Summary

Fold the **Focus** surface (`/dashboard/today` — the daily-triage "what to do today" checklist) into the **Mistakes** page (`/dashboard/mistakes`), then delete the standalone Focus route and its navigation entry. On the merged page the daily-focus triage renders as a section on top, with the existing Mistakes hub (and its mistakes / drill / papers tabs) untouched below it.

This mirrors the just-shipped Progress→Dashboard merge: a low-risk consolidation that removes a top-level nav surface and rehomes its content. Navigation collapses from five entries to four (Dashboard · Practice · Mistakes · Classes). The old `/dashboard/today` URL redirects to `/dashboard/mistakes` so bookmarks and inbound links keep working.

No database, migration, env, auth, or CSP changes. Pure routing + composition + navigation + i18n.

---

## Problem Frame

Two adjacent top-level surfaces overlap in purpose:

- `/dashboard/today` ("Focus") — the daily triage: a readiness header (readiness %, CEFR level, days-to-exam chips + a "View full plan" link) and a `DailyTriage` checklist (review due mistakes → practise weakest part → complete a paper), driven by `getDailyTriage()`. Falls back to an empty-state card for new users.
- `/dashboard/mistakes` ("Mistakes") — the Mistakes Hub (`DashboardMistakesHub`, a client component with mistakes / drill / papers tabs), driven by `getMistakeLog()` / `getCompletedPapers()` / `getCustomDrillSets()`.

The triage's top action is almost always "review due mistakes", which IS the mistakes flow — so the two belong together. The user wants Focus's content added into Mistakes and the separate Focus surface removed.

---

## Requirements

- **R1.** `/dashboard/mistakes` renders the daily-focus triage (readiness chips + checklist + "View full plan") as a section above the existing Mistakes hub, when the learner has triage data.
- **R2.** The Mistakes hub (`DashboardMistakesHub`) and its tabs/modes/searchParams behavior are unchanged.
- **R3.** `/dashboard/today` redirects to `/dashboard/mistakes` so existing bookmarks/inbound links do not 404.
- **R4.** The "Focus" entry is removed from navigation (desktop NavPill + mobile BottomTabBar); nav becomes Dashboard · Practice · Mistakes · Classes.
- **R5.** Every inbound link to `/dashboard/today` is repointed to `/dashboard/mistakes`.
- **R6.** No regression for English or the other three locales; `npm run i18n:check` stays green.
- **R7.** No behavior change to `/dashboard`, `/practice`, `/classes`, or `/dashboard/plan` (it stays a separate page; only its back-links change).

---

## Key Technical Decisions

- **Mistakes is the host; Focus is a section on top.** The merged page stays fundamentally the Mistakes page — `DashboardMistakesHub` keeps its own per-mode `<h1>`. The prepended triage uses an **h2-level "Today's focus" section heading** (reusing the `dashboard.today` copy) so the page has one clear hierarchy rather than two competing page titles. This was the user's chosen integration style (triage section on top, not a new tab inside the hub), and it leaves the client hub completely untouched (lowest risk).

- **Render the triage section only when `triage.hasData`.** A brand-new user with no history would otherwise stack two empty states (the triage's "no history yet" card and the hub's "no mistakes yet"). Gate the triage section on `triage.hasData`; when false, omit it and let the hub's own empty state carry the page.

- **`/dashboard/today` becomes a thin redirect, not a deletion.** Replace its page body with `redirect("/dashboard/mistakes")` (from `next/navigation`). Keeping the route file means old bookmarks resolve cleanly instead of 404ing — same pattern as the Progress→Dashboard `/dashboard/diagnostics` redirect.

- **Carry the triage faithfully, drop the decorative blob.** Reuse `getDailyTriage()` + the `DailyTriage` component + the readiness `StatChip`s + the "View full plan" link verbatim from the Focus page. Drop the Focus header's `BlobField` so the Mistakes page stays visually consistent (the hub has no such ambience).

- **`/dashboard/plan` stays.** It's reached from the triage's "View full plan" link and is not part of "Focus". Keep the page; only repoint its two back-links from `/dashboard/today` to `/dashboard/mistakes`.

- **No new i18n keys.** The triage section reuses the existing `dashboard.today.*` namespace. The only i18n change is removing `nav.focus` from all four locales (removing one key from all four keeps parity).

- **Minor accepted overlap.** `getDailyTriage()` overlaps with the diagnostics/study computation already used elsewhere; the merged Mistakes page now also calls it. Acceptable (the call already ran on the Focus page); not worth optimizing here.

---

## Implementation Units

### U1. Prepend the daily-focus triage to the Mistakes page

**Goal:** `/dashboard/mistakes` shows the daily-focus triage section above the Mistakes hub. Satisfies R1, R2.

**Requirements:** R1, R2, R7.

**Dependencies:** none.

**Files:**
- `src/app/(app)/dashboard/mistakes/page.tsx` (modify)

**Approach:**
- Add `getDailyTriage()` (from `@/actions/study`) to the page's existing `Promise.all`.
- Above the `<DashboardMistakesHub>`, when `triage.hasData`, render a "Today's focus" section: an h2 heading + the readiness `StatChip`s (readiness %, CEFR level when present, days-to-exam when present) + a "View full plan" link to `/dashboard/plan` + `<DailyTriage data={triage} />`. Reuse the `dashboard.today` translations.
- Carry over the `StatChip` helper from the Focus page (inline it, or lift it into a small shared component — implementer's call; inlining is fine for one consumer).
- Do not wrap it in `BlobField`. Do not modify `DashboardMistakesHub` or its props.
- When `!triage.hasData`, render no triage section (the hub's empty state stands alone).

**Patterns to follow:**
- Triage header + `DailyTriage` + empty-state branch: current `src/app/(app)/dashboard/today/page.tsx`.
- Prepending a server-rendered section above a section-based page: the just-merged `src/app/(app)/dashboard/page.tsx` (Progress→Dashboard).

**Test scenarios:**
- Learner with triage data: the "Today's focus" section (chips + `DailyTriage` checklist + "View full plan") renders above the Mistakes hub; the hub's tabs (mistakes / drill / papers) still work and respect `?mode=` / `?level=` / `?part=` searchParams.
- Learner with no triage data (`triage.hasData === false`): no triage section renders; the Mistakes hub shows its normal empty state (no stacked empty cards).
- Heading order: the "Today's focus" section uses an h2; the hub's `<h1>` remains the page's primary heading.
- `?mode=drill` deep-link still opens the hub in drill mode with the triage section above it.
- Type/build: `npx tsc --noEmit` and `npm run build` pass.

**Verification:** Visiting `/dashboard/mistakes` shows the focus checklist on top and the full mistakes hub below; the hub behaves exactly as before.

---

### U2. Redirect `/dashboard/today` and repoint inbound links

**Goal:** The old Focus URL and every inbound link resolve to the Mistakes page. Satisfies R3, R5.

**Requirements:** R3, R5.

**Dependencies:** U1.

**Files:**
- `src/app/(app)/dashboard/today/page.tsx` (replace body with `redirect("/dashboard/mistakes")`)
- `src/components/dashboard/DoThisNextCard.tsx` (the "Today's focus" button link → `/dashboard/mistakes`)
- `src/components/speaking/InterviewSession.tsx` (post-interview link → `/dashboard/mistakes`)
- `src/app/(app)/dashboard/plan/page.tsx` (both back-links → `/dashboard/mistakes`)

**Approach:**
- Today page: import `redirect` from `next/navigation`; default export calls `redirect("/dashboard/mistakes")`. Remove the now-unused triage imports/fetch from that file.
- `DoThisNextCard`: change the "Today's focus" outline button's `href` from `/dashboard/today` to `/dashboard/mistakes` (keep the `todaysFocus` label — the focus content lives there now).
- `InterviewSession`: change the `/dashboard/today` link to `/dashboard/mistakes`.
- `plan/page.tsx`: change both `/dashboard/today` links to `/dashboard/mistakes`.

**Patterns to follow:** the `redirect()` page in `src/app/(app)/dashboard/diagnostics/page.tsx` (just added).

**Test scenarios:**
- Navigating to `/dashboard/today` lands on `/dashboard/mistakes`.
- The dashboard "Do this next" card's "Today's focus" button opens `/dashboard/mistakes`.
- Finishing a speaking interview links to `/dashboard/mistakes`.
- The `/dashboard/plan` back-links open `/dashboard/mistakes`.
- Grep confirms no remaining runtime `Link`/`href`/`redirect` to `/dashboard/today` outside this redirect file and `docs/`.

**Verification:** No 404 on the old URL; all former Focus entry points reach the merged Mistakes page.

---

### U3. Remove the Focus nav entry

**Goal:** Navigation no longer shows "Focus"; i18n parity preserved. Satisfies R4, R6.

**Requirements:** R4, R6, R7.

**Dependencies:** U1.

**Files:**
- `src/app/(app)/layout.tsx` (drop the `/dashboard/today` nav link)
- `messages/en/nav.json`, `messages/ro/nav.json`, `messages/es/nav.json`, `messages/fr/nav.json` (remove `focus`)
- `src/components/ui/BottomTabBar.tsx` (remove the now-dead `/dashboard/today` icon branch)

**Approach:**
- `navLinks` becomes: `{ /dashboard → t("dashboard") }`, `{ /practice → t("practice") }`, `{ /dashboard/mistakes → t("mistakes") }`, `{ /classes → t("classes") }`.
- Remove `"focus"` from all four `nav.json` files (after confirming `(app)/layout.tsx` is the sole consumer — grep `nav.focus` / `t("focus")`; the BottomTabBar receives already-localized labels via the `links` array, so it needs no key reference).
- BottomTabBar: remove the unreachable `href.startsWith("/dashboard/today")` branch in `iconFor`; the longest-prefix active logic and remaining glyphs are unchanged.

**Patterns to follow:** the nav collapse in the Progress→Dashboard change (`src/app/(app)/layout.tsx`, `nav.json` x4, `BottomTabBar` dead-branch removal).

**Test scenarios:**
- Desktop NavPill and mobile BottomTabBar each show exactly: Dashboard · Practice · Mistakes · Classes.
- On `/dashboard/mistakes`, the Mistakes tab is active.
- `npm run i18n:check` passes (`focus` removed from all four locales — no parity drift).
- `npx tsc --noEmit` passes (no dangling `t("focus")`).

**Verification:** One fewer nav entry across both nav surfaces in all four languages; active-state highlighting correct.

---

## Scope Boundaries

In scope: the files enumerated in U1–U3 — the Mistakes page, the Today redirect, four inbound links, the nav array, the four `nav.json` files, and the bottom tab bar.

### Deferred to Follow-Up Work
- **Remove dead i18n keys.** The `dashboard.today.*` namespace is still used by the prepended triage section, so it stays. If the "Today's focus" button label later feels off pointing at the Mistakes page, relabel `dashboard.home.todaysFocus` — out of scope here.
- **Localize `DashboardMistakesHub`.** The hub renders hardcoded English strings (e.g. "Drill Sets", "Practice similar"); it is not internationalized. Not introduced by this change; a separate i18n task.

### Out of scope
- Any change to `/dashboard`, `/practice`, `/classes`, or the internals of `DashboardMistakesHub`.
- Deleting or restructuring `/dashboard/plan` (it stays; only its back-links change).
- Database, migration, env, auth, or CSP changes (none required).

---

## System-Wide Impact

- **Navigation:** five entries → four; the mobile tab bar loses the Focus tab.
- **Bookmarks:** `/dashboard/today` now redirects; no 404.
- **Entry points:** the dashboard "Do this next" card, the post-interview screen, and the plan page all route to `/dashboard/mistakes`.
- **No data layer impact:** same server actions and queries; no migration.

---

## Risks & Dependencies

- **Risk — double empty state for new users.** Mitigation: gate the triage section on `triage.hasData` (KTD).
- **Risk — orphaned `nav.focus` reference.** Mitigation: grep `nav.focus` / `t("focus")` before removal (known sole consumer is `layout.tsx`); `tsc` + `i18n:check` are the safety net.
- **Risk — two `<h1>`s on the merged page.** Mitigation: the triage section uses an h2; the hub keeps its h1 (KTD).
- **Dependency:** U2 and U3 depend on U1 (the merged target must exist before redirecting to it and removing the nav entry).

---

## Verification Strategy

No test runner is configured (per project conventions). Verify with:
- `npx tsc --noEmit` — green after each unit.
- `npm run build` — green before push.
- `npm run i18n:check` — green (`focus` removed from all four locales).
- Manual on the Vercel preview: `/dashboard/mistakes` shows the focus checklist above the hub; the hub tabs + `?mode=` deep-links still work; a fresh account shows no triage section (hub empty state only); `/dashboard/today` redirects; nav shows four entries on desktop + mobile; the dashboard "Today's focus" button, the post-interview link, and the plan back-links all reach `/dashboard/mistakes`; spot-check one non-English locale.
