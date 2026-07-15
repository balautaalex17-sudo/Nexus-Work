---
status: completed
date: 2026-06-28
slug: top-chrome-mobile-native
title: Remove the install prompt + make the top chrome mobile-native
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
---

# Remove the install prompt + make the top chrome more mobile-native

## Problem frame

Two asks about everything **above** the bottom tab bar:

1. **The PWA install banner is annoying and must go.** `<InstallPrompt />` ("Install Nexas Work" / "Instalează Nexas Work") is mounted in the signed-in shell ([(app)/layout.tsx](<src/app/(app)/layout.tsx>) → `<InstallPrompt />` above `{children}`) and shows a dismissible banner at the top of every app screen. The user wants it **gone entirely** — not just dismissible.
2. **The top chrome should feel more mobile-native.** The top [NavPill.tsx](src/components/ui/NavPill.tsx) is a floating rounded pill (`sticky top-4 z-40`, `bg-white/70 backdrop-blur`) with `pt-[env(safe-area-inset-top)]`, and the shell's main has a fixed `pt-8` ([PaperShell.tsx](src/components/PaperShell.tsx)). On a phone this reads slightly desktop-y: a pill floating 16px below the top edge with a big gap before content, and no press feedback on the brand/gear/logout controls.

## Assumptions (autonomous scope bets — no confirmation taken)

- **A1 — Keep the NavPill's brand identity** (the warm rounded pill), just make it feel native on mobile: slimmer, sitting tighter to the top, with press feedback and correct safe-area. NOT a redesign into a different bar.
- **A2 — Desktop stays byte-identical.** Every change is mobile-gated (`max-md:`/the existing `md:` variants); the NavPill already branches mobile vs desktop, so the desktop floating pill + the desktop top nav links are untouched.
- **A3 — Pure presentation + a deletion.** No route/data/auth change, no new dependency, no migration. The install-prompt removal deletes a component + its mount and nothing else (no env, no SW change — the service worker is unrelated).
- **A4 — Hide-on-scroll is out of scope** (adds scroll-listener JS); the native win here is slimming + tightening + press states, which is enough.

## Scope boundaries (non-goals)

