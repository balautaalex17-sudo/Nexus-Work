---
status: completed
date: 2026-06-28
slug: learn-feed-variety-native
title: Learn feed — real source variety + mobile-native polish
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
deepened: 2026-06-28
---

# Learn feed — real source variety + mobile-native polish

## Problem frame

Two follow-ups after the cream-card pass ([provider.ts](src/lib/teaching/news/provider.ts), [NewsCard.tsx](src/components/learn/NewsCard.tsx), [ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx)):

1. **Only one publisher per topic.** A single Bing News RSS query for "Space" returns 100% space.com (probe-confirmed), so the per-host cap shipped last pass has nothing to diversify. **Critical interaction the review surfaced:** `selectDiverse` ([provider.ts](src/lib/teaching/news/provider.ts)) is strictly **photo-first**, so any photoless items can never reach the top of the feed. Therefore source-variety-at-the-top requires *photo-bearing* items from *other publishers* — which only a second Bing query (the same source that carries OG photos) can supply. A photoless source (e.g. Google News, consent-walled) would only ever appear at the bottom and would not fix the user's complaint.
2. **Still not fully mobile-native.** The big "Read what you love" header + search + chips eat ~40% of the first screen; cards are inset in page padding rather than edge-to-edge; and feed→article + scrolling lack native motion/safe-area/momentum polish.

## Scope boundaries (non-goals)

- **Stays keyless** — no news API key.
- **Not** changing the AI leveling, `leveled_articles` cache, image proxy, reader internals, or conversation flow.
- **Not** changing the provider seam **contract** (`fetchNewsItems(topic) → RawNewsItem[]` signature/return shape) — only its internal logic. Downstream consumers are unaffected.
- **Not** a migration, env var, or CSP change.
- **Not** the whole-app mobile chrome (a prior pass covered that) — Learn surface only.

### Deferred to follow-up work

- **Google News RSS as a second source.** Dropped from the active plan: it adds a new helper + cross-source dedup + consent-wall handling, and its items are **photoless** (Google's `rss/articles/CBM…` links are base64 interstitials that often don't resolve to a publisher, so they yield neither a photo nor a reliable host label) — so under the photo-first selector they'd only sit at the bottom and wouldn't fix variety-at-the-top. Revisit only if the in-source Bing levers (U1) prove insufficient.
- **AI query-expansion fallback.** If the dominant-host exclusion (U1) fails to produce photo-bearing variety for a topic, a future option is one cheap AI call to expand a topic into 2-3 related search terms (e.g. "Space" → "astronomy", "NASA", "space exploration") and merge those Bing queries. Deferred (adds a per-cold-load AI call); U1 ships the no-AI lever first and the probe decides whether this is needed.
- **Connecting a Google account for a personalized "Discover" feed.** Google Discover has **no public API** — a user's real Discover feed cannot be fetched by OAuth. The realistic personalization is our own interest blend (folded into U2). A future Google OAuth would be identity/sign-in only, not the Discover feed.
- **Saved-word-derived blend topic** for "For you" (needs new `word_knowledge`-querying logic) — U2 ships the already-wired onboarding-interest default + label only.
- Full topic-following management, per-source quality ranking, View Transitions API (see U4).

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| R1 | A topic like "Space" shows **multiple publishers with photos** — i.e. ≥2 *photo-bearing* hosts at the top, not just space.com | U1 |
| R2 | Variety comes from a second keyless Bing query (dominant-host excluded); no new source/key | U1 |
| R3 | The Learn header is compact and the search stays reachable (sticky) on mobile; an optional subtle "For you" label | U2 |
| R4 | Feed cards read edge-to-edge with native vertical rhythm on mobile | U3 |
| R5 | Feed→article + touch interactions feel native (a real, always-rendered CSS transition + safe-area + momentum) | U4 |
| R6 | The provider seam contract + everything downstream stay unchanged; feed stays fast (cold-path budget) + cached | U1 |

## Key technical decisions

