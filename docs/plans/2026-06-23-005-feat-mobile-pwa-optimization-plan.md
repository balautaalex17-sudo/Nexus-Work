---
title: "feat: Mobile optimization + installable PWA"
type: feat
status: completed
date: 2026-06-23
plan_depth: deep
---

# feat: Mobile optimization + installable PWA

## Summary

Make Nexus Work first-class on phones and installable as a PWA, reusing 100% of the
existing Next.js 15 / server-action architecture and the same Vercel preview deploy.
Two halves: (1) a **mobile-optimization sweep** across the whole app, sequenced by demo
importance (foundation → core learner flow → secondary surfaces), and (2) a **PWA layer**
(web app manifest, icons, theme color, service worker, offline fallback, install prompt)
so the jury can "Add to Home Screen" live.

The app is already partway responsive: the nav has a working mobile hamburger
([NavPill.tsx](../../src/components/ui/NavPill.tsx)), most layout classes clamp to
`min(…, calc(100vw - 32px))`, the reading two-column layout collapses at 980px, several
tables already use `overflow-x-auto`, and the diagnostics charts are `viewBox`-responsive.
So this is a **finish-and-harden** job, not a greenfield mobile build. The net-new work is
the PWA infrastructure (zero today), a viewport / safe-area / touch-target foundation
(missing today), responsive typography for the oversized heading tokens, and a
verify-then-fix pass over the heavy interactive surfaces (exercise renderers, audio player,
speaking mic flow, diagnostics, mock runner, print).

---

## Problem Frame

The product is currently designed and verified against a desktop browser on a Vercel
preview. On a phone several things are merely "not broken" rather than "good":

- **No PWA at all.** No `manifest`, no icons, no service worker, no install path, no
  `theme-color`. The app cannot be installed or themed, and cold repeat-loads pay full
  network cost.
- **No explicit viewport / safe-area handling.** There is no `viewport` export, no
  `viewport-fit=cover`, and zero `env(safe-area-inset-*)` usage anywhere in the codebase
  ([grep confirmed](../../src/app/globals.css)). On notched iOS in standalone mode, content
  slides under the status bar and home indicator.
- **Sub-44px touch targets.** The audio player buttons are 38px, its seek/volume sliders
  are 4px tall, the option radios are 18px, and the `sm` Button is 40px. These are hard to
  hit reliably with a thumb.
- **Oversized heading tokens.** `--text-3xl/4xl/5xl` (2.6 / 3.4 / 4.2rem) are fixed; the
  marketing landing and `h1`s can overflow or dominate a 360px screen.
- **Heavy surfaces unverified on touch.** The speaking mic flow (getUserMedia + VAD +
  MediaRecorder), the listening audio player, diagnostics, the mock runner, and print
  preview have never been checked at phone widths or against iOS Safari quirks.

The goal: a learner (and a jury member) can open the Vercel preview on a phone, use every
feature comfortably with a thumb, and install the app to their home screen.

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | Every primary surface is usable and legible at 360px / 390px / 414px widths with no horizontal overflow and no clipped controls. |
| R2 | Interactive controls meet a ≥44px touch-target minimum (or have an equivalently large hit area), with visible `:active` feedback (not hover-only). |
| R3 | Safe-area insets are respected in standalone/notched contexts (sticky nav, footer, any fixed/bottom controls); `viewport-fit=cover` is set. |
| R4 | The app is an installable PWA: valid manifest, icon set (incl. maskable + apple-touch), `theme-color`, `display: standalone`, and it passes a Lighthouse installability audit. |
| R5 | A service worker caches the app shell and static assets and serves an offline fallback page, while **never** caching auth, Supabase data, AI generation, server-action POSTs, or audio media. |
| R6 | An install affordance is offered: a capture of `beforeinstallprompt` (Android/Chrome) and a one-time "Add to Home Screen" instruction sheet on iOS (which has no such event). |
| R7 | The core learner flow (auth → dashboard → practice selector → take exercise → audio → speaking) works end-to-end on a real phone, including the iOS audio-recording path. |
| R8 | No regression on desktop: every change is additive or breakpoint-gated; desktop rendering is byte-equivalent at ≥1024px. |
| R9 | Any new user-facing string (install button, offline page, iOS instructions) ships in all four locales (en/ro/es/fr) and passes `npm run i18n:check`. |
| R10 | `npm run build` and `npx tsc --noEmit` stay green; the Vercel preview builds and the PWA installs from it. |

---

## Scope Boundaries

**In scope**
- Whole-app responsive optimization, sequenced by demo importance.
- Touch-target, safe-area, and responsive-type foundation.
- Full PWA layer: manifest, icons, theme, service worker, offline page, install prompt.
- Verification + targeted fixes for the heavy interactive surfaces.

### Deferred to Follow-Up Work
- **Capacitor / native wrapper** (`.apk` / `.ipa`). The PWA work is its prerequisite, so
  nothing here is wasted if it is added later.
