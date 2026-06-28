---
status: completed
date: 2026-06-28
slug: learn-feed-polish
title: Learn feed polish — source diversity + cream cards + native feel
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
deepened: 2026-06-28
---

# Learn feed polish — vary sources, cream cards, more mobile-native

## Problem frame

The keyless Learn feed ([feed.ts](src/lib/teaching/news/feed.ts) + Bing News RSS in [provider.ts](src/lib/teaching/news/provider.ts), Google-Discover-style cards in [NewsCard.tsx](src/components/learn/NewsCard.tsx)) works, but three presentation problems remain:

1. **One source label dominates.** Bing returns many *distinct-title* articles from the same publisher, so a topic feed reads like one outlet (space.com for "Space", msn.com generally). Title-only dedup ([provider.ts](src/lib/teaching/news/provider.ts) `seen` set) correctly removes duplicate titles but does nothing about same-host repetition — the user's complaint is the repeated **source label**, not duplicate stories.
2. **The cards clash with the app.** The Discover cards are near-black (`#1d1d1a`); against the cream/warm app they look like a foreign dark widget. Chosen direction: **light cream cards with a dark serif headline** (image-on-top / headline-below structure stays; only the surface flips light).
3. **Still slightly desktop-ish.** Single column is already in place; this is a light polish of spacing, tap feedback, skeleton, and the section header so the feed feels app-native.

## Scope boundaries (non-goals)

- **Not** changing the keyless source (still Bing News RSS), the AI leveling, the `leveled_articles` cache, the image proxy, the reader, or the conversation flow.
- **Not** changing the provider seam contract (`fetchNewsItems(topic) → RawNewsItem[]`) — only the dedup/ordering/selection inside it.
- **Not** adding per-source favicons (CSP blocks non-Supabase images — keep the letter-avatar).
- **Not** a migration, env var, or CSP change.

### Deferred to follow-up work

- Detecting + dropping brand-logo og:images (aol.com → logo) to a clean gradient tile by inspecting image dimensions — a separate image-quality pass. U2's inset ring (KTD2) makes a white-logo image *bounded* on cream in the meantime, so it no longer reads as a missing-image state.

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| R1 | No single source label dominates a topic feed, **without** reducing the item count or photo count vs today | U1 |
| R2 | Cards are light/cream and blend with the app; dark serif headline under the image; legible on every photo incl. white-background logos | U2 |
| R3 | Feed reads more mobile-native (press feedback, light skeleton, header reveal, chip loading) | U3 |
| R4 | The provider seam contract and everything downstream are unchanged | U1 |

## Key technical decisions

**KTD1 — Source diversity = a per-host cap applied AFTER photo-first ordering, as a count-preserving backfill (never a hard filter).** This is the corrected algorithm (the naive "cap then sort" strips photo-bearing tiles and can thin the feed). Pipeline inside `fetchNewsItems`, after the parallel enrich builds items each carrying its resolved publisher `host` (`item.source = e.host ?? "News"`):

1. **Order photo-first** (photo+summary, then photo-only, then headline-only) — photo presence is the highest-priority key.
2. **Per-host cap as a two-pass fill:** pass 1 walks the photo-first order and admits up to `PER_HOST_CAP` (default 2) items per host; if the result is `< MAX_ITEMS`, pass 2 relaxes (admits the 3rd, 4th… per host, still in photo-first order) until `MAX_ITEMS` or items run out.
3. **Invariant (must hold, asserted by the probe): `result.length === min(MAX_ITEMS, enriched.length)`** — capping only *reorders toward label diversity*, it never reduces the feed below what it would otherwise show, and never lowers the photo count.

Unknown-host items (`source: "News"`, enrich failed → no photo/summary) are **not** collapsed together (they're distinct outlets we couldn't resolve) **and** are not promoted over photo-bearing items — they only appear in pass-2 backfill, so label diversity never costs photos. **Probe the real host histogram FIRST** (execution note): if a single host like `msn.com` dominates because it *aggregates* distinct AP/Reuters/CNBC stories, decide from the data whether to exempt known-aggregator hosts (`msn.com`, `news.yahoo.com`, `news.google.com`) from the cap — the count-preserving backfill already prevents the worst case, so exemption is a tuning call, not a correctness fix. Pure ordering/selection change inside the seam → `RawNewsItem` and everything downstream untouched (R4).