- **Not** the bottom tab bar itself (that's "below"; a separate adjacent polish — see Deferred).
- **Not** the page *content* below the header (covered by the prior whole-site mobile plan).
- **Not** removing PWA installability itself — only the in-app **prompt banner** goes; the manifest + service worker stay so the app is still installable from the browser menu.
- **Not** a desktop change of any kind.

### Deferred to follow-up work

- Bottom tab bar polish (the user mentioned it earlier) — active-tab fill-icon, press state, spacing — a separate small unit, not part of "above the bottom bar."
- A hide-on-scroll top bar (native auto-hide) — needs a scroll listener; revisit if the slim pill still feels heavy.

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| R1 | The install-prompt banner never appears anywhere in the app | U1 |
| R2 | The top NavPill feels native on mobile (slim, tight to top, press feedback, safe-area) | U2 |
| R3 | Content sits comfortably under the slimmer top bar on mobile (no big dead gap, nothing clipped) | U3 |
| R4 | Desktop byte-identical; no new deps/migration/i18n churn; build green | all |

## Key technical decisions

**KTD1 — Remove the install prompt by deleting its mount + component, not by hiding it.** Delete the `import { InstallPrompt }` and the `<InstallPrompt />` mount in [(app)/layout.tsx](<src/app/(app)/layout.tsx>), and delete [src/components/pwa/InstallPrompt.tsx](src/components/pwa/InstallPrompt.tsx). The only mount is the (app) layout (review-confirmed — nothing orphaned), and the manifest + service worker + `ServiceWorkerRegister` are independent so **installability via the browser menu stays** (only the nagging in-app banner is gone). **i18n: LEAVE the `pwa` namespace and its keys.** The review confirmed `pwa` is SHARED with the live `/offline` page (`offlineTitle`/`offlineBody`/`retry`), so it must NOT be deleted or removed from `NAMESPACES`; the 6 now-unused install keys are harmless orphans and removing them is optional churn across 4 locales — leave them so parity stays trivially green. Quick pre-delete check: confirm `InstallPrompt` is flow-layout (not `fixed`/`sticky`) so removal causes no reflow surprise.

**KTD2 — NavPill mobile polish, brand-preserving — slim, don't un-float.** The review corrected the original "tighten the offset" idea: **KEEP `top-4` on mobile** — the 16px floating gap is what makes the pill read as an *intentional* floating pill rather than a broken flush bar, and the existing `pt-[env(safe-area-inset-top)]` already pushes it below the notch. The native win is purely: **slim the vertical padding** (`py-3` → `py-2 md:py-3`) and **add a press state** (`active:scale-[0.98]` + slight opacity) to the brand `<Link>` (which is currently a bare link with NO `:active`), plus the gear (`SettingsNavButton`) and the logout `Button` (add if missing). **Critical desktop-parity note:** the pill's `top-4`/`py-3` are UNPREFIXED base classes (shared by mobile+desktop), so every mobile change must keep an explicit `md:` value equal to today's (e.g. `py-2 md:py-3`), and must NOT touch the `flushTop ? "top-0" : "top-4"` landing branch.

**KTD3 — Tighten the page-top gap on mobile (safe — the pill is sticky, in-flow).** The shell `main` uses `pt-8` ([PaperShell.tsx](src/components/PaperShell.tsx)); on mobile that's a large dead band below the pill. Reduce to `max-md:pt-4` (keep `md:pt-8`). **This cannot clip content:** the NavPill is `sticky` (NOT `fixed`), so it reserves its own flow space and `main` (its sibling) always starts below it at scroll 0 — `pt` is only the gap, not the clearance. Spot-check a few surfaces anyway for any surface-local sticky header.

## Implementation units

### U1. Remove the install prompt entirely (quick win, first)
- **Goal:** The "Install Nexas Work" banner never renders (R1).
- **Files:** `src/app/(app)/layout.tsx` (drop the import + the `<InstallPrompt />` mount), delete `src/components/pwa/InstallPrompt.tsx`; possibly `messages/*/pwa.json` (only if the install strings are now unused), `src/i18n/config.ts` (only if the whole `pwa` namespace becomes empty).
- **Approach:** per KTD1 — grep `InstallPrompt` first to confirm the only mount is the (app) layout; remove import + mount; delete the component. Leave `ServiceWorkerRegister`, `sw.js`, and the manifest untouched. If the `pwa` i18n namespace still has the offline-page strings, keep it; only remove the install-specific keys if they're now unreferenced (grep the keys), keeping all four locales in sync.
- **Patterns to follow:** the existing namespace + mount conventions; the i18n parity discipline (`npm run i18n:check`).
- **Test scenarios:** `Test expectation: none — removal`, plus: load any app screen on a phone → no install banner; `grep InstallPrompt src` returns nothing; the app still builds + the PWA still installs from the browser menu (manifest/SW intact); `npm run i18n:check` green.
- **Verification:** `npx tsc --noEmit` + `npm run build` + `npm run i18n:check` green; no `InstallPrompt` references remain; banner gone on the preview.

### U2. NavPill mobile polish
- **Goal:** The top bar feels native on mobile (R2), desktop unchanged (R4).
- **Files:** `src/components/ui/NavPill.tsx`.
- **Approach:** per KTD2 — mobile-gated: smaller top offset, slimmer padding, press feedback on the brand/gear/logout controls, keep safe-area-inset-top. All via `max-md:`/mobile values; the desktop `md:` branch + the desktop nav-links grid stay byte-identical.
- **Test scenarios:** `Test expectation: none — styling`, plus visual: on a phone the pill sits tight to the top (below the notch), is slimmer, and tapping the brand/gear/logout gives a press cue; desktop NavPill pixel-identical at ≥768px.
- **Verification:** `npx tsc --noEmit` + build green; phone vs desktop spot-check.

### U3. Tighten the page-top gap on mobile
- **Goal:** Content starts higher under the slimmer pill, nothing clipped (R3).
- **Files:** `src/components/PaperShell.tsx` (the `main` top padding).
- **Approach:** per KTD3 — reduce `main` `pt-8` to a smaller mobile value (`max-md:`), keep `md:pt-8`. Verify across a few surfaces (dashboard, practice, settings, learn) that the first element clears the pill and isn't hidden.
- **Test scenarios:** `Test expectation: none — styling`, plus visual: on a phone, the gap between the pill and the first content is comfortable (not a big dead band, not overlapping); desktop spacing unchanged.
- **Verification:** build green; phone spot-check of 3-4 surfaces.

## Sequencing & dependencies

U1 first (the annoying banner — ship it immediately). Then U2 (NavPill) → U3 (page-top gap, which depends on U2's slimmer pill height to tune the value). Commit per unit; build + `i18n:check` green before push.

## Risks & dependencies

- **Removing the install prompt shouldn't break installability** — mitigated by leaving the manifest + SW + `ServiceWorkerRegister` intact (KTD1); only the banner UI is deleted.
- **Orphaned i18n keys** — grep the install keys; remove only if unused, keeping all four locales in sync (parity check).
- **Tightening the top gap could clip a surface's first element under the pill** — verify across several surfaces at phone widths (U3).
- **Desktop regression** — every chrome change is mobile-gated; the NavPill already branches mobile/desktop so the desktop pill is untouched.

## Deferred to implementation

- Exact mobile values for the NavPill top offset / padding and the `main` top padding — tuned on the preview.
- Whether the `pwa` i18n namespace is fully removable or only the install keys (depends on whether the offline-page strings still live there).
