---
title: "fix: Learn feed image coverage + cold-load speed"
status: completed
date: 2026-06-30
type: fix
branch: feat/teaching-mode
---

# fix: Learn feed image coverage + cold-load speed

## Summary

Some Learn news cards never load a photo (they show the gray-blue gradient fallback), and a cold feed is slow to appear. A probe of the live Bing News RSS feed found the root cause of both: **every Bing item already ships a usable thumbnail (`<News:Image>`) and a source name (`<News:Source>`), but the provider parser drops them** — it only looks for `url="….jpg"` attributes, which Bing never uses. So the photo depends entirely on a per-publisher `enrich.ts` HTML fetch that succeeds ~40-50% of the time on Vercel's egress IPs (publisher bot-blocking), and that same enrich wave is the dominant cold-load cost because it runs serially before headline leveling.

Fix in two moves: (1) capture Bing's thumbnail + source + description so every Bing item has a guaranteed photo and source without touching the publisher; (2) decouple the photo from enrich so the enrich wave and `levelHeadlines` can overlap and the enrich timeout can drop. Niche-feed image parsing is broadened by the same regex change.

This is scoped to the feed pipeline in `src/lib/teaching/news/`. It does not change the article-reader, leveling prompts, the CSP, or any schema.

---

## Problem Frame

The Learn explore feed ([src/components/learn/ExploreFeed.tsx](../../src/components/learn/ExploreFeed.tsx)) renders cards from `getFeedAction` / `getForYouFeedAction`. A card with no `image` falls back to a gradient block ([src/components/learn/NewsCard.tsx](../../src/components/learn/NewsCard.tsx) line ~45). Two reported symptoms:

1. **"Some news not loading"** — photoless cards. The feed's only image sources today are (a) `enrich.ts` reading the publisher's `og:image`, and (b) an RSS-image fallback regex in `provider.ts` that requires a `.jpg/.png/.webp` URL attribute. Probe result: **0 of 12** Bing items match that regex (Bing puts the image in a `<News:Image>` element with an extension-less `bing.com/th?id=…` URL), so the RSS fallback never fires for Bing items, and the photo rests entirely on `enrich.ts`. On Vercel datacenter IPs many publisher fetches are bot-blocked or time out → photoless card.

2. **"Make all news load faster"** — cold-load latency. Per topic the cold path runs `expandQueries` (AI) → an enrich wave of up to 20 publisher HTML fetches (each up to 4.5 s, the wave waits for the slowest) → `levelHeadlines` (AI) → image proxy, **largely serial**. The for-you feed multiplies this across topics (concurrency 2, 12 s per-topic timeout). The warm-cache path is already fast; this plan targets the cold path.

### Probe findings (grounding)