- **Web Push notifications.** The service worker is structured to allow it, but push
  (VAPID keys, subscription storage, a notifications UX) is its own feature.
- **Full offline app.** The app is auth-gated and AI-driven; offline is limited to a
  cached shell + a graceful offline fallback page, not offline exercise-taking or grading.
- **Background sync / offline answer queueing.**
- **Per-surface bespoke mobile redesigns.** This plan makes surfaces work well on mobile;
  it does not reimagine their information architecture.

### Out of scope
- Changing the design language, color system, or fonts.
- Any change to the generation, scoring, grading, audio, or exam-content pipelines.
- Changing auth, RLS, or the middleware gate.

---

## Key Technical Decisions

**KTD1 — Responsive web + PWA, not native.** Confirmed with the user. Reuses the entire
server-action architecture and the same Vercel preview URL; no native build/signing on the
InfoEducație timeline. Capacitor is deferred (and the PWA is its prerequisite anyway).

**KTD2 — Hand-rolled PWA, no `next-pwa` dependency.** Use Next's native primitives —
`app/manifest.ts` (typed `MetadataRoute.Manifest`), the root-layout `viewport` /
`appleWebApp` metadata, a static `public/sw.js`, and a tiny client component to register
it. This matches the project's "don't add heavy deps / don't overengineer" ethos and avoids
known `next-pwa` friction with the App Router and Turbopack. Authoritative reference: the
official Next.js PWA guide (see Sources).

**KTD3 — Service worker strategy is deploy-safe by construction.** Navigations are
**network-first with an offline fallback** (never cache-first for HTML), static assets
(`/_next/static/*`, icons, fonts) are **cache-first** under a **versioned cache name**, and
a hardcoded **bypass list** forces network-only (never cache) for: `*.supabase.co`,
`openrouter.ai`, all `/auth/*`, every non-GET request (server actions are POSTs), and audio
media. This avoids the classic PWA footguns of a stuck deploy and stale/leaked auth data.
`skipWaiting` + `clients.claim` are used so a new SW activates promptly, but because HTML is
network-first, an updated deploy is never blocked by the SW.

**KTD4 — Mobile-first, additive, breakpoint-gated changes (R8).** Changes either add new
CSS that only fires below a breakpoint, bump a shared token in a way that is visually inert
on desktop, or touch new files (PWA). Desktop output stays equivalent. Tailwind's existing
breakpoints (`sm`/`md`/`lg`) and the existing `globals.css` `@media (max-width: 980px/720px)`
blocks are the extension points — no new breakpoint system.

**KTD5 — iOS audio recording already flows adaptively; harden, don't rewrite.**
[Speaking.tsx](../../src/components/exercises/Speaking.tsx) and
[useSingleRecording.ts](../../src/components/speaking/useSingleRecording.ts) already read
`recorder.mimeType` after construction and pass the **actual** mime to the server, which
forwards it to Azure ([stt.ts](../../src/lib/azure/stt.ts),
[pronunciation.ts](../../src/lib/azure/pronunciation.ts)). So on iOS the produced
`audio/mp4` already reaches Azure. The work is to (a) **prefer** a known-good mime via
`MediaRecorder.isTypeSupported` when constructing the recorder, (b) verify the iOS mp4 path
against Azure on a real device, and (c) confirm the existing graceful-degrade-to-fewer-
criteria path covers an Azure rejection. No pipeline rewrite.

**KTD6 — Reuse the existing `overflow-x-auto` / `viewBox` patterns for data display.**
Tables and charts already have the right primitives in places
([CompletedPapersTable.tsx](../../src/components/diagnostics/CompletedPapersTable.tsx),
[Chart.tsx](../../src/components/exercises/Chart.tsx),
[ProgressChart.tsx](../../src/components/diagnostics/ProgressChart.tsx)). The diagnostics
unit extends that pattern to any table/chart still missing it and adds `min-width` where a
table currently squishes instead of scrolls — it does not invent a new responsive-table
abstraction.

**KTD7 — No CSP change required, but verify.** The service worker and manifest are
same-origin, so `default-src 'self'` covers them (`worker-src` falls back to `script-src
'self'`, `manifest-src` falls back to `default-src 'self'`). The plan verifies registration
under the live CSP in [next.config.js](../../next.config.js) and only adds explicit
`worker-src 'self'` / `manifest-src 'self'` directives if a browser blocks anything.

---

## High-Level Technical Design

### Phase dependency graph

```mermaid
flowchart TD
    subgraph A["Phase A — Foundation"]
        U1[U1 Viewport / safe-area / dvh / input-zoom]
        U2[U2 Touch targets + tap feedback + type tokens]
    end
    subgraph B["Phase B — Core learner flow"]
        U3[U3 Dashboard + practice selector + nav]
        U4[U4 Exercise renderers]
        U5[U5 Listening audio player]
        U6[U6 Speaking live flow]
    end
    subgraph C["Phase C — Secondary surfaces"]
        U7[U7 Diagnostics + data display]
        U8[U8 Mock runner + placement + builder]
        U9[U9 Settings + auth + print]
    end
    subgraph D["Phase D — PWA layer"]
        U10[U10 Manifest + icons + install]
        U11[U11 Service worker + offline]
    end
    U1 --> U2 --> U3 --> U4 --> U5 --> U6
    U2 --> U7 & U8 & U9
    U1 --> U10 --> U11
```

