---
title: "feat: Learn news-portal redesign (For You, Topic, Reader)"
type: feat
status: completed
date: 2026-07-02
---

# feat: Learn news-portal redesign (For You, Topic, Reader)

## Summary

Rebuild the Learn section's three surfaces into a full news-portal experience matching the user's three reference mockups: (1) a "For You" landing feed with a featured hero band + compact-story rail, top-recommendations row, latest-news list, and a sidebar (Most read / Stay informed / Trending); (2) a topic page ("Everything about {topic}") with the same chrome, topic-scoped hero, top stories, and a subtopic explore band; (3) a magazine article reader with breadcrumbs, byline, hero image, STRUCTURED body (sections, bullets, quote), an "In brief" summary card, related-articles sidebar, and prev/next navigation. The mockups are the visual spec ("1000%"); every existing Learn capability (tap-to-gloss, word saving, Vocabulary/Theory tabs, content language, For You blending, conversation loop) is preserved.

## Problem Frame

The current Discover feed is a dark "media well" card stream and the reader is a single narrow column of plain paragraphs. The user wants the Learn section to read like a real news portal (the mockups are Nexas-branded Bing-News-style pages in the app's own cream/Fraunces/moss design language). Beyond visuals, the mockups imply real data the pipeline doesn't produce yet: structured article bodies (H2 sections, bullet lists, a quote), key-point summaries, topic tags, publish dates, "most read" ranking, and article bookmarking.

---

## Requirements

Feed surfaces:
- R1. `/learn` Discover renders the For You portal: hero band (big featured card + 3-4 compact stories rail + "See more"), "Top recommendations" 3-card row, "Latest news" list with thumbnails + "Load more", sidebar with "Most read" (numbered 01-05), "Stay informed" card, "Trending now" tag chips, and a bottom "Explore by category" band.
- R2. Searching or tapping a topic chip renders the Topic portal: eyebrow = topic, H1 "Everything about {topic}", topic-scoped hero + "Most read" sidebar, "Top {topic} stories" 3-card row, "Latest news" list + load more, trending, and a subtopic explore band.
- R3. All existing feed controls keep working: Discover/Vocabulary/Theory section tabs (in-page), search, topic chips, level select, content-language select, refresh with cooldown, first-load nudge. Theory/Vocabulary tabs are untouched.
- R4. Mobile keeps a native single-column feel (sections stack; no horizontal overflow); the portal layout is `lg:`-gated. The standalone `/learn/theory` route keeps geometrically identical chrome (documented no-jump lesson).
- R5. `/learn` accepts a `?topic=` deep link (breadcrumbs and "see more" links need to address a topic view by URL).

Reader:
- R6. `/learn/read/[id]` renders the magazine layout: breadcrumbs (Learn > {topic} > title), topic badge, serif H1 + lede, byline row (source letter-avatar, publish date when known, read time, Save), hero image with source credit, structured body (paragraphs, H2 sections, bullet lists, quote block), tap hint, "read the original" attribution link.
- R7. Reader sidebar: "More about {topic}" (3 related articles), "In brief" (3 key points), "Relevant topics" tag chips (tap → topic view), "Stay informed" card, and a dark promo card that IS the "Talk about this" conversation CTA.
- R8. Reader footer: "Did you like this article?" Yes/No, a share row (native share + copy link + X/Facebook intents sharing the ORIGINAL source URL), and prev/next article cards from the same topic feed.
- R9. Tap-to-gloss works on EVERY word of every text block (headings, bullets, quote included); word saving, statuses, harvest, and the talk loop are unchanged.

Pipeline / data:
- R10. `levelArticleBody` produces a structured body (blocks: p/h2/ul/quote + keyPoints + tags) while STILL storing flat `paragraphs` so the gloss/harvest/conversation seams are untouched; old paragraph-only cached rows render gracefully (plain paragraphs, no In-brief/tags cards).
- R11. Publish dates are parsed from the RSS sources (`<pubDate>`) and shown where known; never fabricated.
- R12. "Most read" is backed by a real `opens` counter on `leveled_articles` (additive migration + increment on article open), scoped to the viewer's level + content language (and topic in topic mode); when tracking is young it backfills from the current feed rather than showing fake numbers.
- R13. Article bookmarking: save/unsave from feed cards and the reader; saved articles persist in `profiles.preferences.learn.savedArticles` (bounded) and surface in a sidebar "Saved" card.
- R14. Honesty rule holds everywhere: no fabricated view counts, subscriber counts, or per-category article counts; the "newsletter" card is the existing Web Push opt-in restyled; trending chips derive from the actual current feed; like/dislike feeds real For-You personalization (topic weighting), not a fake counter.
- R15. All new chrome strings are localized across en/ro/es/fr (Romanian matching the mockups' copy: "Cele mai citite", "Tendințe acum", "Rămâi informat", "Încarcă mai multe", "Pe scurt", "Subiecte relevante", "Totul despre {topic}"); parity check green. Article CONTENT stays in the content language (never UI-localized).
- R16. `tsc`, `npm run build`, and `npm run i18n:check` green at every unit boundary; the feed still degrades gracefully (photoless hero fallback, empty topic state, gloss failure → on-demand lookups).

---

## Assumptions

Headless-mode scope bets (user asked: plan, then build without stopping):

- Hero headline over the photo (gradient scrim) copies the mockups exactly — accepted for the HERO ONLY, which is already photo-gated; all other cards keep headline-below-image (house legibility lesson). If the hero image 404s client-side, the card falls back to the below-image layout.
- "Stay informed" (newsletter in the mock) maps to Web Push opt-in — the app has no email infrastructure; a fake email capture would violate the honesty rule. Card hides when push is unsupported/denied/already-subscribed.
- "Most read" starts honest-but-young: the opens counter begins at zero today, so early lists are effectively feed-ranked; no fake counts are ever displayed (the mock shows no numbers either, only ranking).
- Category cards show NO "N new articles" counts (fabricated in the mock); subtopic cards render name + image only.
- The mock's marketing footer (About/Contact/Blog) is skipped — the app shell already has its own footer and those pages don't exist.
- "Did you like this article?" is a stateless acknowledgment (thanks-state) — the doc-review flagged the persisted-feedback → For-You weighting loop as gold-plating beyond the mockups; personalization-from-votes is deferred to follow-up work.
- Publish dates render only when the RSS item carried one; otherwise the meta row simply omits the date.
- Branch: `feat/committed-study-plan` (where all current Learn work + the user's testing lives).
- Delegation: reader UI + the 3 locale translations go to SONNET subagents with pinned specs; pipeline, feed portal, and integration stay with the orchestrator. No Fable/Opus subagents.

---

## Key Technical Decisions

- KTD1 — **Structured bodies ride the same JSONB, and `paragraphs` stays the canonical text.** `levelArticleBody` v2 returns `{title, blocks, keyPoints, tags}` where blocks are `{t:"p"|"h2"|"ul"|"quote", ...}`; the writer ALSO flattens every text line into `paragraphs` and stores both. Gloss pre-glossing (`getArticleGlossSource`), harvest, and the conversation seed keep reading `paragraphs` with ZERO changes — the blocks are a layout concern only. Old rows (paragraphs-only) render as plain `p` blocks.
- KTD2 — **One bundle action per feed mode.** `getFeedBundleAction(topic,…)` / `getForYouBundleAction(…)` return `{feed, mostRead, trending, categories, savedIds}` in a single round trip. Most-read is one indexed query; trending is a pure extraction from the fetched titles; For-You categories group the blend by `sourceTopic` (zero extra fetches); topic subtopics are one cached AI call that hides the band on failure.
- KTD3 — **Opens counter via migration 0039 + RPC, incremented from the CLIENT mount, not the server render.** `leveled_articles.opens int not null default 0` plus `increment_article_opens(p_id)` — `security invoker` + execute revoked from anon/authenticated: only the service role (admin client) can actually increment because `leveled_articles` has SELECT-only RLS (verified against 0032). The increment fires from a tiny action on the reader's client mount (like `harvestArticleAction`) so `<Link>` prefetches never inflate the count; `getOrLevelArticle` itself stays side-effect-free. Supabase JS can't express `opens = opens + 1` without an RPC.
- KTD4 — **Feed depth rises from 9 to ~14 items.** The portal consumes hero(1) + rail(3-4) + top(3) + latest(5+); `rankAndSelect` max (via its `opts.max` param), the warm-cache `limit(9)`, and `FORYOU_MAX` all rise to 14, and `CANDIDATES` rises 14→18 so the ranker keeps per-host-diversity slack at the new selection max (doc-review finding). "Load more" REVEALS the remaining ranked items client-side (no second fetch), and when exhausted the button becomes the existing refresh.
- KTD5 — **Publish dates from the provider, stored in body JSONB.** `parseRssItems` gains `<pubDate>` capture; the date threads through `FeedArticle.publishedAt` and `body.published_at` (no column). Relative/short display via `Intl.DateTimeFormat` on the UI locale.
- KTD6 — **Related / prev-next / most-read are scoped to the ARTICLE's own (topic, level, language) partition** — the same triple the cache is keyed on — so a reader never jumps levels or languages mid-flow. Neighbors = adjacent `created_at` rows in the topic partition (the feed's own order); both hide gracefully when the partition has expired.
- KTD7 — **Bookmarks live in `preferences.learn.savedArticles` (bounded snapshot array, cap 50)** — `{id, title, source, image, topic, savedAt}` so the Saved card renders instantly without resolving rows; article rows persist forever so stale ids still open. No migration.
- KTD8 — **The reader page becomes a server-composed two-column layout**: `read/[id]/page.tsx` fetches article + related + neighbors server-side (direct lib calls, no new client actions) and passes them to the client `ArticleReader`, which keeps the existing gloss state machine verbatim — the token-render loop is extracted into one `GlossedText` helper reused by every block type so R9 holds by construction.
- KTD9 — **The dark "media well" is retired**; the portal sits directly on the page cream like the mockups. Feed skeleton/empty-state re-tokenize to light. Card surfaces keep the single bg+border+text cluster convention (cheap future flips).
- KTD10 — **i18n single-writer rule:** the orchestrator authors ALL new `messages/en/learn.json` keys BEFORE dispatching any UI subagent; subagents read the catalog but never write it (prevents the documented shared-file conflict). Locale agents (ro/es/fr) each own exactly one file.

---

## High-Level Technical Design

```mermaid
flowchart LR
  subgraph pipeline [Feed pipeline per topic+level+lang]
    BING[Bing RSS + niche RSS<br/>+ pubDate capture] --> POOL[candidate pool 14]
    POOL --> LVL[levelHeadlines + interest]
    POOL --> ENR[enrich og: upgrade]
    LVL --> RANK[rankAndSelect → 14]
    ENR --> RANK
    RANK --> ROWS[(leveled_articles<br/>+ opens, body.published_at)]
  end

  subgraph bundle [getFeedBundle / getForYouBundle]
    ROWS --> FEED[feed items]
    ROWS --> MOST[most read:<br/>opens desc in partition]
    FEED --> TREND[trending: pure entity<br/>extraction from titles]
    FEED --> CATS[For You: group by sourceTopic<br/>Topic: cached AI subtopics]
    PREFS[(preferences.learn)] --> SAVED[savedIds]
  end

  subgraph reader [read/id server page]
    ROWS --> ART[getOrLevelArticle v2<br/>blocks + keyPoints + tags<br/>+ paragraphs kept + opens++]
    ROWS --> REL[related + prev/next<br/>same topic partition]
  end

  ART --> GLOSS[gloss/harvest/talk seams<br/>read paragraphs — UNCHANGED]
```

Section composition (both feed modes share every leaf component):

```text
ForYouPortal                     TopicPortal
├─ HeroBand (hero + rail + see-more)   ├─ two-col grid [1fr,320px]
├─ two-col grid [1fr,320px]            │  ├─ main: Hero (full col width)
│  ├─ main: TopRecs(3) · LatestList    │  │        TopStories(3) · LatestList
│  │        · CategoryColumns          │  │        · SubtopicBand
│  └─ aside: MostRead · Saved          │  └─ aside: MostRead · StayInformed
│           · StayInformed · Trending  │            · Trending
└─ mobile: everything stacks 1-col     └─ mobile: everything stacks 1-col
```

---

## Implementation Units

### Phase A — Pipeline foundation (orchestrator)

### U1. Structured bodies, publish dates, opens tracking

**Goal:** The pipeline produces everything the portal renders: structured bodies + key points + tags, publish dates, an opens counter, and partition queries (most-read / related / neighbors).

**Requirements:** R10, R11, R12, R16 (advances R6, R7).

**Dependencies:** none.

**Files:**
- `supabase/migrations/0039_article_opens.sql` (new; apply live via Supabase MCP + verify with `pg_get_constraintdef`/`information_schema`)
- `src/lib/teaching/news/provider.ts` (pubDate capture on `Candidate`)
- `src/lib/teaching/news/leveling.ts` (`levelArticleBody` v2: blocks/keyPoints/tags + level-aware structure)
- `src/lib/teaching/news/feed.ts` (store `published_at`; extended `getOrLevelArticle` + opens increment; new `getMostRead`, `getRelatedArticles`, `getArticleNeighbors`; feed depth 9→14)
- `src/lib/teaching/news/trending.ts` (new; import-free pure entity extraction — node-probe recipe)
- `src/lib/teaching/feedTypes.ts` (`ArticleBlock`, extended `FeedArticle`/`ReadableArticle`: `publishedAt`, `topic`, `blocks?`, `keyPoints?`, `tags?`)
- `src/lib/teaching/rank.ts` or `news/rank.ts` (raise selection max to 14 — confirm const location at execution)
- `active/probe-portal.mjs` (new throwaway probe)

**Approach:** Blocks schema is small and defensive: `{t:"p",text}`, `{t:"h2",text}`, `{t:"ul",items:string[]}`, `{t:"quote",text,by?}`; normalization coerces anything malformed to `p` and derives `paragraphs` from all text lines (KTD1). Level-aware structure: A1/A2 → 2-3 short paragraphs + 2 key points, no quote required; B1+ → 1-2 H2 sections, one bullet list, quote only when the source summary supports one (never invent quotes — attribute only what the summary states; otherwise omit. The prompt must say so explicitly). `keyPoints` (2-3) and `tags` (3-6 short noun phrases in the content language) come from the same single call. Reader minutes recompute from actual leveled word count (`max(1, round(words/170))`), cards keep the level estimate. Old rows: `blocks` absent → render paragraphs; never re-level cached rows.

**Test scenarios** (no test runner — probes + tsc, house convention):
- Probe: `levelArticleBody` v2 on a real headline+summary at B1 and A1 → valid blocks, ≥1 section at B1, no invented quote when summary has none, keyPoints 2-3, tags in-language, and `paragraphs` non-empty and equal to the flattened block text.
- Probe: `extractTrending` on a real feed's titles → capitalized entities only ("NASA", "James Webb"), no sentence-initial false positives, ≤8, hidden (<3) case returns [].
- Probe: pubDate parses from a live Bing RSS fetch; absent pubDate → null (no crash).
- Live SQL: migration applied; `increment_article_opens` bumps exactly 1; RLS unchanged (shared-read stays authenticated-read + service-role write).
- `getMostRead` respects the (topic, level, `body->>language`) partition and a 3-day window; returns ≤5.

**Verification:** probes pass; `tsc` green; a manual `getFeed` call returns 14 items with `publishedAt` populated for Bing items.

### U2. Bundle actions, bookmarks, like-signal, subtopics

**Goal:** One round-trip per feed mode returning everything the portal needs; bookmark + feedback persistence; EN i18n catalog authored (single-writer, KTD10).

**Requirements:** R12, R13, R14, R15(en), R5 (advances R1, R2).

**Dependencies:** U1.

**Files:**
- `src/actions/teaching.ts` (`getFeedBundleAction`, `getForYouBundleAction`, `toggleSavedArticleAction`, `recordArticleOpenAction`)
- `src/lib/profile/types.ts` (extend `preferencesSchema.learn`: `savedArticles` cap 50 — the schema's only parse point is `updateProfileAction`'s `profileUpdateSchema.safeParse`, which would STRIP an undeclared key on any settings save; the new toggle action itself uses the raw spread-merge write pattern of `setLearnLanguageAction`, which preserves sibling keys)
- `src/lib/teaching/news/subtopics.ts` (new; one cached chatJson call topic→4-5 display-name subtopics, module Map 24h TTL, null on failure → band hidden; subtopic card IMAGES reuse leftover images from the current topic feed items, else gradient — zero extra fetches)
- `src/app/(app)/learn/page.tsx` (accept `?topic=` deep link → initial topic mode)
- `messages/en/learn.json` (ALL new portal + reader keys authored now)

**Approach:** Bundle shape `{feed, mostRead, trending, categories, savedIds}`. For You categories = blend grouped by `sourceTopic` (≥2 topics with ≥2 items, else hidden). `articleFeedbackAction(articleId, topic, liked)` nudges `topicFeedback[topic]` (net, clamped ±5, ≤12 keys, least-recently-touched evicted); `buildForYouTopics` consumes it as a small weight modifier — dislikes can demote a derived topic but never the interest anchor. Bookmark toggle is optimistic client-side; snapshot dedup by id.

**Test scenarios:**
- Probe (extended existing forYou probe): liked topic rises in ordering; disliked derived topic falls; interest anchor never evicted; empty feedback = identical output to today (behavior-preserving).
- Zod: preferences round-trip keeps `savedArticles`/`topicFeedback` (the strip-unknown-keys trap); a 51st bookmark evicts the oldest.
- Action-shape check via `tsc` + one manual invocation: bundle returns consistent savedIds for a user with 2 bookmarks.
- Subtopics: real call returns 4-5 clean display names; simulated failure → null (band hidden, no throw).

**Verification:** `tsc` + `npm run i18n:check` green (en keys complete; other locales intentionally still missing = check tolerated only by not running it until U6? No — parity requires all 4: author placeholder-free en now, and U6's locale files land before the final check. Interim boundary check: `tsc` + build only).

### Phase B — Surfaces (parallel: orchestrator on U3, sonnet agent on U4)

### U3. Feed portal UI — For You + Topic (orchestrator)

**Goal:** Replace the dark media well with the light portal per mockups 2-3, both modes, fully responsive.

**Requirements:** R1, R2, R3, R4, R14, R16.

**Dependencies:** U2.

**Files:**
- `src/components/learn/ExploreFeed.tsx` (rewrite Discover tab body; keep tabs/search/chips/level/lang/refresh state machine)
- `src/components/learn/portal/` (new: `HeroCard.tsx`, `CompactStoryRow.tsx`, `StoryCard.tsx`, `LatestList.tsx`, `MostReadCard.tsx`, `TrendingCard.tsx`, `StayInformedCard.tsx`, `SavedCard.tsx`, `CategoryColumns.tsx`, `SubtopicBand.tsx`, `SectionHeader.tsx`, `BookmarkButton.tsx`)
- `src/components/learn/NewsCard.tsx` (retire or reduce — portal components supersede; check remaining importers)
- `src/components/learn/PushOptIn.tsx` (reuse its subscribe machinery inside `StayInformedCard`; read before changing)

**Approach:** Layout per HTD sketch. Hero: photo-gated, headline+scrim overlay (Assumption 1), category chip = topic/sourceTopic, bookmark button top-right (stopPropagation inside the Link). Rail rows: eyebrow category, 3-line serif title, source · date/min, 104px thumb. Latest list: one bordered container with hairline dividers + bookmark per row + "Load more" reveal (KTD4). Sidebar cards on `Card`-style cream surfaces; numbered Most-read (01-05, thumb right); Trending chips tap → `openTopic(tag)`; StayInformed hides per Assumption 2. All grids `lg:`-gated; mobile stacks in mock order (hero → rail → top recs → latest → most read → trending → categories). Sticky mobile search + `useHideOnScroll` behavior preserved. Empty/skeleton states re-tokenized light, skeleton mirrors the portal shape.

**Test scenarios:**
- Behavior: For You → tap chip → topic portal → search → topic portal → "For you" chip returns; refresh cooldown + "no newer stories" note still work; `?topic=Space` deep link opens topic mode directly.
- Degradation: photoless feed → no hero (falls to list-first layout, no giant gradient); <3 trending chips → card hidden; no categories → band hidden; empty feed → existing empty state (light).
- Bookmarks: toggle from hero/list is optimistic, persists across reload (server round-trip), Saved card shows ≤6 with overflow count.
- Mobile probe (device-emulation CDP, house recipe): 390px width → no horizontal scroll, sections stacked, tap targets ≥44px.
- Test expectation: no unit-test files — verified by tsc/build + the CDP probe + manual walkthrough (house convention).

### U4. Reader magazine UI (SONNET subagent, pinned spec)

**Goal:** The article reader per mockup 1: breadcrumbs → byline → hero → structured glossed body → sidebar → footer row → prev/next.

**Requirements:** R6, R7, R8, R9, R16.

**Dependencies:** U1 (data), U2 (en keys, bookmark action). Runs in parallel with U3 — file sets are disjoint (agent owns `read/[id]/page.tsx`, `ArticleReader.tsx`, `src/components/learn/reader/*`; never touches `ExploreFeed`, portal components, or any `messages/*` file).

**Files:**
- `src/app/(app)/learn/read/[id]/page.tsx` (server-compose: article + related + neighbors + topic; wide `Section maxWidth="xl"`)
- `src/components/learn/ArticleReader.tsx` (rewrite layout; PRESERVE gloss/save/harvest logic verbatim)
- `src/components/learn/reader/` (new: `GlossedText.tsx` — the extracted token loop; `Breadcrumbs.tsx`, `BylineRow.tsx`, `InBriefCard.tsx`, `RelatedList.tsx`, `TagChips.tsx`, `TalkPromoCard.tsx`, `FeedbackShareRow.tsx`, `PrevNextNav.tsx`)

**Approach:** `GlossedText(text, pathPrefix)` reproduces today's exact token-button behavior (same key derivation `pi-si-ti` style so pre-gloss lookups keep matching; same bubble flip logic); every block type routes its text through it (R9 by construction). Old rows (no blocks): render `paragraphs` as `p` blocks, hide In-brief/tags. Hero credit line: "Source: {source}" only (no invented caption). Byline date via `Intl.DateTimeFormat(uiLocale)` when `publishedAt` present. Share row shares the ORIGINAL `sourceUrl` (app URLs are auth-gated); hide share when `sourceUrl` null. Yes/No → `articleFeedbackAction` (thanks-state after tap, one vote per article per mount). Sidebar collapses below `lg:` to after-body order: In brief → tags → talk promo → related → prev/next. "Talk about this" CTA keeps the exact existing `/learn/talk/[id]` link semantics.

**Test scenarios:**
- Gloss contract: tapping a word in an H2, a bullet, and the quote shows the same instant gloss as body words (pre-gloss map covers all text because `paragraphs` includes every line); save from bubble still writes to the graph; statuses underline across all blocks.
- Backcompat: an OLD cached article (paragraphs-only) renders clean paragraphs with no empty In-brief/tags/sections.
- Neighbors: article whose topic partition expired → prev/next hidden, page fine.
- Share: navigator.share path (mobile) and copy-link fallback both share `sourceUrl`; hidden when null.
- Feedback: Yes then reload → no double-vote UI state promise (stateless thanks is fine); action clamps weights.
- Mobile: single column reads top-to-bottom; word bubble flip still works near the viewport bottom.

### Phase C — Ship

### U5. Locale catalogs (3 parallel SONNET agents: ro / es / fr)

**Goal:** Translate the new `learn` namespace keys; RO matches the mockups' exact copy where shown.

**Requirements:** R15.

**Dependencies:** U3 + U4 landed (final key set frozen).

**Files:** `messages/ro/learn.json`, `messages/es/learn.json`, `messages/fr/learn.json` (one agent each — disjoint by construction).

**Approach:** Agents receive the en fragment + the RO mock vocabulary pinned ("Cele mai citite", "Tendințe acum", "Rămâi informat", "Încarcă mai multe", "Pe scurt", "Subiecte relevante", "Totul despre {topic}", "Vezi mai multe", "Top recomandări", "Ultimele noutăți", "Explorează pe categorii", "Articol anterior/următor", "Ți-a plăcut acest articol?", "Distribuie articolul", "Salvează"). ICU plurals per locale rules (RO one/few/other); placeholders/tags preserved verbatim; exam/brand proper nouns untranslated.

**Test scenarios:** `npm run i18n:check` parity green across 4 locales; spot-check ICU plural shapes in RO; no `{topic}` placeholder dropped.

### U6. Integration, probes, verify, ship

**Goal:** Whole-tree green; deployed preview verified.

**Requirements:** R16 (+ final sweep of R1-R15).

**Dependencies:** U1-U5.

**Files:** none new (fixes land where found); `.claude/CLAUDE.md` learning-loop entry.

**Approach & verification:** `npx tsc --noEmit` (delete stale `tsconfig.tsbuildinfo` if phantom errors), `npm run build`, `npm run i18n:check`, `node scripts/check-hardcoded-ui.mjs` (no new hardcoded chrome). Commit per unit as landed; push `feat/committed-study-plan`; poll Vercel deploy READY; open preview `/learn` + one article; report with test credentials. Runtime items that need the live preview (documented as RUNTIME-UNVERIFIED if not exercised): fresh-topic feed shows dates/structured body (cache serves old flat rows until expiry — verify on a NEVER-searched topic), push opt-in card, share sheet on a phone.

---

## Scope Boundaries

**In scope:** everything in R1-R16 on the three Learn surfaces.

**Deferred to follow-up work:**
- Email newsletter (no email infra; push card covers the slot).
- True unique-reader dedup for "Most read" (raw opens are honest and sufficient; per-user dedup would need a new table).
- Per-category "N new articles" counts (needs per-subtopic feed fetches — cost without value).
- A dedicated "Saved" full page (sidebar card + reader save cover the loop; revisit if bookmarks get heavy use).
- Re-leveling OLD cached articles into structured bodies (they age out of feeds in 1h; graceful render is enough).
- The mock's marketing footer row.
- Comments/community features implied by no mockup element (none present — noting to prevent creep).

**Outside product identity:** fabricated engagement metrics of any kind (view counters, subscriber counts, fake trending).

---

## Risks & Dependencies

- **Leveling cost/latency:** the structured body prompt is bigger but stays ONE call per article open (same as today, ~same tokens); headline batching unchanged. Risk low; probe before shipping (U1).
- **Cache duality window:** until old cached rows expire (1h feed TTL; article rows persist), readers opening OLD ids see plain-paragraph bodies — by design (R10). Most-read may surface old rows; reader handles both shapes.
- **Feed depth ×1.55 (9→14)** raises leveling batch size slightly (still one call) and For-You wall-clock (unchanged concurrency caps; anchor-force refresh already bounded). Watch the 12s per-topic timeout in the first live run.
- **Agent-integration risk (U4):** mitigated by disjoint file ownership, the pinned GlossedText contract, and orchestrator review of the full diff before commit (house pattern).
- **Preview SSO blocks headless verification** — use `get_runtime_logs` (POST /learn 200 + read prefetches) as the proof, per the documented Phase-B verification recipe.
