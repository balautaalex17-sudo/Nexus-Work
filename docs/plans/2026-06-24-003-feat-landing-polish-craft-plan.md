---
title: "feat: Landing polish + motion craft (remove readiness rings, emil + impeccable)"
type: feat
status: completed
date: 2026-06-24
depth: standard
---

# Landing polish + motion craft

## Summary

The landing page (`/`) is live and structurally complete (hero with a self-marking demo, exam constellation, skills bar, "your journey" section, speaking heatmap, count-up stats, close). Two problems remain:

1. **It shows fabricated "exam readiness" rings** — a hardcoded `32% · Below B2` in the hero and `65% · B2` at the close. To a logged-out visitor these are **invented numbers**, the same credibility problem we already removed (the fake "12,843 learners" count). They must go.
2. **The motion is functional, not crafted.** Reveals, the marking loop, hovers, and the heatmap don't yet meet a "feels right" bar.

This plan **removes the readiness rings from the landing**, **re-strengthens the selling/marketing** in the space they vacate (the live demo carries the hero; a dedicated conversion close replaces the closing ring), and **elevates every animation to the craft standard** of the two named references: `emil-design-eng` (Emil Kowalski's animation framework) and `impeccable` (motion/type/color rules).

**Scope: the landing `/` only.** The dashboard and its `ReadinessRing` (which shows *real* data there) are untouched.

---

## Problem Frame

- **What:** Polish the existing landing and remove the fabricated readiness metric, without weakening — ideally strengthening — its power to sell and explain the product.
- **Why now:** The landing was just rebuilt and demoed; the user flagged the fake readiness rings and asked for a craft pass using `emil-design-eng` + `impeccable`, with the marketing point preserved.
- **Source of truth for craft:** the two user-named skills (Core Principle 8 — honor user-named resources). Their concrete rules are cited inline in the units below.

---

## Key Technical Decisions

### KTD1 — Motion approach: pure CSS + WAAPI + IntersectionObserver, NO new dependency

`emil-design-eng` is explicit that **"CSS animations beat JS under load"** (they run off the main thread; Framer Motion's rAF-driven props drop frames while a page loads) and that you should **"only animate `transform` and `opacity`."** `impeccable` endorses a motion library **only for "advanced needs"** (springs, drag/gesture, scroll-linked physics) — none of which this landing requires. Combined with the project's no-heavy-deps ethos, the decision is: **achieve emil-level polish with refined CSS + the Web Animations API + IntersectionObserver, no library.** A `motion`/Framer dependency is recorded as a *deferred optional* enhancement (only if we later want spring-based mouse-tracking), not part of this plan.

### KTD2 — Remove the readiness rings from the landing; the live demo carries the hero

A hardcoded `32%`/`65%` "exam readiness" shown to a logged-out stranger is fabricated data — it misrepresents a *personal* metric the visitor hasn't earned. Remove both `<ReadinessRing>` usages from `src/app/page.tsx`. The component itself **stays** (the dashboard renders it with the user's real readiness). The hero's persuasion shifts fully onto the **live self-marking demo** — which is the correct hero animation per emil (purpose = *explanation*: "a marketing animation that shows how a feature works"). The `animateOnView` prop added earlier to `ReadinessRing` for the landing close ring becomes unused and is reverted (its only consumer is removed).

### KTD3 — Adopt emil's craft tokens and rules globally for the landing

- Add custom easing CSS variables (emil: *"the built-in CSS easings are too weak"*): `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`. Use the existing `ease-organic` where it already reads well; standardize new motion on these.
- **Ban `transition: all`** — name exact properties (`transform`, `opacity`, `clip-path`, `filter`).
- **Never enter from `scale(0)`** — entrances start at `scale(0.95) + opacity: 0` (or `translateY(8–24px) + opacity`).
- **Durations** per emil's table: press feedback 100–160ms; small reveals 200–300ms; the marketing/explanatory hero loop may be longer.
- **Stagger** grouped entrances 40–60ms apart (emil: 30–80ms; "never block interaction").
- **`prefers-reduced-motion`:** keep opacity/color (aids comprehension), drop movement and the demo loop (emil: *"fewer and gentler, not zero"*). This is mostly already in place via `.reveal`/`.reveal-up`; extend it to the new motion.
- Verify every pressable element has `:active { transform: scale(0.97) }` (the `Button` primitive already does; the demo/CTA chips should too).

### KTD4 — The marketing gets STRONGER from the ring removal, not weaker

The user's constraint: *don't forget the selling/marketing point.* Concretely:
- **Hero:** below the sub-headline, add an honest scope/trust chip row — e.g. `9 exams · A1–C2 · marked instantly · free to start` — so the breadth/value reads in one glance without a fake metric. (impeccable: scope as legible fact, not a vanity number.)
- **Close:** the closing ring is replaced by a **dedicated conversion section** — a confident value-named CTA (`Start your first paper — free`), a one-line honest scope statement (`Every exam. Every level. Marked the moment you finish.`), and a polished, on-brand visual flourish (a crafted reprise of the exam wordmarks or a single tasteful animated statement) instead of an invented score.

---

## Implementation Units

### U1. Motion tokens + global craft cleanup

**Goal:** Establish the emil easing tokens and bring the existing landing CSS up to the craft baseline so every later unit builds on correct primitives.

**Files:**
- `src/app/globals.css` (add `--ease-out`/`--ease-in-out`/`--ease-drawer` vars in `:root`; refine `.reveal`/`.reveal-up`/`.blob-drift`/`.lm-*` to use them; audit for `transition: all`; confirm the `prefers-reduced-motion` block covers all new selectors)

**Approach:**
- Add the three easing custom properties (KTD3). Point `.reveal-up`/`.reveal` transitions at `var(--ease-out)` instead of the inline cubic-bezier (keep the same curve values, just tokenize).
- Grep the landing components for `transition-all` / `transition: all`; replace with explicit `transition-[transform,opacity]` (or named CSS properties).
- Confirm reduced-motion: `.reveal`, `.reveal-up`, `.blob-animate`, `.lm-*` already covered; add any new classes from later units to the same block (this unit just sets the pattern).

**Patterns to follow:** the existing `@media (prefers-reduced-motion: reduce)` block in `globals.css`; emil's easing-curve and "ban `transition: all`" rules.

**Test scenarios:** Test expectation: none — pure CSS token/refactor, no behavioral change. Verification = `npm run build` green; visual diff shows identical motion (tokens are the same curves).

**Verification:** Build passes; no `transition: all` remains in landing CSS/classes; reduced-motion still neutralizes all landing motion.

---

### U2. Remove the readiness rings; restructure hero + build the conversion close

**Goal:** Delete the fabricated readiness rings from the landing and re-strengthen the marketing in their place (KTD2, KTD4).

**Dependencies:** U1 (uses the new easing tokens).

**Files:**
- `src/app/page.tsx` (remove both `<ReadinessRing>` imports/usages; hero right column = demo-only; add the hero scope chip; replace the close section's ring with a conversion block)
- `src/components/dashboard/ReadinessRing.tsx` (revert the now-unused `animateOnView` prop + its IntersectionObserver branch back to the simpler mount-animation version — the dashboard never used it)
- `src/components/landing/ScopeChips.tsx` (new — the honest hero scope/trust chips: `9 exams`, `A1–C2`, `marked instantly`, `free to start`)

**Approach:**
- **Hero right column:** the `LiveMarkDemo` becomes the sole hero visual, centered/right-aligned, with a crafted entrance (handled in U3). Add `<ScopeChips>` under the sub-headline in the left column — small pill chips, honest facts only.
- **Close section:** remove `<ReadinessRing value={65} …>`. Replace the right column with a polished marketing closer: the headline ("Practice with purpose. Progress you can feel."), the honest scope statement, and the value-named CTA. Consider a subtle animated wordmark/scope flourish (e.g. the exam names fading/sliding in on reveal) as the visual anchor where the ring was — no invented numbers.
- **`ReadinessRing`:** revert to the pre-landing version (mount-animation only), since the landing was its only `animateOnView` consumer. Keep all dashboard behavior identical.

**Patterns to follow:** the existing hero/close layout in `page.tsx`; `Button` primitive for CTAs; the chip styling already used in the skills bar / verdict panel.

**Test scenarios:**
- Logged-out visit to `/` shows **no readiness percentage anywhere** (grep the rendered output / source for `readiness`/`%` in the hero+close — only the speaking "78%" and stats remain, which are illustrative-but-labeled, not personal metrics).
- The dashboard (`/dashboard`) still renders its ring with real data, unchanged (ReadinessRing revert is behavior-preserving for the mount path).
- Hero scope chips render the honest facts; close CTA links to `/signup`.
- Test expectation: no unit tests (no runner); covered by `tsc` + build + the preview check above.

**Verification:** No `<ReadinessRing>` in `page.tsx`; dashboard ring visually unchanged; hero + close read as strong, honest marketing; build green.

---

### U3. Live Mark demo — motion polish (the hero centerpiece)

**Goal:** Bring the self-marking loop to emil's craft bar — it's the single most-watched animation on the page and its purpose (explanation) justifies richer motion.

**Dependencies:** U1.

**Files:**
- `src/components/landing/LiveMarkDemo.tsx`
- `src/app/globals.css` (the `.lm-*` keyframes/transitions)

**Approach (emil rules applied):**
- **Option select → mark:** transition the chosen option's background/border with `var(--ease-out)`, ~200ms (entering state). The check badge **draws** via `clip-path`/`stroke-dashoffset` with a strong ease-out (already present — retune to `cubic-bezier(0.23,1,0.32,1)`, ~360ms).
- **Verdict panel entrance:** enter from `scale(0.97) + translateY(6px) + opacity:0` (never `scale(0)`), `var(--ease-out)`, ~280ms.
- **Submit → "Marked ✓" label swap:** use the **blur-to-mask** technique — `filter: blur(2px)` + opacity dip on the label during the crossfade so the two words don't visibly overlap (emil: "blur bridges the visual gap").
- **Options first-reveal:** stagger the four options 40–50ms apart on initial mount (decorative, non-blocking).
- **Loop timing:** keep the scripted state machine; ensure the dwell on the marked state is long enough to read (~3.4s, already), and the reset is a clean fade (not a hard cut) — fade the verdict out faster than it entered (emil: asymmetric enter/exit, exit snappier).
- **Reduced-motion:** show the final marked state immediately, no loop (already implemented — keep).

**Patterns to follow:** emil's "Animate enter states", "blur to mask imperfect transitions", "asymmetric enter/exit timing", "never scale(0)".

**Test scenarios:**
- With motion allowed: the loop runs select → check-draw → verdict; the Submit/Marked label crossfades without a visible double-text flash.
- With `prefers-reduced-motion`: the card shows the marked state statically, no loop, no movement.
- Test expectation: visual/manual (no runner) + build green.

**Verification:** Loop reads cleanly at full speed and slow-mo (emil debugging: review in slow motion); reduced-motion static; build green.

---

### U4. Scroll-reveal + stagger craft across sections

**Goal:** Make the constellation, journey steps, and stat cards enter with crafted, staggered motion rather than a single uniform reveal.

**Dependencies:** U1.

**Files:**
- `src/components/landing/Reveal.tsx` (ensure the transition uses `var(--ease-out)`; confirm one-shot)
- `src/components/landing/ExamConstellation.tsx` (stagger nodes 40–60ms; optional dotted-line "draw" via `clip-path`/`scaleX` on scroll-in)
- `src/components/landing/JourneyShowcase.tsx` (stagger the 5 steps; subtle hover lift on the marked card)
- `src/app/page.tsx` (stat cards: stagger the four; subtle scale-in on the number)

**Approach:**
- Apply emil's stagger (40–60ms between siblings) using `--reveal-delay` per child (the `.reveal-up` mechanism already supports it).
- Constellation: nodes rise + fade staggered; the connecting dotted line (xl only) animates its `transform: scaleX(0→1)` from left, `var(--ease-out)`, ~500ms, once in view.
- Journey steps: stagger 50ms; the marked card gets `@media (hover:hover)` lift (`translateY(-2px)` + shadow, `var(--ease-out)` 200ms) — gated so touch doesn't false-trigger (emil: touch hover rule).
- Stat cards: stagger; the number container scales in from `0.95` as the count-up runs.
- **Transform/opacity only** (perf); reduced-motion drops the movement, keeps fade.

**Patterns to follow:** the existing `Reveal` + `.reveal-up` stagger; emil "Stagger Animations", "Touch device hover states", "Only animate transform and opacity".

**Test scenarios:**
- Scrolling reveals each section with a visible cascade (not all-at-once).
- Touch device: card hover-lift does not trigger on tap.
- Reduced-motion: sections fade in without movement; line shows fully (no draw).
- Test expectation: visual/manual + build green.

**Verification:** Cascade visible; no layout-thrash (only transform/opacity animate); reduced-motion graceful; build green.

---

### U5. Speaking showcase — motion (heatmap fill + waveform)

**Goal:** Animate the pronunciation heatmap and waveform so the "speaking that speaks back" section feels alive and demonstrates the feature (emil purpose = explanation/feedback).

**Dependencies:** U1.

**Files:**
- `src/components/landing/SpeakingShowcase.tsx`
- `src/app/globals.css` (any new keyframes/classes; add to reduced-motion block)

**Approach:**
- **Heatmap marker:** on scroll-into-view, the marker **slides** from 0 → 78% (`transform: translateX`, not `left`, for GPU) with `var(--ease-out)`, ~700ms; the gradient bar can reveal via `clip-path` inset left→right in sync. This makes the score feel *measured*, not static.
- **Waveform bars:** stagger a `transform: scaleY(0.3 → 1)` rise on scroll-in (transform, not `height`), 20–30ms apart, `var(--ease-out)` — a quick, satisfying "level-up" that reads as audio.
- **Highlighted word ("technology"):** a subtle one-time highlight pulse (background opacity) timed with the marker arriving — ties the focus-sound to the score.
- All wrapped so it fires once via IntersectionObserver (reuse `Reveal` or a small in-view hook); reduced-motion shows the final state (marker at 78%, bars at full) with no movement.

**Patterns to follow:** the `CountUp`/`Reveal` IntersectionObserver pattern; emil "Image reveals on scroll" (clip-path + useInView once), transform-only perf rule.

**Test scenarios:**
- In view: marker animates to 78%, bars rise staggered, word pulses once.
- Reduced-motion: marker at 78%, bars full, no motion.
- Fires once (doesn't re-trigger on scroll up/down).
- Test expectation: visual/manual + build green.

**Verification:** Heatmap + waveform animate once on entry; reduced-motion static; transform-only; build green.

---

## Scope Boundaries

**In scope:** the landing `/` (`src/app/page.tsx` + `src/components/landing/*`), the landing-only CSS in `globals.css`, and reverting the landing-only `animateOnView` addition to `ReadinessRing`.

**Out of scope / non-goals:**
- The dashboard and its `ReadinessRing` rendering (real-data, unchanged).
- Adding a motion library (`motion`/Framer) — deferred optional (KTD1).
- The `/about` share mirror and the day-one onboarding empty state (separate, previously-deferred items).
- Any backend, AI, i18n, or data change (the landing is intentionally English-only marketing copy).

### Deferred to Follow-Up Work
- Optional `motion` library for spring-based mouse-tracking decoration on the hero, if we later want it (emil's spring section).
- Localizing the landing marketing copy (currently English-only by design).

---

## Risks & Mitigations

- **Over-animation** (emil: don't animate what's seen often or "just for cool"). → Every animation in the units states a *purpose* (explanation/feedback/spatial); hovers are subtle and gated to fine pointers; nothing blocks interaction.
- **Performance regressions** from animating layout props. → KTD3 mandates `transform`/`opacity`/`clip-path` only; waveform uses `scaleY`, heatmap uses `translateX` (not `height`/`left`).
- **Weaker marketing after ring removal.** → KTD4 + U2: hero scope chips + a dedicated conversion close replace the ring's selling role with honest, stronger elements.
- **Motion sickness / accessibility.** → `prefers-reduced-motion` keeps opacity, drops movement and the demo loop, across all units (emil rule).
- **No test runner in this repo.** → "Tests" are `tsc --noEmit` + `npm run build` green + a manual preview pass (including a reduced-motion check via the OS setting). Stated per unit as `Test expectation`.

---

## Verification (whole plan)

1. `npx tsc --noEmit` and `npm run build` green.
2. Preview `/` logged-out: **no fabricated readiness ring** anywhere; hero carries the live demo + honest scope chips; the close is a strong, honest CTA section.
3. Motion reads "crafted": staggered reveals, the marking loop with blur-masked label swap, the heatmap measuring to 78%, the waveform rising — all using the emil easing tokens.
4. OS "reduce motion" on: the page is fully usable, fades only, no movement, demo shows its marked state statically.
5. `/dashboard` ring unchanged (real data, mount animation).