Phases A→B→C are the optimization sweep; Phase D (PWA) depends only on the Phase A
foundation and can proceed in parallel with B/C after U2 lands. Within a phase, units are
mostly independent except where arrowed.

### Service worker fetch strategy (KTD3)

```mermaid
flowchart TD
    REQ[fetch event] --> M{method GET?}
    M -- no --> NET[network only — never cache]
    M -- yes --> BYPASS{host/path on bypass list?\nsupabase / openrouter / /auth / audio media}
    BYPASS -- yes --> NET
    BYPASS -- no --> NAV{navigation request?\nmode = navigate}
    NAV -- yes --> NF[network-first]
    NF -- ok --> RET[return + optionally update shell cache]
    NF -- offline --> OFF[return cached /offline page]
    NAV -- no --> STATIC{/_next/static, icon, font?}
    STATIC -- yes --> CF[cache-first, versioned cache]
    STATIC -- no --> NET
```

This is directional guidance for the SW logic, not implementation specification — the
bypass list and cache name are defined in U11.

---

## Output Structure

New files introduced by the PWA layer (Phase D):

```
src/
├── app/
│   ├── manifest.ts                      # MetadataRoute.Manifest (U10)
│   ├── icon.png                         # auto-injected favicon/icon (U10)
│   ├── apple-icon.png                   # auto-injected apple-touch-icon (U10)
│   └── offline/
│       └── page.tsx                     # offline fallback page (U11)
├── components/
│   └── pwa/
│       ├── ServiceWorkerRegister.tsx    # client; registers /sw.js (U11)
│       └── InstallPrompt.tsx            # beforeinstallprompt + iOS sheet (U10)
public/
├── sw.js                                # static service worker (U11)
└── icons/
    ├── icon-192.png                     # (U10)
    ├── icon-512.png                     # (U10)
    └── maskable-512.png                 # (U10)
```

Per-unit `**Files:**` remain authoritative; the implementer may adjust the layout if a
better one emerges.

---

## Implementation Units

### Phase A — Mobile foundation

### U1. Viewport, safe-area, theme, and iOS input-zoom foundation

**Goal:** Establish the document-level mobile contract every other unit relies on.

**Requirements:** R1, R3, R8.

**Dependencies:** none.

**Files:**
- `src/app/layout.tsx` — add a typed `export const viewport: Viewport` (`width:
  "device-width"`, `initialScale: 1`, `viewportFit: "cover"`, `themeColor` matching
  `--background` light value) and `appleWebApp` in `metadata` (`capable: true`,
  `statusBarStyle`, `title`).
- `src/app/globals.css` — add `env(safe-area-inset-*)` padding to the sticky nav container
  and footer; swap `min-height: 100vh` → `100dvh` on `.app-page`/`.paper-page`; ensure form
  inputs are ≥16px to prevent iOS focus-zoom (audit `.answer-input`, `.answer-select`,
  `.auth-input`).
- `src/components/PaperShell.tsx` / `src/components/ui/NavPill.tsx` — apply
  `pt-[env(safe-area-inset-top)]` to the sticky nav wrapper so the pill clears the notch.

**Approach:** Next 15 injects a default viewport meta, but not `viewport-fit=cover`,
`theme-color`, or apple PWA meta — add them via the metadata API (no raw `<meta>` tags).
Safe-area padding is applied at the shell/footer level so it cascades; avoid sprinkling
`env()` per component. `100dvh` fixes the iOS dynamic-toolbar overflow.

**Patterns to follow:** the existing metadata export in
[layout.tsx](../../src/app/layout.tsx); existing `clamp()`/`min()` usage in globals.css.

**Test scenarios:**
- Covers R3. In iOS Safari device emulation at 390px with a simulated notch, the nav pill
  and first content row are fully below the status bar; the footer clears the home
  indicator.
- Covers R1. At 360px, no element causes horizontal scroll on the dashboard or a practice
  page (DevTools "no overflow" check).
- iOS focus-zoom: tapping a text input does not trigger the browser zoom (all focusable
  inputs computed font-size ≥16px).
- Covers R8. At 1280px the rendered output is unchanged from `main` (visual diff /
  side-by-side).

**Verification:** Build green; manual emulation at 360/390/414; real iOS device on the
preview shows no notch overlap.

---

### U2. Touch targets, tap feedback, and responsive typography tokens

**Goal:** Make shared interactive primitives thumb-friendly and stop oversized headings
from dominating small screens.

**Requirements:** R1, R2, R8.

**Dependencies:** U1.