**KTD2 — Light cream card.** Flip the card surface from near-black to the app's card tone, as a **single color cluster** (one `bg` + `border` + `text` group) so a cream↔dark revert is a 3-line change, not a re-layout (de-risks a possible flip): cream background `#FEFEFA`, the app's hairline border `#DED8CF` (the real `Card.tsx` token — not `#E6DCCD`), `.hover-lift`. Image-on-top (`aspect-[16/10]`, rounded top, `object-cover`) with a **`ring-1 ring-inset ring-black/[0.06]` on the image container** so a white-background logo image stays visibly bounded on cream (the cream-on-white invisible-edge fix). Then a **dark Fraunces headline** (`#2C2C24`, `font-display`, `line-clamp-3`) and a muted source row: moss-tinted letter-avatar + source + read-time at **`#65645C`** (one step darker than `--muted-foreground` `#78786C`, which sits at the ~4.47:1 AA boundary at 13px). A whole-card **`:active` press state** (`active:scale-[0.98] active:opacity-90 transition-[transform,opacity] duration-100`) because `.hover-lift` is `@media (hover:hover)`-gated and gives no touch feedback. Gradient fallback for a missing image stays.

**KTD3 — Native-feel polish, kept light.** Single-column `space-y`; the `FeedSkeleton` re-tokenized to the **light** card shape (card `#FEFEFA`, image placeholder `#EDE8E1`, text-line placeholders `#E6DCCD` — the current dark `#1d1d1a`/`white/5` tokens are invisible on cream); the "Latest on … · A1 level" line wrapped in the existing `.reveal` class so it fades in instead of snapping after load; chips/search row gets `pointer-events-none opacity-60` while `loading` so a mid-load tap signals responsiveness (the race is already handled by the `cancelled` flag). Trim the page H1 scale on mobile only if it crowds the feed (decide on the preview).

## Implementation units

### U1. Source diversity (count-preserving per-host cap) in the provider
- **Goal:** No single source label dominates a topic feed (R1) without reducing item or photo count, seam contract unchanged (R4).
- **Files:** `src/lib/teaching/news/provider.ts`; probe `active/probe-diversity.mjs`.
- **Approach:** per KTD1 — photo-first order → two-pass per-host fill (cap 2, relax to fill) → `slice(MAX_ITEMS)`, holding the `result.length === min(MAX_ITEMS, enriched.length)` invariant. Raise `CANDIDATES` to ~18-20 **and** `ENRICH_CONCURRENCY` (8 → ~12) together so enrichment stays ~2 waves (no worst-case latency regression). Keep dedup-by-title. No change to `RawNewsItem`.
- **Execution note:** characterization-by-probe — run `active/probe-diversity.mjs` FIRST to print, per topic, the host histogram + per-host max + final count + wall-clock latency, BEFORE finalizing the cap value and the aggregator-exemption decision. Don't ship a cap the histogram says hurts.
- **Patterns to follow:** the existing dedup loop + photo-first split (`withPhoto`/`withoutPhoto`) in [provider.ts](src/lib/teaching/news/provider.ts); `runWithConcurrency` for enrich.
- **Test scenarios (probe):**
  - "Space", "electric cars", "the economy" → **final count stays at `min(9, enriched)`** (NOT just "non-empty") and per-host max ≤ cap for mainstream topics.
  - The number of **photo-bearing items in the result does not drop** vs today's pipeline for the same topic (label diversity costs no photos).
  - A dominant host's surviving items are its **photo-bearing** ones, not its top-2-by-relevance.
  - Wall-clock enrichment time at the new CANDIDATES/CONCURRENCY is not materially worse than today (~2 waves).
  - A thin/niche topic still returns the full available set (cap never empties).