**KTD1 — Variety = a second, dominant-host-excluded Bing query feeding the existing `selectDiverse`.** The generic, keyless, *photo-bearing* lever (Google merge is dropped — see Deferred). Inside `fetchNewsItems`:
1. Fire the **base Bing** query.
2. Detect the dominant host (top host ≥ ~50% of resolved results).
3. If dominated, fire a **2nd Bing query excluding it** (`<topic> -site:<dominantHost>`) to pull *other publishers that still carry OG photos*.
4. **Merge + dedup by normalized title** (the only key available pre-enrich — Bing/Google link strings differ and the resolved URL only exists post-enrich; cross-source link-dedup is a no-op, so don't claim it). Bound the merged pool so enrichment stays **one wave** (cap ≤ `ENRICH_CONCURRENCY`, or raise concurrency to match the pool), then the shipped `selectDiverse` (photo-first → per-host cap 2 → count-preserving backfill) selects the final 9. Seam contract unchanged (R6).

**KTD1-gate (load-bearing):** `-site:` honoring is **unproven** and the whole win depends on it (photo-first ordering means a photoless fallback can't fix the top). So U1 is **probe-first with a hard gate**: if, after the `-site:` query, the count of *photo-bearing distinct hosts* is still 1, R1 is **unmet** — do not ship as-is; fall back to the deferred AI query-expansion rather than declaring a photoless feed "diverse." The probe must also first answer the cheap falsification: does the single-host result even reproduce for a non-brand topic (e.g. "astronomy")? If base-query variety already exists for normal topics, the `-site:` machinery only needs to fire for brand-name-dominated topics.

**KTD2 — Compact, sticky search header + optional "For you" label (U5 folded in).** Shrink the page H1 on mobile; make the search input a **`sticky`** bar with a **`bg-[#fdfcf8]/90 backdrop-blur-md`** wrapper (solid `bg-[#fdfcf8]` fallback) — without the backdrop, cream cards bleed through behind it. The sticky `top` must clear the `NavPill` (which is `sticky top-0`) — verify on iOS; use `env(safe-area-inset-top)`. The `initialTopic` plumbing already defaults the feed to the learner's onboarding interest ([page.tsx](src/app/(app)/learn/page.tsx) → [ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx)), so personalization is **just a label**: replace "Latest on …" with **"For you · {topic}"** when the topic came from stored interests and no explicit search has been submitted; switch to "Latest on {topic}" on a search override; hide the label while loading; show nothing when no interest is stored. No login wall, no modal.

**KTD3 — Edge-to-edge cards on mobile, decided.** Break the feed list out of `Section`'s padding using the robust idiom `w-[100vw] relative left-1/2 -translate-x-1/2 sm:w-full sm:left-auto sm:translate-x-0` (self-centers regardless of `Section`'s exact padding, re-contains at `sm:`), plus a defensive `overflow-x: hidden` on the Learn page root so a math error clips rather than scrolls the page. **Corner/border decision:** at mobile full-bleed, keep `rounded-[1.25rem]` but **drop the card border** (let `shadow-soft` define the edges — a 1px border running exactly at the screen edge looks broken); desktop keeps the contained, bordered card. Tighter vertical gaps. Skeleton matches.

**KTD4 — Native touch feel, CSS-only (View Transitions dropped).** Four reviewers flagged that the App-Router cross-route View Transitions path needs the off-by-default `experimental.viewTransition` flag + React's experimental `unstable_ViewTransition`, and would otherwise degrade to a no-op (satisfying R5 vacuously). So commit to the repo's **proven, always-rendered CSS motion**: the article reader enters with the existing `rise-in` keyframe (~260ms, `--ease-out`); the feed-side motion is the already-shipped `:active` press (`scale-[0.98] opacity-90`) — no card exit needed. Add `overscroll-behavior: contain` + momentum to the feed; rely on the **shell's existing** `pb-[calc(4rem+env(safe-area-inset-bottom))]` for bottom clearance (do NOT add a second bottom safe-area). **Reduced-motion:** the global `@media (prefers-reduced-motion: reduce)` block is currently disabled by a `min-width:100000px` override, so gate any new motion via the `src/lib/motion.ts` JS helper (consistent with other animated surfaces), not that CSS block.

## Implementation units

### U1. Source variety — second dominant-host-excluded Bing query
- **Goal:** ≥2 photo-bearing publishers at the top for a dominated topic like "Space" (R1, R2); seam + cold-path speed unchanged (R6).
- **Files:** `src/lib/teaching/news/provider.ts`; probe `active/probe-variety.mjs`.
- **Approach:** per KTD1 — base Bing → dominant-host detection → conditional `-site:<dominantHost>` 2nd Bing query → merge + title-dedup → bounded enrich (one wave) → existing `selectDiverse`. No Google, no new file.
- **Execution note:** characterization-by-probe, FIRST and gated. The probe must: (a) run the base query for a non-brand topic ("astronomy"/"NASA") and report distinct hosts — confirm whether single-host is a brand-name artifact; (b) confirm Bing News RSS honors `-site:` (compare base vs `-site:` result hosts); (c) report **photo-bearing distinct-host count** before/after merge (the R1 metric — NOT plain distinct hosts); (d) wall-clock the **full `getFeed` cold path** (enrich + `levelHeadlines` + image proxy), not just `fetchNewsItems`, against a stated budget. Hard gate: if photo-bearing hosts stays 1 after `-site:`, U1 has not met R1 — escalate to the deferred AI query-expansion, don't ship a relabelled single-source feed.
- **Patterns to follow:** the existing Bing fetch + title-dedup + `selectDiverse` + `runWithConcurrency` in [provider.ts](src/lib/teaching/news/provider.ts).
- **Test scenarios (probe):**
  - "astronomy" base query → report distinct hosts (falsification: is single-host brand-specific?).
  - "Space" base vs `-site:space.com` → the 2nd query returns photo-bearing items from other hosts (proves `-site:` honored).
  - "Space" merged → **photo-bearing distinct hosts ≥ 2** (the R1 gate), final count `min(9, merged)`, photo count not lower than today.
  - "electric cars"/"the economy" → still ≥ today's hosts/photos (no regression).
  - Full cold-path wall-clock within budget (one enrich wave); the 2nd Bing query erroring degrades to the base feed, never empties.
- **Verification:** probe shows ≥2 photo-bearing hosts incl. "Space" (or the gate escalates); `npx tsc --noEmit` green; downstream unchanged.

### U2. Compact / sticky header + "For you" label
- **Goal:** Compact, reachable search; optional subtle personalization label (R3).
- **Files:** `src/components/learn/ExploreFeed.tsx`; possibly `src/app/(app)/learn/page.tsx`; possibly `messages/*/learn.json` only if a new string is added (prefer reusing existing copy → keep i18n parity green).
- **Approach:** per KTD2 — smaller mobile H1; `sticky` search with `bg-[#fdfcf8]/90 backdrop-blur-md` (solid fallback) + safe-area top that clears the NavPill; chips beneath. Fold the "For you · {topic}" label with its four states (stored-interest / search-override / loading / no-interest) into the existing "Latest on" line. A flag from the page indicates whether `initialTopic` came from stored interests vs a default.
- **Test scenarios:** mostly visual. `Test expectation: none — layout/styling`, plus: stored-interest user → "For you · {topic}"; search override → "Latest on {topic}"; loading → no label; no-interest → no label; first card visible above the fold; search stays pinned on scroll; no overlap with NavPill/tab bar.
- **Verification:** `npx tsc --noEmit` + `npm run build` + `npm run i18n:check` green; preview compact + sticky on mobile, unchanged on desktop.

### U3. Edge-to-edge cards + native rhythm
- **Goal:** Full-bleed mobile feed without horizontal overflow (R4).
- **Files:** `src/components/learn/ExploreFeed.tsx` (feed list + skeleton wrapper); `src/components/learn/NewsCard.tsx` (border at full-bleed); possibly `src/app/(app)/learn/page.tsx` / `src/app/globals.css` (the `overflow-x` guard).
- **Approach:** per KTD3 — robust break-out idiom, defensive `overflow-x: hidden`, drop the card border at mobile full-bleed (keep radius + `shadow-soft`), tighter gaps. Skeleton matches.
- **Test scenarios:** `Test expectation: none — layout/styling`, plus a width check: at 360/390/430px, `document.documentElement.scrollWidth === clientWidth` (no horizontal scroll); cards span the viewport on mobile, contained + bordered on desktop; skeleton matches.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; mobile-emulation probe (reuse `active/mobile-shot.mjs`) confirms no sideways scroll.

### U4. Native touch feel (CSS-only)
- **Goal:** Feed→article + scrolling feel native, with a transition that always renders (R5).
- **Files:** `src/app/(app)/learn/read/[id]/*` (reader entrance `rise-in`), `src/components/learn/ExploreFeed.tsx` (overscroll/momentum), `src/app/globals.css` if a new keyframe/selector is needed, `src/lib/motion.ts` (reduced-motion gate).
- **Approach:** per KTD4 — reader enters via the existing `rise-in` (no View Transitions, no new dep); `overscroll-behavior: contain` + momentum on the feed; rely on the shell's existing bottom safe-area (don't double); keep the `:active` press. Reduced-motion via `motion.ts`.
- **Test scenarios:** `Test expectation: none — interaction/styling`, plus: tapping a card navigates and the article visibly eases in; the feed scrolls with momentum and doesn't rubber-band the whole page; the last card isn't hidden behind the tab bar; reduced-motion (via `motion.ts`) yields no entrance animation.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; preview feels app-like on a real phone.