**Files:**
- `src/app/globals.css` — bump `.audio-player__btn` 38→44px; thicken `.audio-player__bar`
  / `.audio-player__vol` hit area (taller track / larger thumb via `accent-color` track +
  padding, keep visual slimness via a transparent expanded hit zone); enlarge
  `.option-radio` tap area (keep 18px visual, add padding/`::before` hit area or rely on the
  full `.reading-option` row already being the label); add `:active` states where only
  `:hover` exists (`.submit-btn`, `.begin-button`, `.reading-option`); wrap the
  `--text-3xl/4xl/5xl` tokens (and any heading that reads them) in `clamp()` so they scale
  down on small viewports.
- `src/components/ui/Button.tsx` — bump `sm` from `h-10` (40px) to `h-11` (44px); confirm
  `default`/`lg` already ≥44px (they are: 48 / 56).

**Approach:** Prefer expanding hit areas over enlarging visuals so the desk design is
preserved (R8). Replace hover-only affordances with hover **and** active feedback, since
touch has no hover. The heading-token `clamp()` change is visually inert at desktop sizes
(upper clamp bound = current value) and only compresses below ~640px.

**Patterns to follow:** the existing `active:scale-[0.97]` in
[Button.tsx](../../src/components/ui/Button.tsx); existing `clamp()` in globals.css.

**Test scenarios:**
- Covers R2. Every audio control, the nav hamburger, and the `sm` Button measure ≥44px in
  the DevTools box model on a 390px viewport.
- Covers R2. Tapping a reading option / submit button shows visible press feedback on a
  touch device (no reliance on hover).
- Covers R1. The landing-page `h1` and dashboard `h1` fit within 360px width without
  overflow or awkward single-word wrapping.
- Covers R8. Headings at ≥1024px render at their current sizes (clamp upper bound holds).

**Verification:** Build green; tap-target audit at 390px; landing + dashboard headings
legible at 360px and unchanged at desktop.

---

### Phase B — Core learner flow (highest demo priority)

### U3. Dashboard launchpad, practice selector, and nav polish

**Goal:** The first two screens a learner/jury sees stack cleanly and tap well on a phone.

**Requirements:** R1, R2, R8.

**Dependencies:** U2.

**Files:**
- `src/app/(app)/dashboard/page.tsx` — verify the launchpad next-action card + 3 nav tiles
  stack to a single column on mobile.
- `src/components/PracticeSelectorForm.tsx` — exam/part grids → single column; the part
  badge (`label.replace("Part ", "")`) and option rows tap-sized; the "Speaking lab" and
  family tabs wrap.
- `src/components/ui/NavPill.tsx` — confirm the hamburger menu, the email pill (`hidden
  lg:inline`), and the logout slot behave at 360px (already mostly handled; tighten spacing
  if cramped).

**Approach:** Mostly Tailwind breakpoint adjustments (`grid-cols-1 sm:grid-cols-2 …`).
Reuse the existing mobile menu in NavPill; do not rebuild nav.

**Patterns to follow:** existing `sm:`/`md:` grids in
[dashboard/diagnostics/page.tsx](../../src/app/(app)/dashboard/diagnostics/page.tsx).

**Test scenarios:**
- Covers R1. At 360px the dashboard tiles and next-action card are single-column with no
  overflow.
- Covers R1. The practice selector exam list and part list are single-column and each row's
  tap target is full-width.
- Covers R2. The selector's primary CTA and the nav hamburger are easily tappable.
- Covers R8. Desktop multi-column layout unchanged at ≥1024px.

**Verification:** Emulation at 360/390; real-device tap-through dashboard → selector →
start a practice.

---

### U4. Exercise renderers — responsive pass

**Goal:** All exercise types render and answer cleanly on a phone.

**Requirements:** R1, R2, R7, R8.

**Dependencies:** U2.

**Files (verify each; fix where it breaks at ≤414px):**
- `src/components/ExerciseRenderer.tsx` (dispatch — no change expected) and the shared
  `src/components/exercises/ExerciseHeader.tsx`.
- Reading / UoE family: `ReadingMultipleChoice`, `GappedText.tsx`, `MultipleMatching.tsx`,
  `MultipleChoiceCloze`, the word-formation rows (CSS already collapses at 720px), and the
  open-cloze inline gap blanks (`.inline-gap-blank`).
- `src/components/exercises/Chart.tsx` (IELTS chart — already `viewBox` + `overflow-x-auto`;
  verify legend/labels readable).
- The integrated-task `IntegratedSourcePanel` (TOEFL — passage + lecture player stack).
- `src/components/exercises/Writing.tsx` / `WritingBrief.tsx` (textarea full-width, char
  count visible).
- `src/app/globals.css` — the `.reading-layout` already collapses at 980px; add any missing
  single-column fallbacks discovered for the multi-matching / gapped grids.

**Approach:** This is a verify-then-patch unit. The reading two-column already collapses;
the likely fixes are: multi-column option grids → single column, the
`.reading-question-title` 2-col label not wrapping awkwardly, and ensuring gap inputs /
selects are tap-sized (depends on U2 tokens). No renderer logic changes.