- **Verification:** probe shows more distinct source labels, no domination, count + photo-count preserved, latency flat; `npx tsc --noEmit` green; downstream compiles unchanged.

### U2. Light cream NewsCard
- **Goal:** Cards blend with the cream app; dark serif headline under the image; legible over any image incl. white-logo (R2).
- **Files:** `src/components/learn/NewsCard.tsx`.
- **Approach:** restyle per KTD2 — single-token cream surface + `#DED8CF` border + `.hover-lift`, `aspect-[16/10]` image on top with an inset ring, dark `font-display` headline (`line-clamp-3`), muted `#65645C` source row with a moss letter-avatar, whole-card `:active` press state. Keep the whole-card `<Link>` tap target, `group-hover` image zoom, gradient fallback, and `onError` swap.
- **Patterns to follow:** [Card.tsx](src/components/ui/Card.tsx) surface tokens (`#FEFEFA`, border `#DED8CF/60`, `.hover-lift`); the existing `:active` pattern on `reading-option`/`submit-btn` in [globals.css](src/app/globals.css); the existing NewsCard structure.
- **Test scenarios:** `Test expectation: none — pure styling.` Visual on preview: headline crisp dark-on-cream; card reads as part of the app; a white-background logo image is visibly bounded by the ring (not a missing-image look); gradient fallback still shows; long titles clamp at 3 lines; a tap visibly depresses the card.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; preview cards match the cream aesthetic, all four image cases (photo / white-logo / dark image / no-image) read cleanly.

### U3. Feed layout native polish
- **Goal:** The feed feels app-native (R3).
- **Files:** `src/components/learn/ExploreFeed.tsx`.
- **Approach:** keep single-column `space-y`; re-tokenize `FeedSkeleton` to the light card shape (`#FEFEFA` card, `#EDE8E1` image placeholder, `#E6DCCD` text lines — pulse kept); wrap the "Latest on … · level" header in `.reveal`; add `pointer-events-none opacity-60` to the chips/search row while `loading`. Trim the page H1 mobile scale only if it crowds (preview call). No data-layer change. No new i18n keys (Learn shell is English).
- **Patterns to follow:** current header/search/chips/tabs structure + `.reveal` usage elsewhere in the app; the `loading` flag already in [ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx).
- **Test scenarios:** `Test expectation: none — layout/styling.` Visual: skeleton is clearly visible on cream (not a blank rectangle) and matches the new light cards; header fades in after load (no snap/shift); tapping a chip mid-load dims the row; nothing overflows on a phone width.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; preview reads clean + responsive on mobile.

## Sequencing & dependencies

U1 (provider, independent — probe-first) → U2 (card restyle) → U3 (layout + skeleton, depends on U2's card shape). U2+U3 are the visible change; U1 is back-end selection. All three ship together (one preview).

## Risks & dependencies

- **Bing returns mostly one host (incl. aggregators like msn.com) for a topic.** The count-preserving backfill (KTD1) guarantees the feed never thins and photos are never traded for labels; the probe-first step decides whether to exempt aggregator hosts. This is the main correctness risk and is mitigated by the invariant + probe.
- **More candidates → enrichment latency.** Mitigated by bumping `ENRICH_CONCURRENCY` with `CANDIDATES` (stay ~2 waves); probe measures wall-clock. Cold-load only (cached 1h).
- **Cream cards reduce photo "pop"** vs the dark surface, and reduce figure/ground on a photo feed. Mitigated by the image inset ring + border + shadow, and by keeping the surface a single token so a revert is cheap if the user flips.
- **Unknown-host items** (enrich failed) can't be domain-deduped; they pass through but only backfill, never displacing photo-bearing items.

## Deferred to implementation

- Final `PER_HOST_CAP` value (start 2) and whether to exempt aggregator hosts — decided from the probe's host histogram.
- Exact `CANDIDATES`/`ENRICH_CONCURRENCY` pair (start ~18/12) — tuned against the probe's wall-clock.
- Whether the page H1 needs the mobile scale trim (decide on the preview).
