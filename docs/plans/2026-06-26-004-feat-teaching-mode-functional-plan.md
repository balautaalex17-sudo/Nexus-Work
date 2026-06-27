---
title: "feat: Teaching Mode — make the shell functional (real news, language graph, push)"
type: feat
status: active
date: 2026-06-26
plan_depth: deep
origin: docs/plans/2026-06-26-003-feat-teaching-mode-retention-engine-plan.md
---

# feat: Teaching Mode — make the shell functional

## Summary

Turn the Teaching Mode **UI shell** (the Instagram-style explore feed + article reader + vocabulary tab + conversation loop, all currently rendering stub data from [src/lib/teaching/stub.ts](../../src/lib/teaching/stub.ts)) into a **working product**. "Build the rest" = everything behind the glass:

- The feed serves **real, current news** on the learner's chosen topic, fetched from a news provider and **AI-rewritten to their CEFR level** (an original leveled retelling, never republished source text).
- Reading is real: **tap any word → a real translation** in the learner's native language, **save words** into a per-user **Personal Language Graph** (the keystone), with **spaced-repetition** and a calibrated **words-known / eRVS** number.
- **"Talk about this"** runs on the existing real speaking stack (Azure TTS/STT + VAD), graded, returned as a **recast**, and errors flow into the shared `mistake_log` (free competence transfer to exam-prep).
- **Streak, daily goal, and progress persist**; a milestone fires on real achievement.
- **Web Push** re-engagement (net-new infrastructure) pulls lapsed learners back.
- **Onboarding placement** (interest + level) seeds the first real feed.

You chose **real-news-then-AI-leveled** content and **everything in one plan** (the core loop AND the full language graph AND Web Push). This is the complete acquisition product, so it is a genuinely multi-session build, phased so each slice ships something real:

