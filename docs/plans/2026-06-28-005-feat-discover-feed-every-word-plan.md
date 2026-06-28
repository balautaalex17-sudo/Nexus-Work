---
status: active
date: 2026-06-28
deepened: 2026-06-28
slug: discover-feed-every-word
title: Tailored "For you" Discover feed + inviting cards + every word clickable
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
---

# Tailored "For you" Discover feed + inviting cards + every word clickable

> Reshaped after a 6-persona ce-doc-review (2026-06-28). The core change: the
> "For you" topic blend is now **deterministic** (no extra AI call), **coherence-anchored**
> (the learner's interest stays the dominant share — better for vocabulary acquisition than
> equal Discover-style variety), and U4's objective is reframed from "keep scrolling" to
> "make it easy and inviting to pick a story worth reading" (honest, no engagement-bait).

## Problem frame

Three asks for the Learn experience:

1. **The feed should feel tailored, like Google Discover.** Today the feed is a **single-topic search** ([ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx) → `getFeedAction(topic)` → `getFeed(topic, level)` in [feed.ts](src/lib/teaching/news/feed.ts)). It opens on the learner's onboarding interest (a "For you" label) but is still one topic at a time. A real "For you" stream **blends a few topics** the learner cares about — drawn from their interest + the topics of articles they saved words from + recent session topics — into one mixed feed, **anchored on the interest** so it stays coherent (re-seeing domain vocabulary is what moves words `new → known`).
2. **It should be more inviting — easy to pick a story worth reading.** The cards are uniform; there's no hero, no provenance, no visual hierarchy to help a learner choose. (Objective deliberately framed as *selection clarity + trust*, **not** "keep them scrolling" — engagement-bait has no acquisition value and is off-brand.)
3. **Every word in an article should be clickable.** *Grounding finding (verified):* it **already is** — [words.ts](src/lib/teaching/words.ts) `tokenizeForDisplay` gives every word-token a non-null `word` (the stopword/length filter only governs which words are *pre-glossed*), and [ArticleReader.tsx](src/components/learn/ArticleReader.tsx) renders every such token as a `<button class="reader-word">` whose tap fetches an on-demand gloss for any word. So the real gap is **affordance + gloss quality for function words**, not a tokenizer change.

## Verified signal facts (ground truth for U2)

The doc-review caught that the originally-planned signal path was wrong; corrected here against the real schema (migration [0032_teaching_seam.sql](supabase/migrations/0032_teaching_seam.sql) + [0033_word_knowledge.sql](supabase/migrations/0033_word_knowledge.sql)):

- ❌ **`history mode='teaching' → leveled_articles.topic` does NOT work.** A teaching `history` row is written only by the conversation grader and stores the article **title** (`seed.ts` `topic: title.slice(0,110)`), not the feed topic, with **no FK** to `leveled_articles`. Merely *reading* an article writes no `history` row.
- ✅ **`leveled_articles.topic`** is the clean normalized feed topic (e.g. `"space"`) — already filtered in `getFeed` ([feed.ts:57](src/lib/teaching/news/feed.ts)).
- ✅ **`word_knowledge.source_article_id`** exists ([knownWords.ts](src/lib/teaching/graph/knownWords.ts)) → join to `leveled_articles.id` yields **"topics of articles the learner saved words from"** — the strongest signal (words they cared enough to save). RLS-scoped on `word_knowledge`; `leveled_articles` is shared-read.
- ✅ **`teaching_sessions.topic` + `article_id`** exist (RLS-by-user) for engaged-session topics.
- ✅ **A6 "no migration" HOLDS** — every signal is an existing column; the feature is pure read + presentation.

## Assumptions (autonomous scope bets)