- Bing News RSS for "space" returned 12 items, **12/12** carrying `<News:Image>http://www.bing.com/th?id=…&pid=News</News:Image>` plus `<News:Source>` (e.g. "Space.com"), `<News:ImageMaxWidth>` (2000-2560), and a `<News:ImageSize>` template `w={0}&h={1}&c=14`.
- The raw `th?id=…&pid=News` thumbnail is tiny (~4 KB). The **sized** variant `th?id=…&pid=News&w=1280&h=720&c=7` returns `200 image/jpeg`, **63 KB** — card-quality, under the proxy's 6 MB cap, content-type starts with `image/` so `cacheNewsImage` accepts it.
- On a residential IP, `enrich.ts` is fast (~300 ms/page, og:image present). The slowness + photoless gap is a **Vercel egress-IP** effect (bot-blocking), which the Bing thumbnail sidesteps entirely (bing.com's own CDN does not block its thumbnails).

---

## Requirements

- **R1.** Every Bing-sourced card shows a real photo whenever Bing provides a `<News:Image>` (~100% of Bing items), proxied through the existing Supabase bucket (no CSP change).
- **R2.** A failed/slow `enrich.ts` no longer costs a card its photo OR its source name — both degrade to Bing-provided values, not the gradient/"News" tier.
- **R3.** Cold per-topic load is faster: the enrich wave and `levelHeadlines` overlap, and the enrich timeout drops (safe because the photo no longer depends on enrich).
- **R4.** Niche-feed (Quanta, Ars, etc.) items get an image from their RSS media tags when present.
- **R5.** No regression: warm-cache path unchanged; quality of the publisher `og:image` is still preferred over the Bing thumbnail when enrich succeeds in time; copyright posture unchanged (image URL + headline + source only, never body text — KTD1); strict CSP unchanged.

---

## Key Technical Decisions

- **KTD1 — Bing `<News:Image>` (sized) is the guaranteed image base; publisher `og:image` is a preferred upgrade.** Parse `<News:Image>` per Bing item and rewrite it to a sized URL (`&w=1280&h=720&c=7`; the raw URL is ~4 KB and unusable). Final image = `enrich.og:image ?? bingThumbnail ?? null`. This keeps best-quality publisher heroes when enrich succeeds and guarantees a photo otherwise. *Rejected: dropping `enrich` entirely (Option B).* It is the biggest theoretical speed win but loses the higher-res publisher hero, the resolved publisher host/finalUrl, and — critically — niche-feed images (niche feeds are not Bing and have no `News:Image`). Option A keeps enrich as a thin upgrade layer, is reversible, and still fixes both reported problems. Trade-off accepted: a card that could have shown a higher-res publisher photo will sometimes show the (still good) Bing thumbnail when enrich is slow/blocked — a strict improvement over today's gray gradient.

- **KTD2 — Capture `<News:Source>` and Bing `<description>` so enrich failure never demotes an item.** Today `source` comes only from `enrich`'s resolved host (`e.host ?? "News"`); `"News"` drops the item into `rank.ts`'s unranked backfill tier. Bing already tells us the source ("Space.com") and a snippet description. Use them as fallbacks: `source = enrich.host ?? bingSource ?? "News"`; `summary = enrich.og:description ?? bingDescription ?? ""`. Now a bot-blocked enrich keeps the item fully ranked, photographed, sourced, and seeded for body leveling.

- **KTD3 — Decouple the photo from enrich → overlap enrich with `levelHeadlines`, and lower the enrich timeout.** Split the provider into a fast candidate fetch (Bing + niche + expand + merge, with thumbnail/source/description baked in) and the per-item enrich wave. In `feed.ts`, run `Promise.all([levelHeadlines(candidates), enrichWave(candidates)])` — they are independent (leveling uses titles + the Bing description seed). Lower the enrich timeout (4500 ms → 2500 ms): a miss now only forgoes the og:image *upgrade* and the fuller og:description, never the photo itself.

- **KTD4 — Trim the candidate pool modestly (20 → 14).** Enriching 20 full HTML pages to show 9 is wasteful now that the image no longer needs all of them. 14 still leaves headroom for interest ranking + per-host diversity. Conservative; keeps `rank.ts` count-preserving behavior intact.

---

## High-Level Technical Design

Cold-path data flow, before vs after:

```
BEFORE (serial; photo depends on enrich):
  fetchNewsItems(topic)
    ├─ expandQueries (AI) ∥ bing(base) ∥ niche
    ├─ bing(expanded queries)         [waits on expand]
    ├─ merge/dedup → 20 candidates
    └─ enrich wave (20 × ≤4.5s, wait slowest)   ← image ONLY from here (or null)
  → levelHeadlines (AI)               [serial, after enrich]
  → rank → select 9 → proxy 9 → store

AFTER (overlapped; photo guaranteed from Bing):
  fetchCandidates(topic)   [fast — no publisher fetch]
    ├─ expandQueries (AI) ∥ bing(base) ∥ niche
    ├─ bing(expanded) → merge/dedup → 14 candidates
    └─ each Bing candidate already carries: sized thumbnail, source name, description
  → Promise.all([
        levelHeadlines(candidates),         ┐ overlap
        enrichWave(candidates, 2.5s)        ┘ (upgrade only: og:image, og:desc, host)
     ])
  → merge: image = og ?? bingThumb; source = host ?? bingSource ?? "News"; summary = ogDesc ?? bingDesc ?? ""
  → rank → select 9 → proxy 9 → store
```

The merge fallbacks (`?? bing…`) are the load-bearing reliability change: every field has a Bing-provided floor, so enrich is now a best-effort upgrade rather than a hard dependency.

---

## Implementation Units

### U1. Capture Bing thumbnail, source, and description in the provider parser

**Goal:** Stop dropping the image/source/description data Bing already hands us, and broaden the niche-feed image parse. This alone fixes R1/R2/R4 for the image base.

**Requirements:** R1, R2, R4.

**Dependencies:** none.

**Files:**
- `src/lib/teaching/news/provider.ts` (modify)

**Approach:**
- Extend the `Candidate` shape with `thumb: string | null`, `sourceName: string | null`, `description: string | null`.
- In `parseRssItems` (or a Bing-specific parse path), extract per item:
  - `<News:Image>…</News:Image>` → decode entities → if present, rewrite to a sized URL by appending `&w=1280&h=720&c=7` (these `th?id=…&pid=News` URLs accept w/h/c sizing; raw is ~4 KB, sized is ~63 KB card-quality). Guard: only append if not already sized.
  - `<News:Source>…</News:Source>` → `sourceName`.
  - `<description>…</description>` → strip CDATA + decode → `description` (the factual seed; may be empty).
- Broaden the existing image regex so **niche** RSS items (Quanta/Ars/Undark/etc.) yield an image: also match `<media:content url="…">`, `<media:thumbnail url="…">`, and `<enclosure url="… type="image/…">`, and drop the hard `.(jpg|png|webp)` extension requirement for those tags (validate it looks like an image via the tag type or a path heuristic).
- Keep `rssImg`/`thumb` resolution order: a parsed `<News:Image>` (Bing) OR a niche media tag → `thumb`.
- In the returned `RawNewsItem` mapping, thread the new fields through so the feed can use them as fallbacks (the merge lives in U2). For this unit, `fetchNewsItems` may continue to enrich inline; the only behavior change is that `imageUrl`/`source`/`description` now fall back to the Bing values (`e.imageUrl ?? c.thumb`, `e.host ?? c.sourceName ?? "News"`, `e.summary ?? c.description ?? ""`).

**Patterns to follow:** the existing `decodeEntities` / `stripCdata` helpers in `provider.ts`; the graceful-null style throughout (never throw on a parse miss).

**Test scenarios** (node-probe-checkable; this repo has no test runner — verify with a throwaway `active/probe-*.mjs` importing the parse function, per the project's node-probe recipe):
- A real Bing `<item>` block → parsed candidate has a non-null `thumb` ending in `&w=1280&h=720&c=7`, `sourceName === "Space.com"`, non-empty `description`. *Covers R1, R2.*
- A Bing item whose `<News:Image>` is absent → `thumb` is null, no crash, other fields parse.
- A niche RSS `<item>` with `<media:content url="…/photo.jpg">` (and one with an extension-less `<media:thumbnail>`) → `thumb` non-null. *Covers R4.*
- An item with neither News:Image nor media tag → `thumb` null (degrades to gradient, as today).
- Entity-encoded `&amp;` inside the `th?id=` URL → decoded correctly so the proxied URL is valid.

**Verification:** the probe shows ~12/12 Bing items now carry a `thumb`; build stays green (`npx tsc --noEmit`).

---

### U2. Decouple photo from enrich: overlap leveling with the enrich wave, lower the timeout, merge with Bing fallbacks

**Goal:** Make the cold path faster and robust to enrich failure (R3, R5), using the Bing-provided fields from U1 as the guaranteed floor.

**Requirements:** R2, R3, R5.

**Dependencies:** U1.

**Files:**
- `src/lib/teaching/news/provider.ts` (modify — split fast candidate fetch from the enrich wave)
- `src/lib/teaching/news/feed.ts` (modify — orchestrate the overlap + merge)
- `src/lib/teaching/news/enrich.ts` (modify — timeout)

**Approach:**
- **Provider split:** expose a fast `fetchCandidates(topic): Candidate[]` (Bing base + expanded + niche, merge/dedup, thumbnail/source/description baked in — **no** publisher enrich). Keep `enrichArticle` per-item. `fetchNewsItems` can either remain (candidates + inline enrich, used by U1's interim path) or be retired once `feed.ts` orchestrates directly — pick whichever keeps the diff smallest; the orchestration owner is `feed.ts`.
- **Feed overlap:** in `getFeed`, after fetching candidates, run `Promise.all([levelHeadlines(candidates, level), enrichWave(candidates)])`. `enrichWave` = `runWithConcurrency(candidates, ENRICH_CONCURRENCY, c => enrichArticle(c.link))`.
- **Merge with Bing fallbacks** (KTD2): per candidate `i`, `image = enriched[i].imageUrl ?? candidates[i].thumb`; `source = enriched[i].host ?? candidates[i].sourceName ?? "News"`; `summary = enriched[i].summary ?? candidates[i].description ?? ""`; `url = enriched[i].finalUrl ?? candidates[i].link`. Feed the merged `{title, description: summary, source, url, imageUrl: image}` into the existing `rankAndSelect` + `cacheNewsImage` + upsert flow unchanged.
- **`levelHeadlines` input:** it already takes `RawNewsItem[]` with `title` + optional `description`. Pass the candidates with their Bing `description` as the seed so leveling has a hint even though enrich runs in parallel (no quality regression vs today's enriched-summary hint for Bing items; niche items keep their RSS description).
- **Lower enrich timeout** in `enrich.ts`: `AbortSignal.timeout(4500)` → `2500`. A timeout now only forgoes the og:image upgrade + fuller summary; the Bing floor covers both.
- **Trim pool** (KTD4): `CANDIDATES` 20 → 14; keep `ENRICH_CONCURRENCY` ≥ pool so it stays one wave.

**Patterns to follow:** `runWithConcurrency` (already imported), the existing `Promise.all` overlap pattern used elsewhere in the codebase (e.g. submit-time verify+explain), graceful `?? null` merges.

**Test scenarios:**
- **Merge fallback (no enrich):** given candidates with `thumb`/`sourceName`/`description` set and an enrich result of all-nulls (simulating Vercel bot-block), the merged items have `image === thumb`, `source === sourceName` (not "News"), `summary === description`. Then `rankAndSelect` keeps them in the ranked tier (not backfill). *Covers R2, R5.* (node-probe against the merge function + `rankAndSelect`.)
- **Enrich upgrade wins:** when enrich returns an og:image + host, the merged `image`/`source` use the enriched values (publisher quality preferred). *Covers R5/KTD1.*
- **Overlap timing (structural):** `levelHeadlines` and the enrich wave both start before either resolves (assert via two timestamps in a probe with stubbed async fns) — confirms they are not serial. *Covers R3.*
- **Empty pool / all-niche / Bing-down:** `fetchCandidates` returns `[]` → `getFeed` returns `[]` (unchanged empty-state behavior); a Bing-down topic that still has niche items produces a feed from niche candidates.
- **Warm-cache untouched:** the early-return cache branch in `getFeed` is not on the changed path — confirm the cached `.select(...)` mapping still returns the same shape. *Covers R5.*

**Verification:** `npx tsc --noEmit` green; a cold `getFeed`-shaped probe (or the preview) shows photos on ~all cards and a visibly faster fill; the warm path is unchanged.

---

### U3. Build, deploy to preview, and verify on Vercel

**Goal:** Confirm the fix lands where the gray cards actually appear (Vercel egress IPs), since local enrich does not reproduce the bot-block.

**Requirements:** R1, R3 (live confirmation).

**Dependencies:** U1, U2.

**Files:** none (verification only).

**Approach:**
- `npm run build` locally (type-check + build) before pushing — never burn a Vercel build on code that doesn't compile.
- Commit + push `feat/teaching-mode`; wait for the preview deploy READY; open `/learn`.
- Confirm: (a) the gray-gradient cards from the screenshot now show photos; (b) the feed fills faster on a cold topic (search a fresh topic to force cold — the per-topic cache serves old rows for an hour, so use a never-searched term); (c) Vercel runtime logs show no new errors from the feed action.
- If Vercel egress still blocks the `th?id=` proxy fetch (unlikely — it's bing.com's CDN, not a publisher), the card degrades to the gradient exactly as today (no regression).

**Test expectation:** none — manual preview verification (no test runner in this repo). Provide the preview URL + the test login (`test@nexuswork.app` / `NexusDemo2026!`) per the project's post-change check.

---

## Scope Boundaries

**In scope:** the feed cold-path image coverage + latency in `src/lib/teaching/news/{provider,feed,enrich}.ts`.

**Deferred to Follow-Up Work:**
- Dropping per-publisher enrich entirely (Option B) for max speed + a Bing-only feed — bigger bet, loses publisher image resolution + niche-feed enrichment; revisit if cold latency is still a complaint after this change.
- Parsing the real publisher URL out of the Bing `apiclick.aspx?…&url=` link to harden cross-topic dedup when enrich's `finalUrl` is null.
- For-you concurrency / topic-budget tuning (the per-topic speedups here already reduce it; restructuring the blend is riskier).
- Higher-quality Bing thumbnails via `News:ImageMaxWidth/Height` instead of a fixed 1280×720 (current size is already card-quality).

**Outside scope:** article-reader load failures (`getOrLevelArticle` returning null), leveling prompt/quality, CSP, schema/migrations.

---

## Risks & Mitigations

- **The `th?id=` proxy fetch is blocked from Vercel egress.** Low risk — it is bing.com's own thumbnail CDN, not a publisher with bot defenses. Mitigation: the existing `cacheNewsImage` returns null on failure → card degrades to today's gradient (no regression). Verified in U3.
- **Bing thumbnail is lower-res than a publisher hero.** Accepted (KTD1): enrich's og:image is still preferred when it wins within 2.5 s; the thumbnail only fills gaps that are currently gray gradients — a strict improvement.
- **Lowering the enrich timeout reduces og:image/summary upgrade rate.** Acceptable: the Bing floor (image + description) covers both, and the summary is only a leveling seed.
- **More items now have photos → more `cacheNewsImage` uploads per cold feed (≤9, was ~4-5).** Already parallel (`Promise.all`) and cached after first build; net acceptable.