- **Phase A — Seam + persistence:** the `mode` seam, teaching sessions, engagement state, the Retention Engine.
- **Phase B — Real content pipeline:** the news provider seam + AI leveling + content-hash caching → the feed runs on real news.
- **Phase C — Reading made real:** real tap-to-gloss translation + word/chunk saving + the Vocabulary tab.
- **Phase D — The Personal Language Graph (the #1 risk):** harvest → lemmatize → validate → SRS → coverage → eRVS.
- **Phase E — Conversation made real:** "Talk about this" on the speaking stack → recast → grade → `mistake_log`.
- **Phase F — Engagement + Web Push:** persisted streak/goal/milestones + the re-engagement channel.
- **Phase G — Activation:** onboarding placement seeds the first feed.

The strategic spine (from the origin retention plan, still true): the **Personal Language Graph is both the acquisition substrate and the retention moat** — every saved word and read article deposits into it, making the learner better and making leaving costly. The news feed is the input that feeds it; the conversation is the forced output that consolidates it.

---

## Problem Frame

Every Teaching Mode surface currently reads from a single stub module. Nothing persists, no real content is fetched, no words are saved, the conversation is faked, and there is no streak/push backend. The shell is shaped correctly (the user validated the explore-feed UX) — the work is to replace the stub with real systems.

Net-new vs reused:

- **Net-new:** a news provider integration (the chosen content source), an AI **leveling** pipeline, a **translation** pipeline, the **Personal Language Graph** (`word_knowledge` + SRS + coverage + eRVS), the `mode` seam, teaching sessions + engagement state, and **Web Push** (no push anywhere in the app today — verified: [public/sw.js](../../public/sw.js) has no `push` handler).
- **Reused (do not rebuild):** `chatJson`/`chatCompletion` (OpenRouter) for every AI call ([client.ts](../../src/lib/gemini/client.ts)); the **content-hash → Supabase Storage cache** pattern ([audioCache.ts](../../src/lib/listening/audioCache.ts)) for leveled articles + news images; the **speaking stack** (`speakingTurnAction`, VAD, Azure TTS/STT) for the conversation; the **`history` + `mistake_log`** substrate + `persistAttempt`; the **L1 layer** (`profiles.native_language`, already consumed by [aiExplain.ts](../../src/lib/exercises/aiExplain.ts)); the batched-`chatJson` + graceful-fallback pattern from `aiExplain`/`aiCheck`; the whole UI shell built this session.

Latest migration is `0031`, so teaching migrations start at `0032`. No test runner exists — every "test scenario" below is a node-probe over a pure function, a `tsc`/`build`/`i18n:check` gate, a throwaway OpenRouter probe, or a manual preview check (the established repo pattern).

---

## High-Level Technical Design

### Real news → leveled article pipeline (Phase B, the content source)

A learner's topic drives a fetch of real news items; each is AI-rewritten to their level and cached. Source text is never republished — we store an **original leveled retelling** plus attribution + a link out (the copyright-safe interpretation of "real news, AI-leveled").

```mermaid
flowchart TB
  T[Topic + learner CEFR level] --> P{Leveled-feed cache hit?}
  P -->|hit| OUT[Feed of leveled article cards]
  P -->|miss| N[News provider seam: fetch real items
  title + description + image + source + url]
  N --> IMG[Proxy each image -> Supabase Storage
  served from our CDN, CSP unchanged]
  N --> L[AI leveling: chatJson rewrites each item to an
  ORIGINAL leveled article at the learner's CEFR]
  L --> C[(Cache: leveled_articles + Storage,
  content-hash keyed)]
  IMG --> C
  C --> OUT
  OUT --> READ[Article reader] --> HARVEST[words -> Personal Language Graph]
```

### Data model (new tables, all RLS by user)

```mermaid
erDiagram
  profiles ||--o{ word_knowledge : owns
  profiles ||--o{ teaching_sessions : owns
  profiles ||--|| teaching_engagement : has
  profiles ||--o{ push_subscriptions : has
  history ||--o{ mistake_log : contains
  leveled_articles {
    text id PK
    text topic
    text level
    text source_name
    text source_url
    text image_url
    jsonb body
    timestamptz created_at
  }
  word_knowledge {
    uuid id PK
    uuid user_id FK
    text lemma
    text status
    jsonb srs
    text first_context
    timestamptz last_seen
  }
  teaching_sessions {
    uuid id PK
    uuid user_id FK
    text status
    text topic
    text article_id
  }
  teaching_engagement {
    uuid user_id PK
    int streak_current
    int streak_longest
    date last_active_day
    int freeze_tokens
    int daily_goal
    jsonb notif_prefs
    jsonb seen_milestones
  }
  push_subscriptions {
    uuid id PK
    uuid user_id FK
    jsonb subscription
  }
```

`history` gains a `mode` column (`'exam' | 'teaching'`); teaching attempts (the conversation) write `mode='teaching'` and their errors land in `mistake_log` exactly as exam attempts do.

### Personal Language Graph (Phase D, the #1 risk)

```mermaid
flowchart LR
  A[Leveled article text - CLEAN, AI-generated] --> H[Harvest candidate words]
  H --> LEM[AI lemmatize - batched + content-hash cached]
  LEM --> V{Harvest precision measured on clean text >= bar?}
  V -->|no| HOLD[Hold coverage/eRVS; keep words as candidates]
  V -->|yes| G[(word_knowledge: known / learning / new + SRS)]
  SAVE[Tapped/saved words] --> G
  G --> COV[Coverage gate -> next article level 95-97%]
  G --> SRS[Due items -> warm-retrieval review + reviews-due push]
  G --> ERVS[words-known + eRVS - calibrated, else 'calibrating']
  STT[Conversation STT words] -. GATED until measured .-> H
```

### Web Push re-engagement (Phase F)

```mermaid
flowchart LR
  OPT[Opt-in after first win] --> SUB[PushManager.subscribe with VAPID public key]
  SUB --> DB[(push_subscriptions)]
  CRON[Vercel Cron hourly] --> ROUTE[/api/push/dispatch: pure trigger logic/]
  DB --> ROUTE
  ROUTE -->|streak-at-risk / reviews-due / win-back| SEND[web-push -> due subscriptions]
  SEND --> SW[Service worker push + notificationclick] --> DEEP[Deep-link into /learn]
```

---

## Key Technical Decisions

- KTD1. **Real news, AI-rewritten, copyright-safe.** Fetch real items (title + description + image + source + url) from a news provider; feed the **headline + description** (the factual seed) to `chatJson`, which writes an **original** leveled article. We never store or serve the provider's article body. Every card/article shows source attribution + "Read the original" link. This satisfies "real news, AI-leveled" while staying clear of republishing copyrighted text.
- KTD2. **News provider behind a swappable seam** (like the Azure/ElevenLabs TTS seam). A `fetchNewsItems(topic, level)` function with one provider implementation; the provider (GNews / NewsData.io / NewsAPI.ai — pick by free-tier topic search + image + cost) is an env-keyed config, swappable without touching the feed/cache. **The provider API key is a new env var the user sets in Vercel** (Claude cannot).
- KTD3. **Cache leveled articles AND news images in Supabase Storage by content hash** (reuse [audioCache.ts](../../src/lib/listening/audioCache.ts): HEAD the CDN URL → miss → generate/upload → return URL). Leveling is the expensive step; cache it per `(topic, level, source-item-hash)` so a topic's feed is generated once and served to all. **Proxy news images into Storage** so the strict CSP (`img-src` allows only `*.supabase.co`) needs no change — never hotlink arbitrary news domains.
- KTD4. **One-way isolation + the `mode` seam.** All new tables RLS by user; all new code in `src/lib/teaching/`; the engine (`src/lib/exercises/`) never imports teaching. The only data bridge is the shared `mistake_log` written through the existing column. Exam analytics filter `mode='exam'`; teaching reads `mode='teaching'`.
- KTD5. **Graph: validate harvest precision on clean leveled-article text BEFORE wiring coverage/eRVS** (the roadmap's #1 risk). Harvest from AI-generated leveled text first (clean, controlled); **gate STT-transcript words** out of the graph until their precision is measured. **AI lemmatization, batched + content-hash cached** (one lemmatization per unique surface form, ever) — reuses the `chatJson` call, no JS lemmatizer in the stack.
- KTD6. **Translation + leveling + lemmatization all reuse the batched-`chatJson` pattern** from [aiExplain.ts](../../src/lib/exercises/aiExplain.ts)/[aiCheck.ts](../../src/lib/exercises/aiCheck.ts): one JSON call for many items, timeout, graceful empty-map fallback, content-hash cache. Translations target `profiles.native_language` (L1).
- KTD7. **The conversation reuses the speaking stack unchanged** — `speakingTurnAction` (VAD, Azure STT/TTS), about the article; only the prompt/seed differs. Graded by the existing speaking grader; errors → `mistake_log` (`mode='teaching'`). Degrades to text on Azure failure (existing behavior).
- KTD8. **Web Push via the hand-rolled SW + VAPID + `web-push`, fired from a Vercel Cron route** running **pure** trigger logic. **VAPID keys are env vars the user sets in Vercel.** iOS delivers push only to the installed PWA (already shipped).
- KTD9. **All engagement/SRS scheduling logic is pure + node-probe checkable** ([homeSignals.ts](../../src/lib/study/homeSignals.ts) pattern). There is **no test runner** — test scenarios are node probes, `tsc`/`build`/`i18n:check`, throwaway OpenRouter probes, and manual preview checks.
- KTD10. **The shell wires in place.** Components built this session (ExploreFeed, NewsCard, ArticleReader, VocabularyTab, Conversation, RewardReveal, StreakBadge, etc.) keep their shapes; we replace `stub.ts` reads with server-action data and thread real props. Minimize component churn.

---

## Requirements

**Content feed**
- R1. The feed shows real, current news on the learner's chosen topic, each item rewritten to an original article at the learner's CEFR level.
- R2. Each article shows source attribution and a link to the original; the provider's article text is never stored or served.
- R3. Leveled articles and their images are cached by content hash and served from our CDN; a topic's feed is generated once and reused across learners.
- R4. Typing or picking a topic returns a feed for that topic (not only Space); an unavailable topic degrades to a clear state, never to wrong content.

**Reading: translation + saving**
- R5. Tapping a word returns a real translation in the learner's native language; depth is opt-in (gloss → fuller entry).
- R6. Saving a word or a selected chunk persists it with its source sentence; saved items appear in the Vocabulary tab and enter the graph.
- R7. Words render by status (new / learning / known) from the learner's graph.

**Personal Language Graph**
- R8. Words met in articles are harvested and lemmatized into a per-user graph; harvest precision is measured on clean text before coverage/eRVS are enabled; STT words are gated out until measured.
- R9. The graph schedules spaced review (warm-retrieval + the reviews-due push) and computes coverage to pick the next article's level (95-97% known-word band).
- R10. A words-known count and an eRVS appear; eRVS is shown as "calibrating" until it has calibration data; no fabricated numbers.

**Conversation**
- R11. "Talk about this" runs a real spoken conversation about the article on the speaking stack, ending in a recast; the learner's errors write to `mistake_log` (`mode='teaching'`).
- R12. The post-conversation reward reveal shows real gains (words learned, words-known delta, streak); a real milestone fires once.

**Engagement + re-engagement**
- R13. A consecutive-day teaching streak, a daily goal, and freeze tokens persist per user (separate from exam-prep's attendance strip).
- R14. A learner can opt into push after a win; an hourly job sends honest, deep-linking notifications on real triggers (streak-at-risk, reviews-due, win-back), capped and quiet-hours-aware; push is revocable.

**Activation + guardrails**
- R15. A new learner is onboarded via interest + level placement, which seeds the first real feed and their profile.
- R16. No engagement surface shows a fabricated number; streak break uses comeback framing (no guilt); the streak/freeze keeps loss-aversion from causing churn.
- R17. `src/lib/teaching/` imports the engine but the engine never imports teaching; exam vs teaching analytics never pollute each other.

---

## Output Structure

```
src/
  actions/
    teaching.ts              session lifecycle, feed/article fetch, save-word
    teachingEngagement.ts    record session, streak/goal/reward, recap
    teachingConversation.ts  "talk about this" turn (wraps speakingTurnAction)
    push.ts                  subscribe / unsubscribe / send
  app/
    (app)/learn/...          existing shell (page, read/[id], session, onboarding)
    api/push/dispatch/route.ts   Vercel Cron target
  lib/teaching/
    news/
      provider.ts            news provider seam: fetchNewsItems(topic, level)
      leveling.ts            AI rewrite to CEFR (chatJson)
      articleCache.ts        content-hash cache (leveled_articles + Storage)
      imageCache.ts          proxy news image -> Storage
    feed.ts                  assemble a topic feed from cached leveled items
    translate.ts             tap-to-gloss translation (chatJson, L1, cached)
    graph/
      harvest.ts             words from article text
      lemmatize.ts           AI lemmatize, batched + cached
      srs.ts                 scheduling (pure)
      coverage.ts            known-word coverage (pure)
      knownWords.ts          read/write word_knowledge
    retention/
      streak.ts dailyGoal.ts reward.ts pushTriggers.ts   pure logic
      events.ts              record-session boundary (impure)
    push/send.ts             web-push wrapper (server-only)
supabase/migrations/
  0032_teaching_seam.sql     mode col + teaching_sessions + teaching_engagement + leveled_articles
  0033_word_knowledge.sql    the Personal Language Graph table
  0034_push_subscriptions.sql
```

The per-unit `**Files:**` lists are authoritative; this tree is the scope shape. Existing shell components are modified in place, not shown.

---

## Implementation Units

> Phase D (the graph) is the roadmap's #1 risk and the largest single subsystem; build harvest → **measure precision on clean text** → only then enable coverage/eRVS. Phase B (the news pipeline) is the other big risk (external provider + cost + copyright). The rest reuses proven seams.

### Phase A — Seam + persistence foundation

### U1. Mode seam + teaching session container + content cache substrate

- Goal: The hard seam and the session/content backbone everything else hangs on.
- Requirements: R17.
- Dependencies: none.
- Files: `supabase/migrations/0032_teaching_seam.sql` (add `mode text not null default 'exam'` + check to `history`; create `teaching_sessions`, `teaching_engagement`, `leveled_articles`), `src/lib/teaching/index.ts` (isolation boundary comment), `src/actions/teaching.ts` (`startOrResumeSessionAction`, `completeSessionAction`), `src/lib/exercises/types.ts` (read `mode` on the history row), probe: `active/probe-mode-seam.mjs`.
- Approach: Additive migration applied live via Supabase MCP, **verified with `list_migrations` + `pg_get_constraintdef` before any teaching insert** (the IELTS-class "grade-then-fail-INSERT" guard — also widen any teaching-relevant check if needed). `mode` defaults to `'exam'` so exam analytics are behavior-preserving; teaching writes `mode='teaching'`. Create the `leveled-content` Storage bucket (for U3) and confirm the public-read policy. All RLS by `auth.uid()`.
- Patterns to follow: the migration-apply-and-verify discipline from the DELE/IELTS plans; `getClaims()` over network `getUser()` for per-call auth.
- Test scenarios:
  - Probe: a `history` insert with no `mode` defaults to `'exam'`; `mode='teaching'` round-trips; `mode='other'` rejected by the check.
  - Probe: an exam diagnostics query (no `mode` filter) returns identical rows before/after the migration (no regression).
  - `tsc` green; `list_migrations` shows `0032` live; the bucket exists (curl HEAD a public path).
- Verification: a teaching session can be started/completed; exam dashboards unaffected.

### U2. Retention Engine + engagement persistence

- Goal: Pure, testable streak/goal/reward/trigger logic plus the record-session boundary that persists it.
- Requirements: R13, R16, R12 (reward payload), KTD9.
- Dependencies: U1.
- Files: `src/lib/teaching/retention/{streak,dailyGoal,reward,pushTriggers}.ts` (pure), `src/lib/teaching/retention/events.ts` (impure boundary over `teaching_engagement`), `src/actions/teachingEngagement.ts` (`recordSessionAction` → reward payload, `getEngagementAction`), probes: `active/probe-streak.mjs`, `active/probe-reward.mjs`, `active/probe-push-triggers.mjs`.
- Approach: `streak.ts` = the None/Active/AtRisk/Frozen/Broken state machine as a pure `(state, now) → state` (UTC-day convention, matching `homeSignals.ts`). `dailyGoal.ts` = goal completion + perfect-week → freeze-token grant. `reward.ts` = a seeded variable-envelope selector over **real** gains (no fabrication — R16). `pushTriggers.ts` = which honest notification is due given state + `now` + caps + quiet hours. `events.ts` applies these on session completion.
- Patterns to follow: `homeSignals.ts` (pure, node-probe checkable, UTC day); the honest "no red verdict" stance.
- Test scenarios (node probes over pure functions):
  - Streak: first session → Active(1); same-day second → no increment; next-day → Active(2); skip with a freeze token → Frozen→Active, token consumed; skip with none → Broken→Active(1), comeback flag set.
  - Goal: 7 consecutive met days grants exactly one freeze token; a missed day resets perfect-week but not the streak if a token covers it.
  - Reward: fixed seed → deterministic selection; payload numbers equal the inputs exactly (no fabrication).
  - Push triggers: streak-at-risk fires only in the evening window with no session today, respects cap + quiet hours + opt-out.
  - `tsc` green; `0032` engagement columns verified.
- Verification: `recordSessionAction` updates the streak and returns a reward payload whose numbers match the real session harvest.

### Phase B — Real news → leveled article pipeline

### U3. News provider seam + AI leveling + content cache

- Goal: The chosen content source — fetch real news, rewrite to level, cache (the copyright-safe core).
- Requirements: R1, R2, R3.
- Dependencies: U1.
- Files: `src/lib/teaching/news/provider.ts` (`fetchNewsItems(topic, level)` behind a seam; one provider impl, env-keyed), `src/lib/teaching/news/leveling.ts` (`levelArticle(item, level)` via `chatJson`), `src/lib/teaching/news/articleCache.ts` (content-hash → `leveled_articles` + Storage, audioCache pattern), `src/lib/teaching/news/imageCache.ts` (proxy `urlToImage` → Storage → CDN URL), probes: `active/probe-news.mjs`, `active/probe-leveling.mjs`.
- Approach: The provider returns `{ title, description, source, url, imageUrl }[]` for a topic. `levelArticle` prompts `chatJson` to write an **original** 2-4 paragraph article at the target CEFR from the headline + description (never copy source text), returning `{ title, paragraphs, level }`; cached by `sha256(topic|level|sourceUrl)`. `imageCache` HEADs our CDN, on miss fetches the provider image, uploads to the `leveled-content` bucket, returns the CDN URL (CSP unchanged). Provider key + model are env/config. Graceful fallback: if the provider is down, fall back to AI-generated topical articles (the deferred option A) so the feed is never empty.
- Patterns to follow: [audioCache.ts](../../src/lib/listening/audioCache.ts) (HEAD-CDN → miss → upload → URL); the env-key-set-by-user pattern; `aiExplain` batched `chatJson` + timeout + fallback; `stripJsonFence`/`chatJson` parsing.
- Test scenarios:
  - Probe (throwaway OpenRouter): given a real headline + description, `levelArticle` returns an original article at A2 vs B2 that is clearly simpler at A2 (length/sentence-complexity check) and does NOT contain long verbatim spans from the source description.
  - Probe: `articleCache` second call for the same `(topic,level,url)` makes zero AI calls (cache hit via HEAD).
  - Probe: `imageCache` returns a `*.supabase.co` URL (CSP-safe), and a HEAD on it is 200.
  - Provider-down: `fetchNewsItems` throwing → the feed falls back to AI-generated articles (no empty feed).
  - `tsc` green.
- Verification: a topic yields real, leveled, cached articles with source attribution + working images on our CDN.

### U4. Topic feed assembly + wire the explore feed to real data

- Goal: Replace the stub feed/articles with the real pipeline.
- Requirements: R1, R4.
- Dependencies: U3.
- Files: `src/lib/teaching/feed.ts` (`getFeed(topic, level)` → leveled items + 1-2 tinted tiles), `src/actions/teaching.ts` (`getFeedAction`, `getArticleAction`), `src/app/(app)/learn/page.tsx` + `src/components/learn/ExploreFeed.tsx` (read real feed; topic switch refetches), `src/app/(app)/learn/read/[id]/page.tsx` (read the real cached article), remove the feed/article stub exports from [stub.ts](../../src/lib/teaching/stub.ts).
- Approach: `ExploreFeed` becomes a thin client over server data: a topic change calls `getFeedAction(topic, level)` (level from `profiles.cefr_level`). The article route reads the cached leveled article by id. Loading + empty states for a topic with no results (R4). Keep the masonry/card UI unchanged (KTD10). A Vercel Cron can pre-warm popular topics' feeds so first-open is a cache hit.
- Patterns to follow: the `?param`-driven server refetch pattern (dashboard exam switcher); `loading.tsx` boundary; the existing NewsCard/ArticleReader shapes.
- Test scenarios:
  - Manual (preview): the feed loads real space/football/etc. news leveled to the profile level; switching topic refetches; an obscure topic shows the empty state.
  - Probe: `getFeed` for an uncached topic triggers exactly one provider fetch + N leveling calls, then a second call is a full cache hit.
  - `tsc` + `build` green.
- Verification: real, leveled, topic-driven news in the feed end-to-end on the preview.

### Phase C — Reading: real translation + word saving

### U5. Real tap-to-gloss translation

- Goal: Replace stub glosses with real translations to the learner's L1.
- Requirements: R5.
- Dependencies: U4.
- Files: `src/lib/teaching/translate.ts` (`translateWords(words, fromLang, toLang)` via batched `chatJson`, content-hash cached), `src/actions/teaching.ts` (`glossWordAction`), `src/components/learn/ArticleReader.tsx` + `Reader.tsx` (call the action on tap; show gloss then a fuller entry on second tap).
- Approach: On tap, request a translation to `profiles.native_language`; batch a whole article's likely-glossed words in one `chatJson` call on article open (cached) so taps are instant. The fuller entry adds an example + part of speech. Cache by `sha256(word|fromLang|toLang)`.
- Patterns to follow: [aiExplain.ts](../../src/lib/exercises/aiExplain.ts) batched `chatJson` + L1 + graceful empty-map fallback; the content-hash cache.
- Test scenarios:
  - Probe (throwaway OpenRouter): `translateWords(["gravity","fragile"], "en", "ro")` returns sensible Romanian; a second identical call is a cache hit (0 AI calls).
  - Manual: tapping a word shows a real translation; second tap shows the fuller entry; an offline/failed translation degrades to a quiet "no translation" without breaking the reader.
  - `tsc` green.
- Verification: real translations on tap, in the learner's native language, fast on repeat.

### U6. Word/chunk saving + the Vocabulary tab

- Goal: Persist saved words/chunks and render the real Vocabulary tab.
- Requirements: R6, R7.
- Dependencies: U5; (graph table from U7 — see note).
- Files: `supabase/migrations/0033_word_knowledge.sql` (the graph table; created here, extended in U7), `src/lib/teaching/graph/knownWords.ts` (read/write `word_knowledge`), `src/actions/teaching.ts` (`saveWordAction`, `getVocabularyAction`), `src/components/learn/ArticleReader.tsx` (save persists), `src/components/learn/VocabularyTab.tsx` (read real saved words), probe: `active/probe-known-words.mjs`.
- Approach: Save inserts/updates a `word_knowledge` row (status `learning`, `first_context` = the sentence). The Vocabulary tab reads the user's rows + counts. Word status in the reader (R7) reads from the graph. The table is created minimally here (id/user/lemma/status/context/last_seen) and the SRS `jsonb` + coverage logic land in U7.
- Patterns to follow: RLS-by-user table + server action + Zod; the existing VocabularyTab shape.
- Test scenarios:
  - Probe: saving a word twice is idempotent (one row); saving a chunk preserves the sentence context.
  - Manual: save in an article → it appears in the Vocabulary tab with gloss + status + sentence; reopening the article shows that word as "learning".
  - `tsc` + `i18n:check` green; `0033` live.
- Verification: real saved words persist and render; status round-trips into the reader.

### Phase D — The Personal Language Graph (the #1 risk)

### U7. Graph: harvest → lemmatize → validate → SRS

> The largest subsystem. Build + **measure harvest precision on clean leveled-article text before** enabling anything downstream (KTD5).

- Goal: A per-user known-words model with batched AI lemmatization and spaced-repetition scheduling.
- Requirements: R8, R9 (SRS half).
- Dependencies: U6.
- Files: extend `0033_word_knowledge.sql` (SRS `jsonb`, indexes), `src/lib/teaching/graph/harvest.ts`, `lemmatize.ts` (batched + content-hash cached), `srs.ts` (pure scheduling), `knownWords.ts` (upsert harvested), `src/actions/teaching.ts` (harvest on article-read; `getDueReviewsAction`), probes: `active/probe-harvest.mjs`, `active/probe-srs.mjs`.
- Approach: On article read, harvest candidate words from the **clean leveled text** (not STT), batch-lemmatize via `chatJson` (cached so each surface form is lemmatized once ever), and upsert into the graph (seen → toward known). `srs.ts` is a pure `(item, grade, now) → next-due` scheduler (SM-2-lite). **Gate STT words** out of harvest until precision is measured. Measure harvest precision with a probe over a sample of leveled articles before turning on coverage/eRVS (U8).
- Execution note: Validate harvest precision (the probe) before wiring U8's coverage/eRVS — a noisy harvest silently corrupts everything downstream.
- Patterns to follow: content-hash caching (audioCache) for lemmatization; the roadmap §4 isolation rule.
- Test scenarios:
  - Probe (precision): harvest + lemmatize a sample of 5 leveled articles; manually spot-check that ≥ the agreed precision bar of harvested lemmas are correct before coverage is enabled.
  - Probe: lemmatizing the same surface form twice = one AI call (cache hit); inflected forms map to the right lemma.
  - Probe (SRS, pure): a correct grade pushes the next-due further than an incorrect grade; due-today selection returns only items with `due <= today`.
  - STT words never enter the graph in this phase (assertion on the harvest input source).
  - `tsc` green.
- Verification: reading articles grows a real, lemmatized known-words set; due reviews compute correctly.

### U8. Coverage + eRVS + warm-retrieval review

- Goal: The graph powers real coverage gating, the words-known/eRVS numbers, and the review surface.
- Requirements: R9 (coverage), R10.
- Dependencies: U7.
- Files: `src/lib/teaching/graph/coverage.ts` (pure: known-word coverage of a text), `src/lib/teaching/eRVS.ts` (pure: words-known + calibrated eRVS), `src/lib/teaching/feed.ts` (gate article level by coverage), `src/components/learn/VocabHorizon.tsx` (real eRVS / "calibrating"), a warm-retrieval review surface reusing the existing `WarmRetrieval` component fed by `getDueReviewsAction`, probe: `active/probe-coverage.mjs`.
- Approach: `coverage.ts` computes the % of a text's words the learner knows; `feed.ts` picks the next article's level to keep coverage in the 95-97% band. eRVS shows a real number once the calibration gate passes, else "calibrating" (R10/R16 — never an uncalibrated hard number). Due items drive the warm-retrieval review + the reviews-due push (U11).
- Patterns to follow: `homeSignals.ts` pure-gating; the eRVS-fragility guardrail from the origin plan.
- Test scenarios:
  - Probe: coverage of a text against a known-word set is correct on a hand-checked example; the level picker keeps coverage in-band.
  - Probe: eRVS shows "calibrating" until the gate passes, then the real number; never fabricated.
  - Manual: the reader's article level adapts to the learner; the warm-retrieval review shows real due words.
- Verification: coverage-gated leveling + an honest, climbing words-known/eRVS backed by the graph.

### Phase E — Conversation made real

### U9. "Talk about this" on the real speaking stack

- Goal: The output block + variable reward, made real on the existing speaking pipeline.
- Requirements: R11, R12.
- Dependencies: U2, U6.
- Files: `src/actions/teachingConversation.ts` (`teachingTurnAction` wrapping `speakingTurnAction`, seeded by the article + due chunks), `src/components/learn/Conversation.tsx` (use the real VAD/recorder seams from `Speaking.tsx`), `src/components/learn/RecastDiff.tsx` + `RewardReveal.tsx` (real recast + real gains), wire `mistake_log` write via `persistAttempt` with `mode='teaching'`.
- Approach: Reuse the speaking stack whole (VAD, `MediaRecorder`, Azure STT/TTS, the turn round-trip). The teaching turn prompt is about the just-read article and engineered to pull a due saved word out of the learner. The recast diff is built from the graded turn; errors persist to `mistake_log` (`mode='teaching'`). On completion, `recordSessionAction` (U2) returns the real reward payload. Degrades to text on Azure failure.
- Patterns to follow: the `Speaking.tsx` continuous-conversation rewrite (single persistent `MediaStream`, fresh recorder per turn); the recast/grade JSON-verdict shape from `aiCheck.ts`; `persistAttempt`.
- Test scenarios:
  - Probe: the recast builder returns a diff highlighting the corrected span; an error-free turn yields praise + empty diff.
  - Manual (preview, live mic): a multi-turn conversation about the read article runs, ends in a recast, and the errors land in `history.mistake_log` with `mode='teaching'`.
  - `tsc` + `build` green.
- Verification: a real spoken conversation about the article → recast → reward → competence in `mistake_log`.

### Phase F — Engagement persistence + Web Push

### U10. Wire streak / goal / vocab / milestones to real engagement

- Goal: Replace the stub `learnHome`/`vocabularyStats` with real persisted engagement.
- Requirements: R12, R13, R16.
- Dependencies: U2, U8, U9.
- Files: `src/actions/teachingEngagement.ts` (`getEngagementAction`, `getReturnRecapAction`), `src/components/learn/ExploreFeed.tsx` (real streak chip), `src/components/learn/MilestoneMoment.tsx` (fired from real `seen_milestones`), remove the engagement stub exports from [stub.ts](../../src/lib/teaching/stub.ts).
- Approach: The feed header streak chip, the daily goal, and the words-known come from `teaching_engagement` + the graph. Milestones (first conversation, words-known thresholds, streak milestones) fire once via `seen_milestones`. A "since you were gone" recap (reviews due + streak status) is real.
- Patterns to follow: the dashboard `getStudyFocus` data-fetch pattern; the milestone-once marker.
- Test scenarios:
  - Probe: a returning user's recap lists exactly the reviews due + true streak status; a brand-new user's recap is empty (no fabricated welcome-back).
  - Probe: each milestone fires exactly once (idempotent on `seen_milestones`).
  - Manual: streak increments across days; the milestone fires once; numbers are real.
- Verification: persisted, honest streak/goal/words across sessions and days.

### U11. Web Push infrastructure + triggers

- Goal: The re-engagement channel (net-new).
- Requirements: R14.
- Dependencies: U2, U8.
- Files: `public/sw.js` (add `push` + `notificationclick` handlers, additive), `supabase/migrations/0034_push_subscriptions.sql`, `src/actions/push.ts` (`subscribeAction`/`unsubscribeAction`), `src/components/learn/PushOptIn.tsx` (real subscribe), `src/components/pwa/ServiceWorkerRegister.tsx` (expose `NEXT_PUBLIC_VAPID_PUBLIC_KEY` + `subscribe()`), `src/lib/teaching/push/send.ts` (web-push wrapper, server-only), `src/app/api/push/dispatch/route.ts` (Cron target running `pushTriggers.ts`), `vercel.json`/`vercel.ts` (hourly cron), `package.json` (`web-push`), probe: `active/probe-push-dispatch.mjs`.
- Approach: SW gains `push` (show notification from JSON) + `notificationclick` (focus/deep-link to `/learn`) without disturbing the existing fetch/cache strategy. Client `subscribe()` → `subscribeAction` stores the `PushSubscription`. The Cron route runs the **pure** `pushTriggers.ts` over opted-in users hourly and sends the one due notification each, capped + quiet-hours-aware, localized by the subscriber's `ui_language`. **User sets `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `NEXT_PUBLIC_VAPID_PUBLIC_KEY` in Vercel.**
- Patterns to follow: the hand-rolled SW philosophy (additive, deploy-safe); the env-var-set-by-user pattern; the InstallPrompt opt-in shape; iOS-PWA-only delivery note.
- Test scenarios:
  - Probe (Node): sign a sample payload with `web-push` + a throwaway VAPID pair → 201-shaped request (no real send), proving the dep + keys work.
  - Probe: the dispatch route, given fixture engagement rows + a fixed `now`, selects the correct due notification per user, respects the cap + quiet hours + opt-out.
  - Manual (preview, installed PWA): opt-in → a test dispatch arrives → tapping deep-links into `/learn`; SW change doesn't break offline/cache.
  - `tsc` + `build` + `i18n:check` green; `0034` live.
- Verification: opted-in devices receive honest, deep-linking pushes on real triggers.

### Phase G — Activation

### U12. Onboarding placement seeds the first real feed

- Goal: Convert a new account into an activated learner fast.
- Requirements: R15.
- Dependencies: U4.
- Files: `src/components/learn/OnboardingFlow.tsx` (persist interest + level), `src/actions/teaching.ts` (`completeOnboardingAction` → write `profiles.cefr_level` + a chosen topic, warm the first feed), `src/components/learn/GetStartedChecklist.tsx` (derive from real events).
- Approach: Placement writes the level + interest to `profiles`, warms the first topic feed (so the first open is a cache hit), and routes into the feed. The checklist derives "done" from real events (placement done, first save, first conversation, push on) and self-dismisses.
- Patterns to follow: the placement bank/scoring pattern (Phase 2 exam-prep); `updateProfileAction`; the self-completing checklist shape.
- Test scenarios:
  - Probe: placement maps answers → a seeded level + topic + a warmed feed; the checklist derives done-state from real events and dismisses at completion.
  - Manual: a fresh account is walked from placement → a real leveled feed → first conversation within minutes.
- Verification: a new account reaches a real, leveled feed immediately after placement.

---

## Scope Boundaries

### Deferred to follow-up work
- **A second teaching language.** English-only first — the graph/harvest/lemmatization must be proven on one language before multiplying (roadmap decision).
- **Listening inside the article** (read-along audio via the existing TTS cache) — a natural add once reading is real, but not required for the loop; deferred.
- **The Theory Notebook** (curated grammar reference + deep-links from recasts) — pending Alex's content; the recast already stands alone.
- **Bring-your-own-content** (paste a URL/article to level) — the real-news pipeline is the primary source; BYO is a later input.
- **Pre-warming every topic** — start by warming on-demand + popular topics; a full topic-warm cron is an optimization.

### Outside this plan's identity
- **No republishing of provider article text.** We store/serve only original AI-leveled retellings + attribution (KTD1). This is a hard line, not a toggle.
- **No fabricated or pre-calibration metrics** anywhere (R16); eRVS stays "calibrating" until real.
- **No retrofitting the aggressive streak onto exam-prep** — teaching-only; exam-prep keeps its calm attendance strip.

---

## Risks & Mitigations

- **Harvest noise poisons coverage + eRVS (the #1 risk).** Mitigation: measure harvest precision on clean leveled text before enabling coverage/eRVS (U7 execution note); gate STT words; AI lemmatization cached. Until validated, headline words-known/session-count, not eRVS.
- **News provider: cost, rate limits, topic gaps, downtime.** Mitigation: provider behind a swappable seam (KTD2); content-hash cache so each topic's feed is generated once; **AI-generated-article fallback** when the provider fails (no empty feed); cron-warm popular topics.
- **Copyright.** Mitigation: never store/serve source text; AI writes an original leveled retelling; attribution + link out (KTD1).
- **Cost of AI leveling + translation + lemmatization at scale.** Mitigation: aggressive content-hash caching (articles, images, translations, lemmas each computed once); batched `chatJson`; Haiku default.
- **CSP / news images.** Mitigation: proxy images into Supabase Storage (CSP already allows `*.supabase.co`) — never hotlink arbitrary domains.
- **Web Push is fiddly (VAPID, iOS-PWA-only).** Mitigation: `web-push`, the existing PWA as the iOS path, a Node payload-signing probe before UI, user-set VAPID env; degrades to the in-app recap if a user never opts in.
- **New env vars require the user.** The news provider key + 3 VAPID keys must be set in Vercel by the user (Claude cannot) — flagged in Open Questions.
- **Scope: this is multi-session.** Mitigation: phased so each slice ships something real (A persistence → B real feed → C reading → D graph → E talk → F engagement/push → G activation); the graph (D) and news pipeline (B) are the two heavy slices and may each warrant their own focused session.

---

## Open Questions

- **News provider choice + key.** Which provider (GNews / NewsData.io / NewsAPI.ai / other)? You must create the account and set the API key in Vercel. Recommendation: pick by free-tier topic search + image URL + cost; the seam makes it swappable. (Resolve before U3 ships.)
- **VAPID keys + cron.** You must generate the VAPID keypair, set the three env vars in Vercel, and enable the hourly cron (Claude cannot). (Resolve before U11 ships.)
- **Harvest precision bar.** What precision counts as "clean enough" to enable coverage/eRVS (e.g., ≥90% correct lemmas on the sample)? (Resolve in U7 from the probe.)
- **Daily-goal default + streak qualification.** Does the streak count any started session, or one that hits the goal? Recommendation: any session counts for the streak; the goal is the separate ambitious ring. (Resolve in U2.)
- **Push cadence + quiet hours defaults.** Recommendation: 1/day (streak-at-risk > reviews-due > win-back), quiet 22:00-08:00 local, user-adjustable. (Resolve in U11.)