- **A1 — "For you" topics = a DETERMINISTIC blend of existing signals, coherence-anchored.** Derive the topic set with **no extra AI call**: `[interest]` (always, and the dominant share) + the most common topics among the learner's saved-word articles (`word_knowledge.source_article_id → leveled_articles.topic`) + recent `teaching_sessions.topic`. Dedup; cap to **2-3 topics** with the interest anchored at ~60% of the interleaved stream. Each topic is still AI-angle-expanded *inside* `getFeed` via the existing `expandQueries` — that is where the "varied publishers/angles" richness already comes from. (The earlier "one chatJson synthesizes topics" idea is dropped — 4 reviewers showed it duplicates `expandQueries`, adds hot-path latency + a drift surface + a stale-cache problem for marginal gain.)
- **A2 — Reuse the keyless per-topic pipeline.** Each blended topic is fetched via the existing `getFeed(topic, level)` (keyless Bing + AI query-expansion, content-hash cached 1h). No new news source, no key.
- **A3 — Personalization degrades gracefully and never empties.** A thin-signal / skip-onboarding learner (no stored interest) falls back to a guaranteed-nonempty default; "For you" can never resolve to empty or error. The interest (or a sensible default) is always in the blend.
- **A4 — Presentation is on-brand, not a redesign.** A hero/featured first card + a "why you're seeing this" provenance chip + a single-column-safe size accent, reusing the existing cream Discover card system. No new design language.
- **A5 — "Every word clickable" is an affordance + gloss-quality change, not a tokenizer rewrite.**
- **A6 — No migration.** All signals already persist; pure read + presentation.

## Scope boundaries (non-goals)

- **Not** a new keyless source or any API key — the Bing + AI-expansion pipeline stays.
- **Not** a behavioral ranking/ML model — "tailored" = a light, deterministic signal-driven blend.
- **Not** an extra AI call for topic derivation (dropped per review — deterministic only).
- **Not** "maximize scroll/time-on-feed" — the objective is selection clarity + trust.
- **Not** changing the leveling / `leveled_articles` cache / image proxy / reader gloss internals.
- **Not** a migration.
- **Not** the tokenizer's pre-gloss filter (a cost optimization; every word stays tappable).

### Deferred to follow-up work

- A true engagement-ranked feed (track taps/reads per topic, weight over time).
- An AI "you might also like" topic-synthesis layer (revisit only if the deterministic blend proves thin in practice).
- Infinite scroll / "load more".
- Per-word audio (tap to hear) and inline grammar notes.

## Requirements trace

| # | Requirement | Where |
|---|---|---|
| R1 | A "For you" feed blends 2-3 signal-derived topics into one stream, coherence-anchored on the interest | U2, U3 |
| R2 | Topics derived deterministically from interest + saved-word articles + recent sessions; degrades to a guaranteed-nonempty default | U2 |
| R3 | The feed makes it easy + inviting to pick a story — a hero card, a "why you're seeing this" chip, single-column-safe hierarchy (NOT scroll-bait) | U4 |
| R4 | Every word in the reader is visibly tappable (without visual noise), and any word — incl. function words — taps to a useful gloss | U1 |
| R5 | Keyless + cached; no migration; no new source; no new AI call; build + i18n green | all |

## Key technical decisions