**Patterns to follow:** the `@media (max-width: 980px)` collapse in globals.css; the
`.reading-question-title--plain` block-display fix already in globals.css.

**Test scenarios:**
- Covers R1, R7. Each renderer at 390px: passage, options, and inputs are single-column, no
  horizontal overflow, gap markers and inputs visible and tappable.
- Covers R7. Open-cloze / key-word-transformation inputs accept typing without the layout
  jumping; the iOS keyboard does not zoom the viewport (depends on U1 ≥16px inputs).
- The IELTS chart and TOEFL integrated passage+lecture panel fit and the lecture player is
  reachable.
- Covers R8. Desktop two-column reading and side-by-side layouts unchanged at ≥1024px.

**Verification:** Generate one exercise per family on the preview from a phone (or
emulation) and answer it end-to-end; build green.

---

### U5. Listening audio player — touch pass

**Goal:** The seekable `SequencePlayer` is comfortable to operate with a thumb.

**Requirements:** R1, R2, R7.

**Dependencies:** U2.

**Files:**
- `src/components/exercises/listeningAudio.tsx` (`SequencePlayer`, `AudioStatusNotice`) —
  ensure play/pause, the seek bar, volume, speed, and "replay 5s" controls wrap and are
  tap-sized; verify the `flex-wrap` row doesn't crowd at 360px.
- `src/app/globals.css` — `.audio-player*` classes (hit areas already bumped in U2; verify
  the wrapped two-row layout looks intentional on mobile).

**Approach:** The player already uses `flex-wrap` + `touch-action: manipulation` and is
served from a stable CDN URL (no blob/data URL issues). The work is sizing + layout at
narrow widths; consider hiding the volume slider on very narrow screens (volume is rarely
adjusted on a phone with hardware buttons) behind a small breakpoint if it crowds.

**Patterns to follow:** the existing `.audio-player` flex-wrap styles in globals.css.

**Test scenarios:**
- Covers R2. At 360px, play/pause, seek thumb, speed, and replay are each ≥44px-tappable;
  the seek bar is draggable with a thumb.
- Covers R7. Scrubbing seeks correctly across the per-block timeline on a touch device;
  playback continues across block boundaries.
- The player wraps to a tidy two-row layout at 360px rather than overflowing.
- Covers R1. No horizontal overflow within the exercise card.

**Verification:** Real-device playback + scrub on a listening exercise from the preview.

---

### U6. Speaking live flow — mobile and iOS hardening

**Goal:** The continuous-recording speaking simulator works on a phone, including iOS
Safari, with the right mic permission UX.

**Requirements:** R2, R7.

**Dependencies:** U2.

**Files:**
- `src/components/exercises/Speaking.tsx` — when constructing the recorder, prefer a
  supported mime via `MediaRecorder.isTypeSupported` (try `audio/mp4` then `audio/webm`),
  but keep reading `recorder.mimeType` for the actual value; verify the cue-card panel
  (IELTS/DELE/DELF long turn), the photo panel (Part 2), and the "Done speaking" / "End
  conversation" buttons are reachable and tap-sized on a phone.
- `src/components/speaking/useSingleRecording.ts` — same `isTypeSupported` preference for
  the stress/shadowing drills.
- `src/components/speaking/*` (StressDrill, ShadowingLoop, fluency/heatmap panels) — verify
  controls and the result heatmap fit at ≤414px.
- (No server change expected — [stt.ts](../../src/lib/azure/stt.ts) /
  [pronunciation.ts](../../src/lib/azure/pronunciation.ts) already accept a passed mime.)

**Approach:** Per KTD5, the mime already flows adaptively end-to-end; this unit prefers a
known-good container, then **verifies the iOS path on a real device** and confirms the
existing graceful degrade (fewer grading criteria) covers an Azure rejection of iOS audio.
Mic permission already works (Permissions-Policy `microphone=(self)` is set in
[next.config.js](../../next.config.js)); verify the prompt fires inside the Start-click
gesture on mobile and that iOS ≥16.4 grants mic in an installed PWA (document the floor).

**Patterns to follow:** the existing `recorder.mimeType` read in Speaking.tsx; the
documented graceful-degrade speaking grade path.

**Test scenarios:**
- Covers R7. On a real Android phone, a full speaking turn records, uploads, and grades;
  the examiner audio plays back (autoplay after the gesture).
- Covers R7. On a real iPhone (Safari), the recorder produces `audio/mp4`, it reaches
  Azure, and grading either succeeds or degrades cleanly to the transcript/Gemini band with
  no crash and a visible result.
- Covers R2. "Done speaking", "End conversation", the cue-card, and the photo panel are all
  tap-reachable at 390px.
- The mic permission prompt appears on the first Start tap (gesture-activated) on mobile.

**Verification:** Live mic test on the preview from both an Android and an iOS device;
build green. (Marked RUNTIME-UNVERIFIED until the device test, consistent with the prior
speaking work.)

