---
status: completed
date: 2026-06-27
slug: keyless-topic-search-feed
title: Keyless any-topic news feed (search bar), fast-first
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
---

# Keyless any-topic news feed — type any topic, real news appears, no API key, FAST

## Problem frame

The Learn feed already has a search input ([ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx#L77-L91): type a topic, press enter, the feed reloads). Two problems with the **source**, not the UI:

- It calls **NewsData.io**, which needs `NEWSDATA_API_KEY` ([provider.ts](src/lib/teaching/news/provider.ts#L30-L31) throws without it). The user wants **no API key to any news website**.
- `qInTitle` is noisy and breaks down for free-form queries ("electric cars", "the economy", "K-pop").

Goal: type **any** topic → the most interesting current real news appears, **zero news API key**, and the feed shows **fast** (the user's explicit bar: "as snappy as exercise generation, don't spend a lot of time on gen"). The whole existing leveling / image-cache / gloss / reader / conversation pipeline stays unchanged.

Feasible because **keyless news search exists**: GDELT's DOC 2.0 API (`api.gdeltproject.org/api/v2/doc/doc`) does full-text topic search across global news, returns JSON with direct article URLs + a lead image, no key. Google News RSS is a documented alternate.

## Speed model (the governing constraint)

The feature has two distinct moments. Keep heavy work out of the first one:

| Moment | What runs | Budget |
|---|---|---|
| **Feed build** (every search) | 1 GDELT fetch + **1 batched headline-leveling call**. NO per-article page fetches. Photos come from GDELT's `socialimage` (proxied). Cached 1h per topic+level. | ~1-3s cold, instant cached — matches `chatJson` exercise gen |
| **Article open** (only when a card is tapped) | `enrichArticle(url)` (real summary + better photo) → 1 body-leveling call. Already lazy + **cached forever** on the row. | ~2-4s once per opened article, with the existing loading state |

**The key change vs the first draft:** the per-article summary+photo enrichment (the user's "real summaries + photos" choice) moves from **feed-build** to **article-open**. The feed never waits on N page fetches, so it stays fast; opened articles still get real summaries — just lazily, once, cached. Photos still appear in the feed immediately via GDELT's `socialimage`. This gives speed AND richness with no real downside.

## Scope boundaries (non-goals)

- **Not** changing the reader, tap-to-gloss, vocabulary, language-graph, conversation, or reward pipelines — only the **source of feed items** changes (everything downstream of `fetchNewsItems(topic) → RawNewsItem[]` is untouched).
- **Not** republishing source article text. Copyright posture unchanged (KTD1 from the Teaching-Mode build): keep only title + url + source + image + a short meta summary as a **factual seed**, then AI-write an original leveled retelling, with attribution + a "read the original" link.
- **Not** full-article body extraction — only the publisher's OpenGraph/meta summary (1-3 sentences) as grounding.
- **Not** a new ranking algorithm beyond the source's relevance+recency sort.
- **Not** removing the interest chips — they stay as quick-pick suggestions.
- **Not** per-article fetching at feed-build time (the explicit speed decision above).
- **Not** a migration, a new env var, or a CSP change.

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| R1 | Type any free-form topic → relevant current real news appears | U1 (source), U4 (UX) |
| R2 | No news-website API key (drop the NewsData dependency) | U1, U5 |
| R3 | **Feed shows fast** — no per-article fetch at build; photos from GDELT socialimage; 1 batched headline call | U1, KTD-speed |
| R4 | Opened articles get a real summary-grounded body (lazy + cached) | U2 |
| R5 | A result with no fetchable summary still reads (headline-only fallback), never a hard failure | U2, U3 |
| R6 | Everything downstream of the provider seam is byte-unchanged | U1 (seam contract preserved) |
| R7 | On-brand loading + empty states | U4 (existing states reused) |
| R8 | Verified fast + working on the `feat/teaching-mode` preview | U5 |

## Key technical decisions

**KTD1 — Keyless source = GDELT DOC 2.0 (primary), Google News RSS (documented alternate).**
Keyless, clean JSON, **direct** article URLs (no Google redirect to decode), a `socialimage`, arbitrary full-text query with a relevance+recency sort. Query: `?query=<topic> sourcelang:english&mode=ArtList&format=json&maxrecords=20&sort=hybridrel&timespan=7d`. Google News RSS is the seam's fallback if GDELT is flaky in testing — not built up front. The `fetchNewsItems` seam means the source swaps without touching anything else.

**KTD2 — Enrichment is LAZY (article-open), not eager (feed-build).**
Feed photos = GDELT `socialimage` (proxied via the existing `cacheNewsImage`, real photos, zero extra fetch). The richer per-article `og:description` + `og:image` is fetched inside `getOrLevelArticle` the first time a card is opened, then cached forever on the row. So the feed is fast and opened articles are summary-grounded. `enrichArticle` is **time-boxed (~3s)**; if it doesn't return, the body levels headline-only and uses the GDELT image — so opening is bounded too.

**KTD3 — Headline-only leveling fallback.**
`levelArticleBody` gets a prompt branch: empty seed summary → write from the **headline alone** with cautious wording (stay general/accurate, no invented specifics). Guarantees every article reads, whether or not enrichment succeeded. `levelHeadlines` unchanged.

**KTD4 — No env var, no migration, no CSP change.**
GDELT + the article-page fetch are server-to-server (not browser) → CSP untouched (images still flow through the Supabase Storage proxy, the only browser-visible origin). `leveled_articles` + the `leveled-content` bucket already exist. `NEWSDATA_API_KEY` becomes unused — leave it or remove later; **nothing for the user to set**.

**KTD5 — Probe both the source and the enrichment hit-rate before trusting them.**
Throwaway node-24 probes: `active/probe-gdelt.mjs` (do arbitrary topics return ≥6 items with images?) and `active/probe-enrich.mjs` (what % of real URLs yield an og:summary+image?). Correctness is already guaranteed by the headline-only fallback; the probes confirm the feed is photo-rich and opened articles are usually summary-grounded.

## Implementation units

### U1 — Provider rewrite: GDELT keyless discovery (FAST, no enrichment)
- **Goal:** `fetchNewsItems(topic)` returns `RawNewsItem[]` from GDELT only — title, url, source(domain), `imageUrl = socialimage`, `description = ""`. No per-article fetch. Preserves the seam contract (R6). This alone delivers a fast keyless feed.
- **Files:** rewrite `src/lib/teaching/news/provider.ts`; probe `active/probe-gdelt.mjs`.
- **Approach:** query GDELT ArtList JSON (English, hybridrel, recent timespan); dedup by normalized title; cap ~9. Drop the old `description.length < 40` filter (description is now empty by design — the body is grounded later, on open). No throw when `NEWSDATA_API_KEY` is missing. Degrade to `[]` on GDELT error/empty (existing empty state).
- **Patterns to follow:** the existing dedup loop + `RawNewsItem` shape in [provider.ts](src/lib/teaching/news/provider.ts).
- **Test scenarios (probe):** `Space`, `electric cars`, `K-pop`, `the economy` each return ≥6 items with titles, direct URLs, and an image for most; a nonsense query degrades small/empty without throwing; print timing (should be ~1s).
- **Verification:** `node active/probe-gdelt.mjs` good; `npx tsc --noEmit` green; `getFeed`/`leveling` compile untouched.

### U2 — Lazy enrichment at article-open
- **Goal:** When an article is first opened, fetch its real summary + better photo, level the body from the summary, cache it (R4) — without slowing the feed.
- **Files:** create `src/lib/teaching/news/enrich.ts`; edit `src/lib/teaching/news/feed.ts` (`getOrLevelArticle`); probe `active/probe-enrich.mjs`.
- **Approach:** `enrichArticle(url)` = `fetch(url, { redirect:"follow", headers:{ "user-agent": <desktop UA> }, signal: AbortSignal.timeout(3000) })`, HTML only, regex-extract `og:description` / `<meta name=description>` and `og:image` (absolute), decode entities, graceful `{null,null}`. No DOM lib (no-dep ethos). In `getOrLevelArticle`, before leveling a not-yet-leveled body: call `enrichArticle(source_url)`; pass `description = summary ?? raw_description ?? ""` to `levelArticleBody`; if `og:image` came back and the row has no image yet, proxy it via `cacheNewsImage` and update the row. Cached forever after first open.
- **Patterns to follow:** graceful-null + content-type guard of [imageCache.ts](src/lib/teaching/news/imageCache.ts); the existing lazy-level-then-cache flow already in [feed.ts](src/lib/teaching/news/feed.ts#L127-L140).
- **Test scenarios (probe):** real URL with og:description → sentence-length summary + image; paywall/timeout/non-HTML → `{null,null}`; print summary/image hit-rate across ~10 real GDELT URLs.
- **Verification:** `node active/probe-enrich.mjs` shows a healthy hit-rate; opening an article on the preview returns a summary-grounded body within budget; `npx tsc --noEmit` green.

### U3 — Headline-only leveling fallback
- **Goal:** Level a body from the headline alone when enrichment returned no summary, so every article reads (R5).
- **Files:** edit `src/lib/teaching/news/leveling.ts` (`levelArticleBody`).
- **Approach:** branch the prompt on empty `description`: cautious headline-only wording (stay general, accurate, no invented specifics) vs today's grounded wording. Confirm `getOrLevelArticle` tolerates `""`.
- **Patterns to follow:** the existing two-mode prompt style in [leveling.ts](src/lib/teaching/news/leveling.ts).
- **Test scenarios:** a throwaway probe levels one item with a summary and one without → both ≥2 non-empty paragraphs + a leveled title; headline-only reads accurate/general.
- **Verification:** probe reads well at A2 and B2; `npx tsc --noEmit` green.

### U4 — Search-bar UX polish
- **Goal:** Make the existing search read like a real "search anything" bar and acknowledge the typed topic (R1, R7).
- **Files:** edit `src/components/learn/ExploreFeed.tsx`.
- **Approach:** clearer placeholder with example free-form topics; reflect the active searched topic in the heading ("News about “electric cars”"); keep chips as quick suggestions; keep the existing skeleton + `EmptyTopic`. No data-layer change. New visible strings stay hardcoded English (Learn shell not yet i18n'd — add **no** new keys to keep parity green).
- **Patterns to follow:** the current form + chips + tabs in [ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx).
- **Test scenarios:** type a free-form topic → feed reloads; heading reflects it; empty result shows `EmptyTopic`; chips still switch.
- **Verification:** manual on preview; `npx tsc --noEmit` + `npm run build` green.

### U5 — Cleanup, NewsData removal, fast end-to-end verify
- **Goal:** Fully keyless, fast, green on `feat/teaching-mode` (R2, R3, R8).
- **Files:** `provider.ts` (no `NEWSDATA_API_KEY` refs); a one-line note in [.claude/CLAUDE.md](.claude/CLAUDE.md) that the Teaching feed is keyless + fast (GDELT feed, lazy og: enrichment on open).
- **Approach:** grep `NEWSDATA` in `src/` → zero live hits; `npm run build` + `npm run i18n:check` green; commit per unit; push; poll preview to READY; verify via runtime logs that a freshly typed topic `POST /learn 200` returns fast and `GET /learn/read/<id> 200` renders, no errors. Eyeball that the feed appears in a couple of seconds.
- **Verification:** preview READY, clean error sweep, a hand-typed topic returns a fast photo-rich readable feed.
- **Execution note:** the standing repo rule authorizes commit+push per change on this branch; verify on the preview, not localhost.

## Sequencing & dependencies

U1 (GDELT provider, fast feed — shippable on its own) → U2 (lazy enrichment on open) → U3 (headline-only safety net) → U4 (UX polish) → U5 (verify). U1 alone already gives a fast keyless feed; U2/U3 add the rich, grounded reading; U4 is light; U5 ships.

## Risks & implementation-time unknowns

- **GDELT relevance for casual single-word topics** can be noisy. Mitigation: `sourcelang:english`, `sort=hybridrel`, recent `timespan`; tune in U1; Google News RSS alternate if needed. *(Resolve via the U1 probe.)*
- **GDELT socialimage missing/low-quality** for some items → gradient fallback in the feed; the better og:image lands on open. Accepted.
- **og:summary hit-rate** unknown until the U2 probe; headline-only fallback covers correctness regardless.
- **Publisher blocks server fetch (403/consent)** on open → headline-only body + GDELT image. Accepted.
- **GDELT rate-limit / transient 5xx** → degrade to empty/loading for that load; 1h cache shields repeats; consider a 1-retry.
- **Feed cache TTL** is 1h; raising it increases cache-hit speed at the cost of freshness — a tuning knob, not a change here.

## Deferred to implementation

- GDELT query tuning (timespan, maxrecords, tone/domainrank quality filter).
- Whether to add a 1-retry on GDELT 5xx, or wire the Google News RSS secondary at all (only if GDELT is flaky in U1 testing).
- The exact `enrichArticle` timeout (start 3s) and whether to parallelize enrich + a speculative headline-only level on open for even faster first paint.
- Final placeholder/heading copy in U4.