## Sequencing & dependencies

Phase A — **U1** (source variety, probe-first + gated; independent, highest value). Phase B — **U2, U3, U4** (mobile-native; all `ExploreFeed`/feed-surface edits, **independent of each other** — U2's sticky-header tuning can run long without blocking U3/U4, so they may land in parallel/any order). U1 and the native units don't share logic.

## Risks & dependencies

- **`-site:` ignored by Bing RSS** → the photo-bearing-variety lever fails; because the selector is photo-first, no photoless fallback fixes the top. Mitigation: the KTD1-gate (probe measures *photo-bearing* hosts; escalate to deferred AI query-expansion if it stays 1). This is the plan's #1 risk and is now a hard gate, not a footnote.
- **Single-host may be a brand-query artifact** — the probe's falsification step ("astronomy" base query) decides whether `-site:` is even needed broadly.
- **Cold-load latency** — the real cost is enrich (kept to one wave by bounding the pool) + `levelHeadlines` (now over a slightly larger pool) + image proxy; the probe measures the **full** cold path against a budget. Hidden from repeat visits by the 1h cache, but the first visitor (incl. a demo on a fresh topic) pays it.
- **Edge-to-edge overflow** — mitigated by the self-centering idiom + the defensive `overflow-x` guard + the width probe.
- **Sticky header on cream** — needs the backdrop-blur/solid fill or cards bleed through; the top offset must clear the NavPill on iOS.

## Deferred to implementation

- Dominant-host threshold (~50%) and the merged-pool cap (one enrich wave) — tuned via the U1 probe + the cold-path budget.
- Whether `-site:` fires always or only on detected domination (probe decides; brand-name topics may be the only ones that need it).
- Final header sizes / sticky offset, edge-to-edge margin math, and gap rhythm — tuned on the preview.