---

### Phase C — Secondary surfaces

### U7. Diagnostics and data display — responsive

**Goal:** Charts, score reports, and tables read well on a phone.

**Requirements:** R1, R8.

**Dependencies:** U2.

**Files:**
- `src/components/diagnostics/ProgressChart.tsx` (already `viewBox`; verify labels don't
  collide at narrow widths), `ScoreReport.tsx`, `SkillBreakdown.tsx`, `ReadinessPanel.tsx`,
  `StatCards.tsx`, `CompletedPapersTable.tsx` (already `overflow-x-auto`).
- `src/components/diagnostics/PacingPanel.tsx`.
- `src/app/(app)/dashboard/diagnostics/page.tsx` — stat-card grid → single/2-col on mobile.
- Any remaining `.paper-table` without a scroll wrapper → add `overflow-x-auto` + a
  `min-width` so it scrolls instead of squishing (KTD6).

**Approach:** Extend the existing `overflow-x-auto` / `viewBox` patterns; stack stat cards;
ensure the readiness formula string and skill bars wrap. No new chart library.

**Patterns to follow:** [CompletedPapersTable.tsx](../../src/components/diagnostics/CompletedPapersTable.tsx)
`overflow-x-auto`; [Chart.tsx](../../src/components/exercises/Chart.tsx) `viewBox` + wrapper.

**Test scenarios:**
- Covers R1. At 390px, the progress chart, skill breakdown, and readiness panel fit with no
  overflow; chart axis labels remain legible.
- Covers R1. The completed-papers table scrolls horizontally (or stacks) rather than
  overflowing the viewport.
- Stat cards are single- or two-column on mobile, not a cramped four-up.
- Covers R8. Desktop diagnostics layout unchanged at ≥1024px.

**Verification:** Emulation at 360/390 over the diagnostics page with seeded history.

---

### U8. Mock runner, placement, and custom builder — responsive

**Goal:** Timed multi-part flows and form-heavy builders work on a phone.

**Requirements:** R1, R2, R8.

**Dependencies:** U2, U4 (mock reuses the exercise renderers).

**Files:**
- `src/components/mock/MockRunner.tsx` — the per-paper timer header sticks and stays
  visible; the part-to-part navigation is tap-sized; the runner reuses U4-fixed renderers.
- `src/components/mock/MockPicker.tsx`, `src/components/mock/CustomTestBuilder.tsx` — pickers
  and the builder form controls (checkboxes, selects) stack and tap well.
- `src/components/placement/PlacementRunner.tsx` — single-submit MCQ layout on mobile.

**Approach:** The timer header is the main mobile concern (it must remain visible without
eating the viewport); make it compact and `sticky` with safe-area awareness. Builder forms
become single-column.

**Patterns to follow:** existing `sm:`/`md:` usage in
[MockRunner.tsx](../../src/components/mock/MockRunner.tsx) /
[CustomTestBuilder.tsx](../../src/components/mock/CustomTestBuilder.tsx).

**Test scenarios:**
- Covers R1. At 390px the mock runner shows the timer + current part with no overflow; the
  timer stays visible while scrolling a long reading paper.
- Covers R2. Next/submit/part-navigation controls are tap-sized.
- The custom builder and placement forms are single-column and submittable on a phone.
- Covers R8. Desktop unchanged at ≥1024px.

**Verification:** Run one mock paper + the placement test on the preview from a phone.

---

### U9. Settings, account, auth, and print preview — responsive

**Goal:** Account/auth forms and the printable worksheet read well on a phone.

**Requirements:** R1, R8, R9 (settings hosts the install button if placed there).

**Dependencies:** U2.

**Files:**
- `src/components/SettingsForm.tsx`, `src/components/AccountSecurity.tsx`,
  `src/components/AuthForm.tsx` — full-width inputs (already `auth-input`), language selects
  usable, sections stack.
- `src/app/(auth)/login`, `signup`, `reset-password` pages — already use breakpoints;
  verify centering at 360px.
- `src/components/print/PrintableTest.tsx` + the `.print-*` styles in globals.css — the
  print **preview** is readable on a phone; collapse `.print-key-list { columns: 2 }` → 1
  column on narrow screens; the print toolbar (`.print-toolbar`) wraps and the "Print /
  Save as PDF" button is tappable.

**Approach:** Mostly width/stacking. The print sheet already has a `@media print` block;
add a `@media (max-width: 640px)` screen rule so the on-screen preview (the toolbar +
two-column answer key) is phone-friendly without touching the print output.

**Patterns to follow:** the existing `.print-*` and `@media print` rules in globals.css.

**Test scenarios:**
- Covers R1. At 360px, settings/account/auth forms are single-column, inputs full-width,
  selects operable.
- Covers R1. The print preview answer key is single-column on mobile; the toolbar wraps and
  its button is tappable; the printed (Save-as-PDF) output is unchanged.
- Covers R8. Desktop forms and print output unchanged.

