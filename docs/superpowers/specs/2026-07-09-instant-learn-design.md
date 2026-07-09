# Instant Learn — personalized pre-warming + article bank

**Date:** 2026-07-09
**Status:** Approved design (Alex), pending implementation plan
**Branch:** `feat/item-bank`
**Execution model:** Fable plans/reviews; all implementation units run on Sonnet subagents (explicit `model: "sonnet"`), disjoint file ownership, orchestrator wires cross-file seams.

## Problem

Learn generates content on demand, so users wait at three moments:

1. **Cold feed** — `getFeed` ([src/lib/teaching/news/feed.ts](../../../src/lib/teaching/news/feed.ts)) serves cache only within a hard 1h TTL (`FEED_TTL_MS`) and only when ≥ `FEED_MIN_CACHED` rows exist; otherwise the visitor waits on Bing fetch + AI query expansion + AI headline leveling + enrich wave (~5-10s).
2. **First article open** — `getOrLevelArticle` runs the AI body-leveling call (~5-12s behind the kangaroo loader) the first time anyone opens an article; cached forever after.
3. **First gloss pass per (article, L1)** — a batched AI translation call the first time a learner with that native language opens the article.

The exercise item bank solved the same shape of problem with pre-generated rows + serve-from-bank + `after()` refill. Learn is better positioned: `leveled_articles` is already a shared content store — generation just happens at the wrong time.

## Design

### 1. Article Bank (formalize `leveled_articles`)

- **Viability window:** an article is feed-servable to anyone at its (level, language) for **3 days** (reuse the existing `RECENT_WINDOW_MS` constant family). Past that it drops out of feeds but stays stored (direct links, history, saved-word contexts keep working). Viability is time-based only — no AI relevance judging.
- **Bank-first feed assembly:** a feed request for (topic, level, language) fills from viable banked rows regardless of which user fetched them or how long ago. Bing is consulted only when the bank is thin (< ~6 viable items) or stale (see §2) — and then in the background, never blocking the response.
- The bank compounds: bodies and glosses warmed by any user ride on the shared row, so one Romanian learner's warm-up makes the article instant for every Romanian learner.

### 2. Feed: stale-while-revalidate

- `getFeed` serves any viable banked rows **immediately**, even past the 1h mark.
- The 1h `FEED_TTL_MS` changes meaning: it is no longer a serve gate, only a **refresh trigger**. If the newest banked row for the topic is older than 1h (or the bank is thin), schedule a background top-up (`after()` from the calling server action) that runs the existing cold path (`fetchCandidates` → `levelHeadlines` + enrich → store) and grows the bank for the next visit.
- Only a topic that has literally never been fetched in the app's history is cold, once. (The daily cron in §5 shrinks even that.)
- The background refresh reuses the existing `force`/`excludeIds` semantics so refreshed sets vary; concurrent-refresh dedup via locks (§6).

### 3. Predictive pre-warming (per user)

- **New pure module `src/lib/teaching/news/predictOpens.ts`** — import-free, node-probe-testable (the `poolFit`/`forYouTopics` recipe). Scores each feed item's open likelihood for *this* user:
  - feed-position weight (hero ≫ top ranks),
  - topic affinity from the existing `forYouTopics` signals (anchor topic `preferences.learn.topic`; topics of articles the user read/saved words from, saved counting double),
  - photo bonus.
  No AI call, no migration — all signals exist.
- **New `warmArticles(userId, articleIds, l1)` lib job** (plain server module, invoked from `after()`): for each id, run `getOrLevelArticle` (levels body if missing; existing function already caches) then pre-gloss for the requesting user's `native_language` via the existing gloss pipeline (`saveArticleGlosses` path). Per-article locking (§6). Always best-effort: failures are swallowed + `console.error`'d; the lazy on-open path stays unchanged as fallback.
- **Trigger points:**
  - (a) feed serve → warm top **K=6** predicted items;
  - (b) article open → warm prev/next neighbors + top-2 related (strongest live signal);
  - (c) For You serve → warm hero + anchor-topic top items.

### 4. Glosses ride along

Warming an article includes pre-glossing for the triggering user's L1. Glosses live per (article, L1) on the shared row, so warming is shared across all same-L1 learners.

### 5. Daily cron topper

For each recently-active learner (a `teaching_sessions` row within 7 days): refresh their anchor topic's feed and warm its top items at their (level, content language, L1). Runs once daily (Vercel Hobby cap) — either a second cron route or an extension of the existing push-dispatch cron, gated by `CRON_SECRET` and added to middleware `publicPrefixes` like `/api/push/dispatch`. Bounded: cap users per run; shares the warm budget (§6).

### 6. Safety rails

- **Locks:** per-article (and per-topic-refresh) dedup so concurrent users don't double-generate. A new `warm_locks` table + RPC copying the `pool_refill_locks` acquire-or-takeover-expired pattern (one atomic insert-on-conflict statement). Don't alter the live `pool_refill_locks`.
- **Kill switch:** `DISABLE_LEARN_WARM=1` gates every background warm (feed refresh, article warm, cron), like the pool's kill switch. Numeric env guards use the trim+range pattern (never bare `Number()`).
- **Budget:** a soft daily cap on background AI calls (counter reusing the 0041 daily-quota RPC pattern). Cap reached → warming silently stops; lazy path unaffected.
- **No behavior change on failure:** every warm path is fire-and-forget; the on-demand generation paths remain byte-for-byte the fallback.

## Constants (tunable)

| Constant | Value | Meaning |
| --- | --- | --- |
| Viability window | 3 days | banked article feed-servable |
| Freshness mark | 1h | background top-up trigger (not a serve gate) |
| K (warm per feed serve) | 6 | predicted items warmed |
| Neighbor warm on open | prev + next + 2 related | |
| Cron cohort | active within 7 days | |

## Out of scope

- AI relevance judging of article viability (date proxy only).
- Warming for L1s other than the triggering user's.
- Any change to harvest/SRS/graph semantics, exam-prep surfaces, or the exercise pool.

## Testing

No test runner in this repo — verification is:

- node-probes for `predictOpens.ts` (pure, import-free) via the `.mjs` type-stripping recipe;
- `npx tsc --noEmit` + `npm run build`;
- live verification on the preview: serve a stale-topic feed (instant), confirm the `after()` refresh via `get_runtime_logs` (POST 200 + subsequent bank growth), open a pre-warmed article (no kangaroo wait), lock/budget probes via Supabase MCP.
