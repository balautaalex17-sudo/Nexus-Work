# Ideation — A dashboard that delights (+ Phase 8 onboarding)

Created: 2026-06-24
Mode: repo-grounded · Focus: make the dashboard more visually addictive / pleasing / "wow", plus the Phase 8 onboarding walkthrough.

## Grounding context

- **The dashboard is a pure launchpad today.** [src/app/(app)/dashboard/page.tsx](../../src/app/(app)/dashboard/page.tsx) renders only: a greeting `Section`, one "Do this next" card from `getStudyFocus()`, and 3 nav tiles (Practice / Diagnostics / Mistakes). It deliberately shows **no metrics, no streak, no progress, no celebration** — that was a real decision (Phase-2 dashboard↔diagnostics split: "all measurement lives on Diagnostics"). So "make it wow" is partly a question of *reopening that purity rule for reward (not analytics)*.
- **The data for reward already exists and is unused on the home screen.** Readiness % + band ([src/lib/diagnostics/readiness.ts]), weakest part + accuracy, `dueReviewCount`, `totalAttempts`, `hasCefrLevel` (`StudyFocusInput` in [src/lib/study/nextUp.ts](../../src/lib/study/nextUp.ts)), and study dates per attempt (`history.created_at`) are all computed already. A streak, a weekly delta, and a "since you were gone" recap are derivable with **no new data model**.
- **Visual DNA = warm editorial, not loud gamification.** Organic asymmetric corners (`cardShapes`), blurred gradient `BlobField` blobs, serif `font-display`, sand/paper palette (`#FEFEFA`/`#F0EBE5`/`#E6DCCD`), botanical green accent `#5D7052`, navy `#183F73`, terracotta `#C18C5D`, `ease-organic` easing. Any "addictive" hook must lean *into* this, not bolt a Duolingo flame on top.
- **No chart library** — diagnostics charts are hand-rolled inline SVG. Same constraint applies to any ring/gauge.
- **Phase 8 onboarding is already specced**: "interactive, animated, optionally narrated, replayable from a Help menu… keep the tour steps data-driven (config list of target + copy)… reuses Azure TTS for voice-over… strong InfoEducație demo asset" ([roadmap.md](../roadmap.md) §8.7). Azure TTS is wired (the examiner-voice cache).
- **Constraint from memory:** Alex wants plain, genuinely-useful features, not gimmicks or marketing. So the "addictive" frame = honest progress-visibility + emotional reward tied to *real* achievement, not XP/coins/leaderboards.

## Topic axes

- **A** — First-impression craft (hero, motion, depth)
- **B** — Progress made visible (the reward loop)
- **C** — Daily-pull / return mechanics
- **D** — First-run & guided onboarding (Phase 8)
- **E** — A dashboard that feels alive (personalization, time, micro-life)

---

## Survivors (ranked)

### 1. The exam-readiness ring — one emotional centerpiece *(axis B/E)*
Replace/augment the flat greeting with a large **animated SVG progress ring** that fills to the learner's readiness %, counting up on load, wrapped in a personalized line: *"32 days to your FCE · 71% ready · +3% this week."* One hero number that visibly climbs.

- **Basis** — `reasoned:` readiness % + band are already computed ([readiness.ts]) and currently buried two clicks deep on `/dashboard/today`/Diagnostics. A single filling ring is the highest-impact "wow" focal point and reuses the hand-rolled-SVG approach the diagnostics charts already establish (no chart lib).
- **Why it matters** — gives the home screen the thing it most lacks: a reason to *feel* something. It reframes the launchpad-purity rule correctly — a ring is **reward, not analytics**; Diagnostics still owns the per-skill breakdown tables, so the split holds.
- **Meeting test** — yes: "should the metric-free dashboard get one reward metric?" is a genuine product decision worth discussing.
- **Reuses / effort** — readiness data; new `<ProgressRing>` + `<AnimatedNumber>` primitives. Effort: Med.

### 2. "Welcome back" momentum strip + calm streak *(axis B/C)*
A compact strip under the hero: a **study streak** rendered as a growing botanical motif (seed→sprout→leaf in the `#5D7052` green, *not* a flame), "this week: N papers · +X% readiness," and a **since-you-were-gone** line ("3 reviews came due, your weakest part improved 8%").

- **Basis** — `direct:` `dueReviewCount` and `totalAttempts` already flow through `StudyFocusInput`; consecutive-day streak is a pure reduce over `history.created_at`.
- **Why it matters** — the return-hook. A launchpad with zero "what changed" gives no reason to come back daily; the recap manufactures one honestly. The botanical streak keeps it on-aesthetic instead of casino-y.
- **Meeting test** — yes: streak mechanics have a known dark side (guilt/loss-aversion); worth deciding how gentle to make it (e.g., streak "freeze" days).
- **Reuses / effort** — `history` rows, existing study action data. Effort: Med.

### 3. A living, breathing canvas *(axis A/E)*
Animate the **existing** `BlobField` — slow drift/scale keyframes on `ease-organic` — and tint it by time of day (warm morning → cool dusk). The page subtly *moves* and feels alive the instant it loads, without adding a single new UI element.

- **Basis** — `reasoned:` the blob system already exists and is purely decorative & static; adding a CSS keyframe + a server-side time tint is near-zero cost and leans into the strongest part of the current aesthetic.
- **Why it matters** — biggest "pleasing/wow"-per-hour lever. Motion on load reads as craft; time-of-day makes it feel personal and alive. Applies site-wide for free (BlobField is shared).
- **Meeting test** — borderline-tactical, but the time-of-day idea is a real design call. Keep.
- **Reuses / effort** — `BlobField`, globals.css keyframes. Effort: **Low.**