**KTD1 — "Every word clickable" = affordance + gloss quality, not function.** Every word is already a `<button class="reader-word">` and taps already fetch an on-demand gloss. The risk (flagged blocker by design-lens) is that an always-on underline on **every** word (~100 per article) reads as noise and collides with the saved/learning `border-b-2` underlines. So:
- Make tappability legible with a **subtle non-underline cue**: keep/strengthen the existing `:hover` tint and **add a `:active` tint** (touch devices have no hover — this is the in-tap feedback), plus a very faint resting cue that is on a *different axis* from the status underlines (e.g. a faint `text-decoration: underline dotted` in a clearly distinct light color **only if** it reads clean on the preview; otherwise hover/active tint alone). Status underlines stay the only strong persistent marks.
- **Function-word gloss quality:** tune the translate prompt so a tap on "the"/"of"/"a" returns a short grammatical descriptor in the learner's L1 (e.g. RO "articol hotărât") instead of a forced/empty translation; replace the bare `"—"` fallback with a "grammar word" label so a tap *always* yields something useful.
- **Bubble overflow:** the gloss bubble is `absolute top-full` inside an `overflow-hidden` card — taps on bottom-of-screen / last-line words clip. Flip the bubble above the word when near the card bottom, or switch the card wrapper to `overflow-clip` (doesn't clip absolutely-positioned children).

**KTD2 — Derive "For you" topics deterministically (no AI call).** A new server helper `deriveForYouTopics(supabase, userId)` returns an ordered `{topic, reason}[]`:
1. `[interest]` from `profiles.preferences.learn.topic` (always first; the anchor).
2. The 1-2 most frequent topics among the learner's saved-word articles: `word_knowledge` (RLS) → `source_article_id` → `leveled_articles.topic`, counted, top-N. `reason`: "Because you saved words about {topic}".
3. Fallback fill: recent `teaching_sessions.topic` if (1)+(2) are thin.
Dedup (normalized), cap to 3, and if the learner has **no interest** derive one from the most-frequent saved/session topic or a stable default ("Space") so the list is never empty. No `chatJson`. No per-user topic cache (the per-topic `leveled_articles` 1h cache is the real latency budget; a module Map is a per-instance no-op on Fluid Compute).

**KTD3 — Blend into one coherence-anchored stream.** `getForYouFeed(supabase, level, topics)` (new, in [feed.ts](src/lib/teaching/news/feed.ts)):
- Fetch each topic via the existing `getFeed(topic, level)` with **capped concurrency** (don't fire 3 cold pipelines at once — each is itself ~18 concurrent enrich fetches; use `runWithConcurrency` at the topic level, 2 at a time) and a **hard per-topic time budget** (drop a slow topic, ship what resolved).
- **Coherence-anchored interleave:** the interest topic supplies ~60% of the stream; the other 1-2 topics fill the remainder, interleaved so consecutive items aren't all one topic. Round-robin **skips exhausted lists** and appends leftovers (handles unequal list lengths).
- **Dedup by a topic-independent key:** dedup on the raw article **URL** (the same story under two topics otherwise survives twice — its `id` is `sha256(topic|level|url)` and its leveled title differs per topic, so id/title dedup both miss it). Cleanest: dedup by `source_url`/normalized url on the final `FeedArticle[]`.
- **Re-assign `tall`** (the masonry rhythm flag) after merge — it's index-based per topic, so it's arbitrary post-interleave.
- Tag each item with `sourceTopic` (the topic it came from — for dedup/debug) and `reason` (the human chip text). Both new **optional** fields on `FeedArticle` in [feedTypes.ts](src/lib/teaching/feedTypes.ts).
- A new `getForYouFeedAction()` in [teaching.ts](src/actions/teaching.ts) (the only `"use server"` export; `deriveForYouTopics`/`getForYouFeed` are plain server helpers taking the request-scoped client so the signal reads are RLS-scoped). `ExploreFeed` defaults the Discover tab to For-you when there's no explicit search; an explicit search/chip still calls the single-topic `getFeedAction` (unchanged).
- **Warm the blend at onboarding:** in `completeOnboardingAction` (which already warms the single interest topic), also best-effort warm the derived blend so a fresh learner's first For-you open is mostly a cache hit. **Seed the demo/test account** with 2-3 saved words so the feature is visible to the jury (it's invisible on a zero-signal account by design).

**KTD4 — Inviting presentation (selection clarity, not scroll-bait).** In `ExploreFeed`/`NewsCard`:
- A **hero/featured first card** = always index 0, a **taller aspect + larger headline** (single-column-safe — "wider" is meaningless in one column). If index 0 has **no photo** (~50% keyless coverage), render it as a normal card and skip the hero treatment (a giant gradient panel reads as broken).
- A small **"why you're seeing this" chip** per card from `reason` (omitted when absent). i18n: the chip **prefix** ("Because you read about…", "More on…") goes into all 4 locale catalogs (`learn` namespace); the topic noun in `reason` stays as-is (a topic name, acceptable untranslated).
- Keep the warm cream card system; all presentational; data carries `sourceTopic`/`reason` from KTD3.

## Implementation units

### U1. Every word visibly tappable (affordance + function-word gloss + bubble fix)
- **Goal:** The whole article reads as interactive without noise; any word — incl. "the"/"of" — taps to a useful gloss; the bubble never clips (R4).
- **Files:** [src/app/globals.css](src/app/globals.css) (`.reader-word` `:hover`+`:active`+optional faint resting cue), [src/components/learn/ArticleReader.tsx](src/components/learn/ArticleReader.tsx) (bubble flip-above-near-bottom or `overflow-clip`; `"—"`→grammar-word fallback), [src/lib/teaching/translate.ts](src/lib/teaching/translate.ts) (function-word gloss prompt branch).
- **Approach:** per KTD1 — add `:active` tint + a clean resting tappable cue distinct from status underlines (validate it doesn't read as noise on the preview before committing); function-word gloss → grammatical descriptor in L1; fix bubble overflow on bottom-of-screen taps. No tokenizer change.
- **Patterns to follow:** existing `.reader-word` + status-underline classes ([globals.css](src/app/globals.css) ~1793); the `lookupEntry`/`glossArticleAction` on-demand path + the `WordBubble` in [ArticleReader.tsx](src/components/learn/ArticleReader.tsx); `active:`/`:active` states already used in [NewsCard.tsx](src/components/learn/NewsCard.tsx).
- **Test scenarios:** tapping a content word, "of", and "the" each open a bubble with a sensible result (function words → grammar label, never bare "—"); every word shows a tappable cue but the paragraph doesn't read as fully underlined; saved/learning words keep their stronger underline; a tap on the last word of the last paragraph shows a fully-visible (flipped) bubble on a 390px phone; touch tap gives instant `:active` feedback; desktop unaffected.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; on the preview every word looks + acts tappable without clutter, and the bubble never clips.

### U2. Derive "For you" topics deterministically from signals
- **Goal:** Turn interest + saved-word articles + recent sessions into 2-3 coherence-anchored topics, **no AI call** (R1, R2).
- **Files:** create `src/lib/teaching/forYou.ts` (`deriveForYouTopics(supabase, userId)` → `{topic, reason}[]`, `import "server-only"`); reads `profiles.preferences.learn`, `word_knowledge` (`source_article_id`) joined to `leveled_articles.topic`, `teaching_sessions.topic`. Probe `active/probe-foryou.mjs`.
- **Approach:** per KTD2 — deterministic counts/dedup, interest always first + anchored, guaranteed-nonempty fallback for thin/absent-interest learners; no `chatJson`; no per-user cache.
- **Execution note:** characterization-by-probe — `active/probe-foryou.mjs` feeds sample signal sets (rich, **one-article-dominated**, interest-only, **no-interest**, empty) and prints the derived topics + reasons; confirm the blend is varied-but-anchored and never empty before wiring the feed.
- **Patterns to follow:** the RLS-scoped request-client signal reads in [knownWords.ts](src/lib/teaching/graph/knownWords.ts) (`getVocabulary(supabase, userId)`); the `resolveLevel(supabase, userId)` helper shape in [teaching.ts](src/actions/teaching.ts); `runWithConcurrency` in [concurrency.ts](src/lib/concurrency.ts) for U3.
- **Test scenarios:** interest + saved words across 2 articles → interest + those 2 topics, interest first; one-article-dominated saved words → that topic capped so it can't be the whole blend; interest-only learner → interest + maybe one session topic, never empty; no-interest (skip-onboarding) learner → a derived/default topic, no error; all signals empty → the default topic.
- **Verification:** `node active/probe-foryou.mjs` shows varied-but-anchored, never-empty topic sets across all five signal cases; `npx tsc --noEmit` green.

### U3. Blend topics into one coherence-anchored "For you" feed
- **Goal:** A single mixed Discover stream, interest-dominant, fast + correct (R1, R5).
- **Files:** [src/lib/teaching/news/feed.ts](src/lib/teaching/news/feed.ts) (`getForYouFeed`), [src/actions/teaching.ts](src/actions/teaching.ts) (`getForYouFeedAction`, + warm-the-blend in `completeOnboardingAction`), [src/components/learn/ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx) (default Discover tab → For-you when no explicit search), [src/lib/teaching/feedTypes.ts](src/lib/teaching/feedTypes.ts) (`sourceTopic?`/`reason?` on `FeedArticle`).
- **Approach:** per KTD3 — capped-concurrency parallel `getFeed` per topic + per-topic time budget; coherence-anchored interleave (interest ~60%, skip exhausted lists, append leftovers); dedup by raw URL; re-assign `tall`; tag `sourceTopic`/`reason`. `getForYouFeedAction` resolves signals (U2) + level + calls `getForYouFeed` with the request-scoped client. `ExploreFeed`: no search → For-you; explicit search/chip → `getFeedAction` (unchanged).
- **Patterns to follow:** `getFeed`/`getFeedAction` (auth/level/cache) in [feed.ts](src/lib/teaching/news/feed.ts)/[teaching.ts](src/actions/teaching.ts); `runWithConcurrency` ([concurrency.ts](src/lib/concurrency.ts)); the count-preserving cap/backfill idea in `selectDiverse` ([provider.ts](src/lib/teaching/news/provider.ts)); the onboarding warm in `completeOnboardingAction`.
- **Test scenarios:** For-you returns a mixed stream where the interest dominates but consecutive items aren't all one topic; the same story surfaced under two topics appears once (URL dedup); a topic returning nothing is skipped, others fill; one long + one short topic list → no topic-block monopoly; an explicit search still returns the single-topic feed; new/no-interest learner → guaranteed-nonempty feed, no error; `tall` rhythm looks right after merge.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; preview For-you tab visibly mixes topics with the interest dominant; explicit search unchanged; cold open on a freshly-warmed account is acceptable.

### U4. Inviting cards (hero + provenance chip + hierarchy)
- **Goal:** Make it easy + inviting to pick a story (R3) — selection clarity, not scroll-bait.
- **Files:** [src/components/learn/ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx), [src/components/learn/NewsCard.tsx](src/components/learn/NewsCard.tsx), the 4 `messages/<locale>/learn.json` catalogs (chip prefix).
- **Approach:** per KTD4 — hero = index 0 with taller aspect + larger headline (single-column-safe), photoless index-0 → normal card (skip hero); a "why you're seeing this" chip from `reason` (omit when absent), prefix in all 4 locales; keep the cream card system. Presentation only.
- **Test scenarios:** `Test expectation: none — styling`, plus visual: the first card reads as a hero **when it has a photo**, else a clean normal card; cards show a subtle "Because you…" chip (absent when no reason); the single-column stream has hierarchy without "wider card" contradictions; the chip prefix renders localized in RO/ES/FR; desktop + mobile both read well.
- **Verification:** `npx tsc --noEmit` + `npm run build` + `npm run i18n:check` green; preview reads more inviting on a phone without engagement-bait.

## Sequencing & dependencies

U1 (every-word affordance — independent, quick, directly requested, **visible on a fresh account**) lands first. Then U2 (deterministic derive, probe-first) → U3 (blend, depends on U2) → U4 (cards, depends on U3's `sourceTopic`/`reason`). Commit per unit; `npm run build` + `npm run i18n:check` at boundaries. Seed the demo account with a few saved words once U3 lands so the feature is demo-visible.

## Risks & dependencies

- **Cold "For you" latency** — mitigated by: deterministic derive (no synth AI call), per-topic 1h cache, capped topic-level concurrency, a per-topic time budget, a 2-3 topic cap, and **warming the blend at onboarding** so the fresh-account first open is warm.
- **Demo visibility** — a zero-signal account collapses to interest-only (A3); seed the test account with saved words so the blend is visible to the jury.
- **Cross-topic duplicate stories** — dedup by raw URL, not the topic-salted id / per-topic leveled title (KTD3).
- **One topic monopolizing the stream** — coherence anchor + per-topic share cap + skip-exhausted-list interleave (KTD3).
- **Affordance noise / function-word gloss** — validate the cue on preview before committing; grammar-label fallback for stopwords (U1).
- **Signal sparsity / privacy / missing interest** — guaranteed-nonempty default; absent-interest path handled; only the learner's own RLS-scoped rows are read.
- **i18n** — chip prefix + any For-you label added to all 4 locales (parity green).

## Deferred to implementation

- Exact topic count (2 vs 3) + the interest anchor ratio (~60%) — tuned on the preview.
- Whether the faint resting cue on `.reader-word` is a dotted underline or hover/active tint only — decided by eye so the text reads tappable without noise.
- The per-topic cold time-budget value.
- Grammar-descriptor wording per L1 for the common function words.