**Verification:** Emulation over settings/auth/print; one Save-as-PDF from desktop confirms
no print regression.

---

### Phase D — PWA layer

### U10. Web app manifest, icons, theme, and install affordance

**Goal:** The app is installable and themed, with an explicit install path on both
Android and iOS.

**Requirements:** R4, R6, R9, R10.

**Dependencies:** U1 (viewport/theme meta).

**Files:**
- `src/app/manifest.ts` — typed `MetadataRoute.Manifest`: `name`, `short_name`,
  `start_url: "/dashboard"`, `display: "standalone"`, `background_color`, `theme_color`,
  `icons` (192, 512, maskable-512), optional `shortcuts` (Practice, Diagnostics), `lang`,
  `dir`.
- `src/app/icon.png`, `src/app/apple-icon.png` — Next auto-injects favicon + apple-touch
  tags from these.
- `public/icons/icon-192.png`, `icon-512.png`, `maskable-512.png` — referenced by the
  manifest (generated from the existing `LogoMark` / brand asset).
- `src/components/pwa/InstallPrompt.tsx` (client) — capture `beforeinstallprompt`
  (Android/Chrome), store it, show a subtle "Install app" button; on iOS (no event, detect
  via UA + standalone check) show a one-time "Share → Add to Home Screen" instruction sheet.
- Mount `InstallPrompt` in the `(app)` shell or Settings; add i18n keys.
- `messages/<locale>/*.json` (en/ro/es/fr) — keys for the install button + iOS instructions
  (R9).

**Approach:** Use Next's native manifest + icon conventions (KTD2). The install button is
unobtrusive (it must not block the jury demo) and self-hides once `appinstalled` fires or
when already in standalone mode. iOS gets explicit instructions because Safari has no
`beforeinstallprompt`.

**Patterns to follow:** the i18n catalog split + `npm run i18n:check` parity guard; the
existing metadata API usage in [layout.tsx](../../src/app/layout.tsx).

**Test scenarios:**
- Covers R4. Lighthouse → Installability audit passes (manifest valid, icons present,
  `theme_color`, `display: standalone`).
- Covers R6. On Android Chrome, the "Install app" button appears (after
  `beforeinstallprompt`) and installing adds the app to the home screen with the right icon
  and theme color.
- Covers R6. On iOS Safari, the instruction sheet explains Add to Home Screen; after
  installing, the icon and `apple-icon` are correct and the status bar style matches.
- The install affordance hides when already installed / running standalone.
- Covers R9. `npm run i18n:check` passes with the new keys in all four locales.

**Verification:** Lighthouse PWA audit on the preview; real install on Android + iOS;
i18n parity green.

---

### U11. Service worker, offline fallback, and registration

**Goal:** Cache the app shell and static assets, serve an offline page, and never cache
auth/data/AI/audio.

**Requirements:** R5, R8, R10, KTD3, KTD7.

**Dependencies:** U10 (manifest/icons to precache), U1.

**Files:**
- `public/sw.js` — static service worker implementing KTD3: versioned cache name; precache
  the shell (`/dashboard` HTML is network-first, so precache `/offline`, the icons, and the
  app CSS/JS via runtime caching); `install` precaches `/offline` + icons; `fetch` routes
  per the KTD3 strategy diagram; `activate` clears old caches; `skipWaiting` +
  `clients.claim`. Hardcoded bypass list: `*.supabase.co`, `openrouter.ai`, `/auth/`, any
  non-GET, and audio media URLs.
- `src/app/offline/page.tsx` — minimal offline fallback (brand + "You're offline" copy +
  retry); chrome-free or within a light shell; i18n keys (R9).
- `src/components/pwa/ServiceWorkerRegister.tsx` (client) — registers `/sw.js` on load
  (guarded by `"serviceWorker" in navigator`), in production only; mounted in
  `src/app/layout.tsx`.