### 4. Motion primitives: staggered entrance + count-up *(axis A — leverage)*
Build two reusable primitives — `<AnimatedNumber>` (count-up) and a **staggered fade-rise reveal** that brings the hero, cards, and tiles in sequence on load. The perceived-polish multiplier.

- **Basis** — `reasoned:` the app has `ease-organic` and `transition-all` already; a stagger + count-up is the cheapest way to make every screen feel premium. Built once, reused on Diagnostics, the mock score report, the gradebook, and the milestone moment (#5).
- **Why it matters** — compounding: one primitive lifts the whole app's feel, not just the dashboard. It's what makes #1, #2, and #5 land instead of pop in flat.
- **Meeting test** — yes: a shared motion convention is an architectural choice (where it's used, reduced-motion handling).
- **Reuses / effort** — Tailwind + a tiny client hook; respect `prefers-reduced-motion`. Effort: Low-Med.

### 5. Milestone celebration moments *(axis B)*
A **one-time**, tasteful reveal when a *real* milestone lands — first 90%, CEFR level-up, a streak milestone, crossing an exam-ready threshold: a CSS-only bloom/confetti over the hero + a "you did X" line, fired once and remembered so it never nags.

- **Basis** — `reasoned:` the app computes the achievements (scores, `cefr_level`, readiness) but never *marks* the moment. Reward at the moment of achievement is the single most motivating beat and it's currently silent.
- **Why it matters** — turns invisible progress into a felt event; a great live-demo beat for the jury. "Tied to real achievement, fired once" keeps it a genuine feature, not a gimmick.
- **Meeting test** — yes: which milestones deserve a moment, and where "seen" state is stored.
- **Reuses / effort** — CSS-only effect (cheap at any scale), a small `seen_milestones` marker. Effort: Med.

### 6. Cold-start "Get started" checklist that fills and dismisses itself *(axis D)*
For brand-new users (`totalAttempts === 0`), the dashboard shows a **self-completing setup checklist** — take placement → do your first paper → review a mistake → set your exam date — that checks items off as they happen and dismisses itself when done. The lightweight first-run orientation, and it warms the otherwise-empty home screen.

- **Basis** — `direct:` `totalAttempts`/`hasCefrLevel` already gate the placement action in `rankStudyActions`; today a new user just sees a generic "do this next" with no orientation.
- **Why it matters** — first impression for *every* new account and InfoEducație judge. It's the "lightweight tour that can ship earlier" the roadmap explicitly calls for, and it doubles as onboarding without the full coachmark engine.
- **Meeting test** — yes: what the canonical "activated" checklist is.
- **Reuses / effort** — derive checklist state from existing data; one card component. Effort: Low-Med.

### 7. Data-driven guided tour engine (the Phase 8 core) *(axis D)*
The reusable **coachmark/spotlight library**: a config list of `{ targetSelector, copy, optional TTS }` steps that highlights real UI, replayable from a Help menu, with "new feature" spotlights for things you ship later. Optional Azure-TTS narration.

- **Basis** — `direct:` roadmap §8.7 specifies exactly this and flags it a "strong InfoEducație demo asset… explains the product in under a minute"; the risk-killer ("keep steps data-driven so they don't rot") is already written down.
- **Why it matters** — the named Phase 8 deliverable; the one feature that makes 8 phases of depth *discoverable* to a judge in 60 seconds. Reusable for every future feature spotlight.
- **Meeting test** — yes: build-vs-tiny-library, and how steps stay in sync with a changing UI.
- **Reuses / effort** — existing UI as targets, Azure TTS cache for voice-over. Effort: Med (basic tour) → larger (full animated walkthrough).

---

## Cross-cutting note
Survivors **1 + 2 + 4 + 5** compose into one coherent "home that rewards you" upgrade (ring hero → momentum strip → motion → milestone moment), all on the same new primitives and the same already-computed data. **3** is the cheap aesthetic win underneath all of them. **6 + 7** are the onboarding pair (lightweight-now → full-tour-later). A natural first slice = **3 + 4** (pure craft, low risk, lifts everything) then **1 + 2** (the reward loop).

## Rejected (with reasons)
- **XP points / coins / leaderboards / badges-for-badges** — off-brand (memory: "no gimmicks"); loud gamification fights the calm editorial aesthetic and rewards activity over learning.
- **Generic Duolingo streak flame** — wrong aesthetic; replaced by the botanical streak in #2.
- **Zero-text, TTS-only onboarding** — autoplay-audio policy + accessibility risk; voice-over should be *optional* (folded into #7), not the whole tour.
- **Collapse the dashboard to a single adaptive "scene" (remove the nav tiles)** — too radical; throws away a working launchpad. Its useful kernel (one emotional centerpiece) survives as #1.
- **Full analytics/charts on the dashboard** — that's exactly what the Phase-2 split moved to Diagnostics; reopening it would re-create the duplication that refactor removed. Reward (one ring) yes; tables no.
- **Notification-count dots on the tiles** — real but minor; fold into #2's "since you were gone" recap rather than a standalone idea.

## Next step
This is ideation, not a plan. Recommended: take **#1+#2+#4 (the reward-loop trio)** or **#7 (the onboarding tour)** into `/ce-brainstorm` to define one precisely, then `/ce-plan`. Quickest visible win to build first without a brainstorm: **#3 (living canvas) + #4 (motion primitives)**.