- `messages/<locale>/*.json` — offline page strings (R9).
- (Verify, don't pre-change) `next.config.js` CSP — confirm SW registers; add explicit
  `worker-src 'self'` / `manifest-src 'self'` only if blocked (KTD7).

**Approach:** Network-first for HTML guarantees deploys are never stuck behind a stale SW
(KTD3). The bypass list keeps auth/data/AI correct and prevents caching personal or
sensitive responses. Register only in production so `next dev` HMR is unaffected.

**Patterns to follow:** the official Next.js PWA service-worker pattern (see Sources); the
existing CSP structure in [next.config.js](../../next.config.js).

**Test scenarios:**
- Covers R5. With the SW active, a second visit to `/dashboard` serves static assets from
  cache (DevTools → Network → "from ServiceWorker") while the HTML is fetched fresh.
- Covers R5. Going offline and navigating shows `/offline`, not a browser error; coming
  back online restores normal navigation.
- Covers R5 (security). Requests to `*.supabase.co`, `openrouter.ai`, `/auth/*`, and audio
  media are **never** served from cache (verify they bypass under offline → they fail rather
  than returning stale auth/data).
- Covers R8/R10. A new deploy is picked up on next navigation (HTML network-first); the SW
  does not pin an old build. `npm run build` green; the SW registers under the live CSP.
- Covers R9. `npm run i18n:check` passes with the offline-page keys.

**Verification:** DevTools Application → Service Workers (activated); offline navigation
test; deploy-freshness test (push a trivial change, confirm it appears after one nav);
Lighthouse PWA audit fully green.

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| iOS Safari records `audio/mp4`, Azure short-audio STT may reject it | Medium | Medium (speaking grading) | Mime already flows adaptively (KTD5); prefer `isTypeSupported`; verify on a real iPhone; existing graceful degrade covers rejection. Mark RUNTIME-UNVERIFIED until device-tested. |
| Service worker pins a stale build (classic PWA footgun) | Medium | High | KTD3: HTML is **network-first**, versioned cache, `activate` purges old caches, `skipWaiting`+`clients.claim`. HTML is never cache-first. |
| SW caches auth/personal/data responses | Low | High (privacy) | Hardcoded bypass list forces network-only for Supabase, OpenRouter, `/auth/*`, non-GET, and audio. Only static assets + `/offline` are cached. |
| iOS standalone PWA mic restrictions on older iOS | Low | Medium | getUserMedia in installed PWAs works iOS ≥16.4; document the floor; the app still works in a Safari tab below it. |
| Touch-target changes shift desktop layout | Low | Medium | KTD4: hit areas expand without changing visuals; heading `clamp()` upper bound = current value; verify desktop diff at ≥1024px (R8). |
| CSP blocks SW/manifest | Low | Medium | KTD7: same-origin fallbacks cover it; verify, add explicit `worker-src`/`manifest-src` only if needed. |
| New PWA/offline strings drift across locales | Low | Low | R9: add keys in all four locales; `npm run i18n:check` gate. |

---

## Dependencies / Prerequisites

- **Icon source asset.** U10 needs a square brand mark to generate 192 / 512 / maskable /
  apple-touch icons (the existing `LogoMark` SVG can be rasterized). No new dependency.
- **No new npm dependencies** (KTD2). PWA uses Next-native primitives + a static `sw.js`.
- **No migration, no env var, no Supabase change.** This is a pure client/build-surface
  feature.
- **Real Android + iOS devices** (or BrowserStack) for the U6/U10/U11 device tests — the
  user already demos on a real phone via the Vercel preview.

---

## Execution Notes

- **No test runner exists** in this repo. "Test scenarios" above are concrete
  manual/emulation/Lighthouse/build checkpoints, not unit tests — consistent with how every
  prior phase was verified.
- **Verify-then-fix posture** for B/C optimization units (U3–U9): inspect each surface at
  360/390/414 first, change only what overflows or mis-taps. Avoid speculative restyling.
- **Push cadence:** the project's standing rule is build-then-push to the Vercel preview
  after each change; batch the trivial per-surface tweaks within a unit into one push to
  save build minutes. The PWA units (U10/U11) each warrant their own push + a Lighthouse
  check on the resulting preview.
- **Desktop no-regression (R8)** is a gate on every unit, not a final step.

---

## Sources & Research

- **Codebase (inline research, no subagents):**
  [layout.tsx](../../src/app/layout.tsx), [(app)/layout.tsx](../../src/app/(app)/layout.tsx),
  [PaperShell.tsx](../../src/components/PaperShell.tsx),
  [NavPill.tsx](../../src/components/ui/NavPill.tsx),
  [globals.css](../../src/app/globals.css), [next.config.js](../../next.config.js),
  [Button.tsx](../../src/components/ui/Button.tsx),
  [Speaking.tsx](../../src/components/exercises/Speaking.tsx),
  [useSingleRecording.ts](../../src/components/speaking/useSingleRecording.ts),
  [stt.ts](../../src/lib/azure/stt.ts), [Chart.tsx](../../src/components/exercises/Chart.tsx),
  [CompletedPapersTable.tsx](../../src/components/diagnostics/CompletedPapersTable.tsx).
- **Confirmed gaps:** no `manifest`/`sw.js`/icons; no `viewport`/`theme-color`/`appleWebApp`
  metadata; zero `env(safe-area-inset-*)` usage; sub-44px audio/radio targets; fixed
  oversized heading tokens.
- **Confirmed already-handled:** mobile nav hamburger (NavPill); `min(…, calc(100vw-32px))`
  clamps; reading collapse at 980px; word-formation/part-list collapse at 720px; several
  tables `overflow-x-auto`; charts `viewBox`; speaking mime passed adaptively.
- **External reference:** Next.js "Building a Progressive Web Application" guide
  (`nextjs.org/docs/app/guides/progressive-web-apps`) — the canonical dependency-free
  manifest + `public/sw.js` + registration-component pattern, and the iOS
  `beforeinstallprompt` caveat. (Authoritative pattern for KTD2/KTD3; verify against the
  installed Next 15 version at build time.)
