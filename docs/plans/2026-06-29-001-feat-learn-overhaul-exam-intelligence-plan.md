---
status: completed
date: 2026-06-29
deepened: 2026-06-29
slug: learn-overhaul-exam-intelligence
title: Learn overhaul (search-first feed + real curation + niche sources + Theory Notebook) + exam-prep intelligence
origin: direct request (no upstream brainstorm)
branch: feat/teaching-mode
---

# Learn overhaul + exam-prep intelligence

> **Reshaped after a 7-persona ce-doc-review (2026-06-29)** — coherence, feasibility, adversarial,
> scope, product, design, security. Verdict: buildable, no blockers, but several decisions were
> re-specced. Highest-impact changes folded in: (1) the news curation now makes interestingness a
> **primary** signal (not gated behind the photo tier) and **folds the score into the existing
> headline call** (zero extra latency); the objective is **specific + substantive + fresh**, NOT
> "surprise/novelty" (the tabloid/over-claim axis). (2) Genuine non-mainstream needs **niche keyless
> RSS sources added alongside Bing** (a rerank can't make a mainstream index non-mainstream) — user
> chose BOTH. (3) Theory ships **correctness-gated + a proofread core first**, then the broad scrape
> (user chose this). (4) Assessment per-skill readiness is **honest: only the MCQ-measurable skills**
> (reading + use-of-English); writing/speaking/listening come from real graded history, with
> **history > placement** precedence. (5) A **dedicated `placement_sessions` table**. (6) Overachieve:
> the assessment → plan → today loop is made **visibly closed** with a "why this plan" provenance line.

## Problem frame

Three areas, one plan:

- **(A) Learn feed** — `/learn` ([page.tsx](<src/app/(app)/learn/page.tsx>)) gates new users behind a two-step `/learn/onboarding`; the search is an icon-only form; there's no level control and no refresh (stories stick on the 1h cache); and the news reads mainstream/generic. The user wants: land straight on the feed, a prominent search + clear button, a clear CEFR level control, a refresh-for-new-news control, and **much more interesting / less generic / non-mainstream news** (the heaviest emphasis).
- **(B) Theory** — there is no grammar reference in Learn. The roadmap's **K6 Theory Notebook** (docs/teaching-mode-roadmap.md §3b): curated grammar/usage entries under `src/lib/teaching/theory/`, tagged by CEFR level + topic, stable ids, browsable, deep-linkable from recasts/mistakes, separate from news.
- **(C) Exam-prep** — placement is a single-page 8-item MCQ that only estimates CEFR ([bank.ts](src/lib/placement/bank.ts)); the study plan ([planner.ts](src/lib/study/planner.ts)) is a generic backward schedule; the daily plan ([getDailyTriage](src/actions/study.ts)) is a fixed 3-item list. The user wants a more complex adaptive multi-skill per-exam assessment, a plan tailored to exam + level + weakness, and a better daily plan.

## Decisions confirmed (user, 2026-06-29)

- **D1 — Curation = real + non-mainstream.** Make interestingness a **primary** ranking signal (not gated behind photo availability); objective = **specific (named entities/numbers) + substantive + fresh + less generic**, with an explicit anti-sensational guard (NOT surprise/novelty). Fold the score into the existing `levelHeadlines` call (no extra AI round-trip). **Add a small curated set of niche/quality keyless RSS sources alongside Bing** ("both" — a rerank alone cannot make a mainstream index non-mainstream).
- **D2 — Theory = broad scrape + correctness gate + proofread core first.** Keep the comprehensive multi-source scrape, but add an **AI correctness-check pass** (every example grammatical, every rule accurate) + a **hand-proofread CORE** of the highest-frequency topics shipped first; the broad set follows in a separate run. Synthesize from **multiple** sources with **own examples** (editorial-copyright safety), generic attribution.
- **D3 — Feed = search-first, keep For-you** (derived from searches + reading history; no onboarding interest needed). Removing the gate must not break For-you or level-setting.
- **D4 — Assessment = adaptive, multi-skill, per-exam, HONEST.** Adaptive deterministic branching; outputs a CEFR estimate **+ per-skill readiness for the MCQ-measurable skills only** (reading, use-of-English). Writing/speaking/listening readiness comes from real graded `history`, never fabricated from MCQs. **Precedence: graded history > placement** (placement only fills skills with no history). A **dedicated `placement_sessions` table**.

## Scope boundaries (non-goals)

- **Not** rebuilding the generation engine, scoring pipeline, or adding new exams/languages.
- **Not** an MCQ-derived writing/speaking readiness number (honest-numbers rule — those come from graded history).
- **Not** the full Slice-5 readiness-gated grammar syllabus — only the lightweight recast→theory deep-link.
- **Not** an API-keyed news source — Bing + the new niche feeds are all **keyless** RSS.
- **Not** touching exam-prep's calm surfaces beyond the named study-plan + today-plan improvements.

### Deferred to follow-up work

- Mid-test AI-generated assessment items (the adaptive test uses a curated, single-answer-validated bank).
- The Personal Notebook half of K6 (a read view over `mistake_log` + the graph + notes) — the Curated Theory half ships first.
- Error-type taxonomy + the gated syllabus (Slice 5b).
- Theory + Learn-shell localization (ships English, like the rest of the shell).
- The broad theory scrape **B2b** runs as its own orchestration after the proofread core (B2a) ships.

## Requirements trace

| # | Requirement | Unit |
|---|---|---|
| R1 | New users land directly on the feed (no onboarding gate); default level B1; a first-load nudge to set level/topic | A1 |
| R2 | Prominent search bar + a clear, labelled Search button | A1 |
| R3 | A clear CEFR level control on the feed (persists via `cefrSchema`-validated write) | A1 |
| R4 | A Refresh control that fetches fresher news (bypasses the 1h cache); keeps cards visible; 3s cooldown | A3 |
| R5 | More interesting / specific / fresh / **non-mainstream** news — niche RSS sources + interestingness as a primary signal + anti-sensational | A2 |
| R6 | For-you still works without the onboarding interest (derived from searches/reads; verified non-empty default) | A1, A2 |
| R7 | A browsable Theory section (a tab in Learn → `/learn/theory`), entries tagged by CEFR level + topic, stable ids, no-raw-HTML render | B1 |
| R8 | Theory content scraped from MULTIPLE sources, **correctness-gated** + a proofread core shipped first | B2a (core), B2b (broad) |
| R9 | Recasts deep-link into the matching theory entry via a structured `topic` field on the recast | B3 |
| R10 | An adaptive multi-skill per-exam assessment → CEFR estimate + per-skill readiness **for measurable skills only** | C1 |
| R11 | A study plan tailored to exam + level + weakness (history > placement precedence; per-skill sub-actions; exam-scoped) + a "why this plan" provenance line | C2 |
| R12 | A better daily "today" plan (paced, history+placement merge, optional theory nudge gated on B3) | C3 |
| R13 | tsc + build + i18n green; the migration applied + RLS/constraint-probe-verified live; per-unit commits | all |

## Key technical decisions

**KTD1 — Removing the gate = delete the redirect + an inline level control; reuse the existing profile write.** [page.tsx:28](<src/app/(app)/learn/page.tsx>) drops the `if (!learn?.onboarded && !cefr_level) redirect("/learn/onboarding")`; the route stays reachable. The level control calls the existing `updateProfileAction({ cefrLevel })` ([profile.ts:45](src/actions/profile.ts) already writes `cefr_level` with `cefrSchema` validation + RLS) — **or** a thin `setLearnLevelAction` validated by `cefrSchema` from [profile/types.ts](src/lib/profile/types.ts) (NOT a plain `z.string()` — the `cefr_level` column has no DB check). `resolveLevel` ([teaching.ts:163](src/actions/teaching.ts)) already defaults null → **B1**; the control pre-selects B1 when unset. For-you's no-interest fallback is verified solid: `buildForYouTopics(null, [])` → `DEFAULT_TOPIC "Space"` ([forYouTopics.ts:74](src/lib/teaching/forYouTopics.ts)). Add a dismissible first-load nudge ("set your level / pick a topic") since the gate that forced this is gone.

**KTD2 — Curation done right: interestingness is a PRIMARY signal, folded into the existing headline call, with niche sources.** Three coordinated changes, NO new per-feed AI call:
1. **Fold the interestingness score into `levelHeadlines`** ([leveling.ts:25](src/lib/teaching/news/leveling.ts)) — it already receives each item's title+summary and runs once per feed; extend its JSON output to return, per item, the leveled headline **and** an `interest` score (0-1) on **specificity (named entities/numbers) + substance + freshness signals**, with the existing anti-sensational guard extended ("a sensational/overstated framing is a NEGATIVE signal"). Zero added round-trips (replaces the originally-planned separate `curate.ts` chatJson).
2. **Rank by interestingness as a primary key with a BOUNDED photo penalty**, not a within-tier tiebreak. In `selectDiverse` ([provider.ts:159](src/lib/teaching/news/provider.ts)) replace the strict `tier()` sort + `a.i - b.i` tiebreak with `score = interest − (no_photo ? PHOTO_PENALTY : 0)`, so a high-interest photoless niche story can outrank generic photo wire-copy, while ties still prefer the photo. (Today's pure photo-first tier silently neuters interestingness because ~half the keyless feed is photoless — exactly the non-mainstream stories.)
3. **Add niche keyless RSS sources** (D1): a small curated `NICHE_FEEDS` list (quality/independent outlets with RSS) fetched alongside Bing in `fetchNewsItems` and merged into the candidate pool (reuse the existing RSS-parse + enrich path). Reformulate `expandQueries` toward **specific/niche angles** (Bing caps ~12 results, so the lever is query wording + the new sources, not a bigger pool). Graceful fallback: a scoring/source failure degrades to today's photo-first order (never a failed feed).

**KTD3 — Refresh = `force` that skips the cache AND varies the set.** `getFeed`/`getForYouFeed` ([feed.ts:50,138](src/lib/teaching/news/feed.ts)) gain `opts?: { force?: boolean }`; `force` skips the `cached.length >= FEED_MIN_CACHED` early return. Because `articleId = sha256(topic|level|url)`, a re-fetch of the same URLs upserts the same ids → same stories; so on refresh **rotate the expansion angles and/or exclude the currently-shown ids** so the set actually varies. Honest copy: "re-fetches the latest from the source." Keep current cards visible + a button spinner + a **3-second cooldown** (a `lastRefreshed` timestamp, not just a click-debounce). For-you `force` re-spends N topics; cap to the active topic OR verify under `FORYOU_TOPIC_TIMEOUT_MS`; a per-topic timeout degrades to that topic's prior order, never a vanished topic.

**KTD4 — Theory is static data + a no-raw-HTML reader; content correctness-gated.** Client-safe `TheoryEntry` (`id`, `level: CefrLevel`, `topic`, `title`, `summary`, `body` markdown, `examples[]`, `related: string[]`) under `src/lib/teaching/theory/`. The reader renders markdown with **no raw-HTML passthrough** (react-markdown without `rehype-raw`, OR a hand-rolled paragraph/bold/code renderer) — and a validator rejects any `body` containing an HTML tag (`<[a-z]`), so a `<script>` surviving the scrape can never reach a user. Theory is a **third tab in the Learn page** (Discover / Vocabulary / Theory) that links to its own `/learn/theory` route (the bottom tab bar is full at 5; that one ExploreFeed tab edit is **Stream-A-owned** to avoid a collision). Entry reader: summary + examples + a compact "related" card strip (2-3). A real empty state for no-match filters.

**KTD5 — Theory content: multi-source scrape + correctness gate + proofread core (D2).** A scrape tool under `active/theory-scrape/` (gitignored) drives the **firecrawl plugin skills** (`firecrawl:firecrawl-scrape` / `-crawl` / `-search` — these DO exist as plugin skills) over a **multi-source** list per topic; an LLM synthesizes original-structured entries with **its own examples** (editorial-copyright safety — don't reproduce one source's structure/examples). Then a **correctness-check AI pass** validates each entry (is the rule accurate? is every example grammatical? is the level tag right?) and flags failures. **B2a** ships a hand-proofread CORE (~15-20 entries on the most-recast topics: tenses, conditionals, articles, prepositions, modals) — the jury artifact. **B2b** runs the broad scrape (all 12+ topic clusters × levels) later through the same gates. A pure-stdlib structural validator (ids unique, valid level, ≥1 example, no HTML tags) runs in CI/bare-worktree. The committed artifact is the structured + gated entries.

**KTD6 — Adaptive assessment: deterministic branching over a single-answer-validated bank, honest per-skill, dedicated table.** Expand [bank.ts](src/lib/placement/bank.ts) to ~30-70 MCQ items tagged `skill` (a `DiagnosticSkillId`-compatible value) × `level`, each with **one defensibly-correct answer** (run a one-shot AI "which options could be correct?" validator at author time, like `verifyGeneratedKey`, to catch ambiguity — the project's #1 defect). A new `src/lib/placement/adaptive.ts`: start mid-range (B1), step the level by running accuracy, cover the **measurable** skills, stop at a confidence/length cap, score `PlacementResult { cefr: CefrLevel, perSkillReadiness: { skill: DiagnosticSkillId; accuracyPct: number }[] }` for **reading + use-of-English only**. Deterministic — no mid-test AI. Persist per-answer state + the final result in a **dedicated `placement_sessions` table** (id, user_id, state jsonb, result jsonb, status, RLS-by-user — modeled on the `sessions` RLS block at [0019_mock_sessions.sql:27](supabase/migrations/0019_mock_sessions.sql); NOT extending `sessions`, whose `exam`/`template` are NOT NULL → a placement INSERT would fail). Result UI shows the per-skill bars (currently only the level is shown).

**KTD7 — Tailored plan/today: merge placement + history with HISTORY precedence; make the loop visible.** [buildStudyPlan](src/lib/study/planner.ts) already sorts weakest-first; the new value is (a) **merge sources** — placement readiness fills reading/UoE *only when no graded history exists*; graded `diag.skills` from `history` always wins (an existing user is never regressed); (b) **per-skill sub-actions** ("Reading: 2 Part 6 exercises this week", not just "focus on Reading"), **scoped to the exam's supported skills**; (c) a **"why this plan" provenance line** tracing each focus to its source ("Listening front-loaded — your assessment showed Reading 82% / Use-of-English 54%"), reusing the `readiness.ts` transparency pattern — this is the overachieve win + the honest-numbers proof. [getDailyTriage](src/actions/study.ts) paces the item count to readiness + days-until-exam; the optional theory nudge is **gated on B3** (Stream C completes without it; wired post-merge).

## High-level technical design

```
PHASE A (feed — the #1 ask, done right)        PHASE B (Theory)              PHASE C (Exam-prep)
─────────────────────────────────────         ─────────────────            ──────────────────
/learn (drop gate, default B1, nudge)          firecrawl plugin skills      bank.ts: ~30-70 MCQs,
   │  level control (updateProfileAction)        │ multi-source scrape         skill×level, single-
   │  search + Search button                      │ → AI synth (own examples)    answer validated
   │  Refresh (force + angle-rotate, 3s cd)        ▼                            │
   ▼                                          AI CORRECTNESS gate            adaptive.ts (determin-
ExploreFeed (Theory tab → /learn/theory)         │ (rule accurate?             istic branch) + dedicated
   ▼                                              │  examples grammatical?)      placement_sessions
fetchNewsItems:                                   ▼                            │
   Bing  +  NICHE_FEEDS (keyless RSS) ──┐    B2a proofread CORE (~15-20)       ▼
   niche-angle expandQueries            │       ▼                          PlacementResult
   ▼                                    │    src/lib/teaching/theory/        { cefr, perSkillReadiness[]
enrich (photo + summary)               │    no-raw-HTML reader               (reading+UoE only) }
   ▼                                    │    /learn/theory (tab) + [id]        │
levelHeadlines  ALSO returns `interest` │       ▲                            ▼  (history > placement)
score (specific/substantive/fresh,      │       │ deep-link via recast.topic  planner.buildStudyPlan
anti-sensational)  ◄── ONE call         │    recast (buildRecast emits         (per-skill sub-actions,
   ▼                                    │     a `topic` field)  ──────────►    exam-scoped, "why this plan")
selectDiverse: rank by interest −       │                                      │
   bounded photo-penalty (NOT photo-    │                                      ▼
   gated)                               │                                getDailyTriage (paced;
   ▼                                    └──────────────────────────────► optional theory nudge ⇠ B3)
9 most interesting/specific/fresh, niche-inclusive       result UI shows per-skill bars
```

## Implementation units

> **Execution strategy (revised per review):** the streams are MORE coupled than the i18n sweep (B→C theory nudge; `ExploreFeed`/`teaching.ts`/`study.ts` shared edits), so this is a **hybrid**, not 3 blind parallel worktrees. **Parallelize the genuinely-independent heavy content/build work** — B2a/B2b (scrape, user-authorized agents) and the C1 bank authoring — and run the **coupled wiring serially in the orchestrator session**. Orchestrator-only steps: the **C1 migration** (apply + live RLS/constraint probe before any persist) and the **scrape dispatch**. Land B1's Theory tab as a Stream-A `ExploreFeed` edit; `RecastDiff.tsx` is Stream B; the C3 theory nudge is gated on B3.

### Phase A — Search-first feed + real curation + niche sources

### A1. Remove the gate; search-first feed with level + search controls
- **Goal:** New users land on the feed; prominent search + clear Search button; a CEFR level control (persisted); For-you kept; a first-load nudge (R1, R2, R3, R6).
- **Dependencies:** none.
- **Files:** `src/app/(app)/learn/page.tsx` (drop the redirect; read + pass `cefr_level`), `src/components/learn/ExploreFeed.tsx` (the level control + Search button + the Theory tab link; chrome layout — collapse level + Refresh into the chip row so the sticky block stays one row), `src/actions/teaching.ts` (reuse `updateProfileAction({cefrLevel})` OR a thin `cefrSchema`-validated `setLearnLevelAction`).
- **Approach:** per KTD1. Level change re-fetches (extend the ExploreFeed effect dep array) + persists. The Search button submits (same as Enter). First-load nudge dismissible. Default level B1.
- **Patterns to follow:** `updateProfileAction` ([profile.ts:45](src/actions/profile.ts)); `setLocaleAction` for action shape; the existing ExploreFeed mode/search/level state.
- **Test scenarios:** a new user (no `cefr_level`) lands on the feed (no redirect) at B1; changing the level re-fetches + persists (reload keeps it); the Search button submits like Enter; For-you with zero signals shows a non-empty default ("Space") feed; the nudge appears once + dismisses; an existing onboarded user is unaffected; the level + Refresh controls fit one row on a 390px phone.
- **Verification:** `npx tsc --noEmit` + `npm run build` green; a fresh account on the preview lands on a working feed.

### A2. Real curation: interestingness-primary + niche keyless sources
- **Goal:** Genuinely more interesting / specific / fresh / non-mainstream news (R5, R6).
- **Dependencies:** none (independent heavy work — parallelizable).
- **Files:** `src/lib/teaching/news/leveling.ts` (extend `levelHeadlines` to also return a per-item `interest` score; extend the anti-sensational guard), `src/lib/teaching/news/provider.ts` (`selectDiverse` ranks by `interest − bounded photo penalty`; reformulate `expandQueries` to niche/specific angles; add `NICHE_FEEDS` keyless RSS fetched + merged in `fetchNewsItems`), `src/lib/teaching/news/feed.ts` (thread the per-item score from the leveling call into the rows/ordering), probe `active/probe-curate.mjs`.
- **Approach:** per KTD2. ONE call (the existing leveling) yields headline + score; rank primary on score with a bounded photo penalty; merge niche RSS into the pool. Graceful fallback to photo-first on any failure.
- **Execution note:** characterization-by-probe on a REAL feed — `active/probe-curate.mjs` calls `fetchNewsItems` for a couple of topics and prints the curated order + scores; assert (a) a specific niche story ranks above generic wire copy, (b) a clickbait/overstated candidate does NOT win (the negative case), (c) a great photoless story can outrank a generic photo story, (d) count preserved at 9.
- **Patterns to follow:** the `chatJson` + graceful-fallback in `levelHeadlines`/`expandQueries`; the Bing RSS parse in `bingCandidates` (reuse for `NICHE_FEEDS`); the count-preserving cap in `selectDiverse`.
- **Test scenarios:** as in the probe (real-feed, negative case, photoless-can-surface, count); a niche RSS source appears in the pool; a leveling failure degrades to photo-first (no regression); no overstated headline ships (the anti-sensational guard holds).
- **Verification:** `node active/probe-curate.mjs` passes the four asserts; `npx tsc --noEmit` + build green; the preview feed (fresh topic) reads more interesting + includes non-mainstream sources.

### A3. Refresh control (fresher news, varied set)
- **Goal:** A Refresh button fetches fresher news and actually varies the set (R4).
- **Dependencies:** A1 (button UI), A2 (feed fetch signature + angle rotation).
- **Files:** `src/lib/teaching/news/feed.ts` (`force` opt skips the cache; exclude-shown-ids/angle-rotate), `src/actions/teaching.ts` (`getFeedAction`/`getForYouFeedAction` accept + thread `force`), `src/components/learn/ExploreFeed.tsx` (Refresh button + spinner + a 3s `lastRefreshed` cooldown; keep current cards visible).
- **Approach:** per KTD3. Keep cards visible during refresh; a failed refresh keeps the prior feed + a soft error; honest "latest from source" copy.
- **Patterns to follow:** the `getFeed` cache branch; the existing loading state.
- **Test scenarios:** Refresh on a warm topic re-fetches + (via angle-rotation/exclude-shown) shows a different set when the source has movement; a second tap within 3s is blocked by the cooldown; Refresh works in For-you + topic modes; cards stay visible during the fetch; a failed refresh keeps the prior feed.
- **Verification:** `npx tsc --noEmit` + build green; the preview Refresh varies the stories + respects the cooldown.

### Phase B — Theory Notebook (correctness-gated, core-first)

### B1. Theory schema + no-raw-HTML reader (browsable, deep-linkable)
- **Goal:** A browsable Theory section, separate from news, entries by level + topic with stable ids, safe render (R7, R9 surface).
- **Dependencies:** none (parallelizable; ships on seed entries until B2a fills the core).
- **Files:** `src/lib/teaching/theory/types.ts` (`TheoryEntry` + topic taxonomy), `src/lib/teaching/theory/index.ts` (registry: `getEntry(id)`, `byLevel`, `byTopic`, `search`), `src/lib/teaching/theory/entries/` (seed 3-5 entries), `src/app/(app)/learn/theory/page.tsx` (list by level+topic+search), `src/app/(app)/learn/theory/[id]/page.tsx` (reader), `src/components/learn/TheoryList.tsx` + `TheoryEntryView.tsx`, `src/components/learn/ExploreFeed.tsx` (the Theory tab link — Stream-A-owned edit).
- **Approach:** per KTD4. No-raw-HTML markdown render; the list filters by level + topic chips + text search; a real empty state; related entries as a compact card strip; unknown id 404s.
- **Patterns to follow:** the gold-exemplar static-data pattern ([speaking/exemplars.ts](src/lib/speaking/exemplars.ts)); ArticleReader prose classes + its loading state; the existing `TabBtn` in ExploreFeed; `EmptyTopic` for the empty state.
- **Test scenarios:** the list renders + filters by level/topic; search filters by title/topic; the no-match empty state shows; an entry renders summary + examples + related; an unknown id 404s; a `body` containing `<script>` is rejected by the validator (never rendered); the Theory tab is reachable from Learn.
- **Verification:** `npx tsc --noEmit` + build green; a browsable Theory section on the preview.

### B2a. Theory CORE — proofread, correctness-gated seed set
- **Goal:** A hand-proofread, correctness-gated core of the highest-frequency topics — the jury artifact (R8).
- **Dependencies:** B1 (the schema).
- **Files:** `active/theory-scrape/` (gitignored: multi-source list + scrape output), `src/lib/teaching/theory/entries/` (committed CORE entries), `scripts/check-theory.mjs` (pure-stdlib validator: unique ids, valid level, ≥1 example, NO HTML tags).
- **Approach:** per KTD5. Scrape ~15-20 entries (tenses, conditionals, articles, prepositions, modals) from MULTIPLE sources via the firecrawl plugin skills; LLM synthesizes with its OWN examples; an AI correctness-check pass flags any inaccurate rule / ungrammatical example; Alex proofreads the core before commit. Generic attribution.
- **Execution note:** orchestrator-dispatched (user-authorized agents). The correctness gate + a human proofread are REQUIRED before commit — structure validation is not enough.
- **Patterns to follow:** the `firecrawl scrape --only-main-content` pattern (gold exemplars); the pure-stdlib validator shape of [scripts/check-i18n-parity.mjs](scripts/check-i18n-parity.mjs).
- **Test scenarios:** the validator passes (unique ids, valid levels, ≥1 example each, zero HTML tags); every core entry's examples are grammatical (correctness pass + proofread); the core renders in the B1 reader across levels; no entry reproduces a single source's structure/examples verbatim.
- **Verification:** validator passes; the core is populated + proofread on the preview.

### B2b. Theory BROAD scrape (separate run)
- **Goal:** Comprehensive coverage across all topic clusters × levels (R8), through the same gates.
- **Dependencies:** B2a (the proven pipeline + gates).
- **Files:** `active/theory-scrape/`, `src/lib/teaching/theory/entries/` (the broad set).
- **Approach:** per KTD5 — the full topic taxonomy (relative clauses, reported speech, passive, gerunds/infinitives, word formation, collocations, phrasal verbs, …) partitioned across parallel agents (disjoint topic clusters → no file collisions), each through the correctness gate; a spot-read before commit. **Runs as its own orchestration after B2a ships** (deferred from the first execution pass).
- **Test scenarios:** the validator passes on the full set; the correctness pass flags + removes/repairs bad entries; topic coverage is complete (≥1 entry per core topic per relevant level).
- **Verification:** validator + correctness pass green; Theory populated across the taxonomy.

### B3. Deep-link recasts → theory entries (structured)
- **Goal:** A recast links to the matching theory entry deterministically (R9).
- **Dependencies:** B1 (entry ids).
- **Files:** `src/lib/teaching/conversation/recast.ts` (`buildRecast` also asks the model for a `topic` from the theory taxonomy, in the SAME call — small, cheap; the `Recast` type gains an optional `topic?: string`), `src/lib/teaching/theory/match.ts` (map `recast.topic` → a `TheoryEntry` id), `src/components/learn/RecastDiff.tsx` (a "Learn the rule →" link when a match exists — Stream B).
- **Approach:** per KTD6 deep-link. Deterministic `topic` → entry-id map (not string-grepping the free-text note); render the link only on a confident hit (omit otherwise). Do NOT claim it keys off exam-mode mistake `pattern.category` (that taxonomy is exam-mode only).
- **Patterns to follow:** the existing `buildRecast` shape ([recast.ts:53](src/lib/teaching/conversation/recast.ts)); the deterministic mapping style of `diagnosticSkillForPart`.
- **Test scenarios:** a past-tense recast emits `topic: "tenses-..."` and links to that entry; a recast with no taxonomy match shows no link (no broken link); the link opens the correct entry; old recasts without `topic` degrade to no link.
- **Verification:** `npx tsc --noEmit` + build green; a recast on the preview shows a working "Learn the rule" deep-link.

### Phase C — Exam-prep intelligence

### C1. Adaptive, multi-skill, per-exam assessment (honest per-skill)
- **Goal:** An adaptive MCQ test → CEFR estimate + per-skill readiness for the measurable skills, persisted (R10).
- **Dependencies:** none for the runner (the bank authoring is independent/parallelizable); the migration is orchestrator-run first.
- **Files:** `src/lib/placement/bank.ts` (~30-70 items, `skill: DiagnosticSkillId × level`, single-answer-validated), `src/lib/placement/adaptive.ts` (deterministic branching + per-skill + overall scoring), `src/lib/placement/scoring.ts` (`PlacementResult` gains `perSkillReadiness: { skill: DiagnosticSkillId; accuracyPct: number }[]`), `src/actions/placement.ts` (start/answer/finish over the session), `src/app/(app)/placement/` (multi-step adaptive UI + per-skill result), `supabase/migrations/00NN_placement_sessions.sql` (dedicated table, RLS-by-user), probes `active/probe-adaptive.mjs` + a bank single-answer validator.
- **Approach:** per KTD6. Start B1; step level by running accuracy; cover measurable skills; stop at a cap; score per-skill (reading + UoE) + overall CEFR; persist per-answer (refresh-safe). Mobile: ONE question per screen, "Question N of M", full-width stacked options, "Calculating your level…" after the last answer. A completed session renders the result + a "Retake" option; keep the Dashboard diagnostics link.
- **Execution note:** the migration is applied + **live-probed** (`pg_get_constraintdef` + `information_schema.columns` + a cross-user SELECT/INSERT RLS probe) BEFORE any persist (the IELTS grade-then-fail guard). The bank's single-answer validator runs at author time.
- **Patterns to follow:** `scorePlacement` transparency; the `sessions` RLS block ([0019_mock_sessions.sql:27](supabase/migrations/0019_mock_sessions.sql)) for the new table; `submitPlacementAction` ([placement.ts](src/actions/placement.ts)) for the level write; `verifyGeneratedKey` for the ambiguity check.
- **Test scenarios:** all-correct → high CEFR + high reading/UoE readiness; all-wrong → low; strong-reading/weak-UoE → a per-skill split; the test stops at the cap; a mid-test reload resumes the session; the result persists + is readable by C2/C3; an unauth start is rejected; the bank validator flags any item with >1 defensible answer; per-skill bars render on the result screen.
- **Verification:** `node active/probe-adaptive.mjs` + the bank validator pass; the migration is live-probed; `npx tsc --noEmit` + build green; a full run on the preview yields a CEFR + per-measurable-skill readiness.

### C2. Study plan tailored to exam + level + weakness (history > placement)
- **Goal:** A specific, exam-scoped, weakness-front-loaded plan with visible provenance (R11).
- **Dependencies:** C1 (`perSkillReadiness`, optional — degrades to history-only).
- **Files:** `src/lib/study/planner.ts` (`buildStudyPlan`: per-skill sub-actions, exam-scoped skills, the merge), `src/actions/study.ts` (`getStudyPlan` merges placement reading/UoE with `diag.skills`, **history wins**), i18n `dashboard` plan keys (all 4 locales).
- **Approach:** per KTD7. Replace the generic rotation with weakness-ranked, exam-scoped, named sub-actions; merge placement (reading/UoE, only where no history) with history (always wins); the final week stays mixed review; add the "why this plan" provenance line.
- **Patterns to follow:** the current `buildStudyPlan` purity + `Translate` injection; `diagnosticSkillForPart`; the `readiness.ts` formula-string transparency.
- **Test scenarios:** a Listening-weak learner gets Listening front-loaded with a named sub-action; a learner with graded Listening history + a contradicting placement → history wins; no-assessment + no-history → today's generic rotation (no regression); each block shows its provenance; the final week is mixed review; new strings in all 4 locales.
- **Verification:** `npx tsc --noEmit` + build + `npm run i18n:check` green; the preview plan reads tailored + shows provenance.

### C3. Better daily "today" plan
- **Goal:** A smarter, paced daily triage (R12).
- **Dependencies:** C1 (optional), B3 (the theory nudge — gated; Stream C completes without it).
- **Files:** `src/actions/study.ts` (`getDailyTriage`: pacing + the history+placement merge + done-state), `src/components/study/DailyTriage.tsx` (any new item kinds), i18n `dashboard` triage keys (all 4 locales).
- **Approach:** per KTD7. Compose review + the single highest-leverage weak-area drill (merged source) + a paper + (gated on B3) an optional "read the rule" nudge when a recurring mistake maps to a theory topic; pace the count to readiness + days-until-exam; infer done-state.
- **Patterns to follow:** the existing `getDailyTriage` + `TriageItem`; `countAttemptsToday`; the B3 match (gated import).
- **Test scenarios:** due reviews + a weak skill + an exam in 5 days → review + that drill + a paper, paced up; papers done today show as done; a recurring tense mistake adds a "read the rule" nudge (when B3 is present); no-data learner sees a starter set; the nudge is absent (no error) when B3 isn't wired; new strings in all 4 locales.
- **Verification:** `npx tsc --noEmit` + build + i18n green; the preview today plan reads smarter + paced.

## Sequencing & parallelization (hybrid)

- **Independent heavy work → parallel agents (user-authorized):** B2a + B2b (theory scrape — disjoint topic clusters) and C1's bank authoring. The orchestrator merges + validates their committed output.
- **Coupled wiring → orchestrator-serial in this session:** A1→A2→A3 (shared `ExploreFeed.tsx` + `teaching.ts`); B1 + B3 (B1's Theory tab is a Stream-A `ExploreFeed` edit; `RecastDiff.tsx` is B); C1 runner + C2 + C3 (shared `study.ts`; C3's nudge gated on B3).
- **Orchestrator-only steps:** the C1 migration (apply + live RLS/constraint probe before any persist) + the scrape dispatch.
- **Cross-stream rules (verified):** the only shared action file is `teaching.ts` (A1 + A3, serial in Stream A). B1's Theory tab edit to `ExploreFeed.tsx` is Stream-A-owned so A owns that file exclusively. `RecastDiff.tsx` is Stream B (B3). `study.ts` is Stream C (C2 + C3, serial). C3's theory nudge is a hard B3 dependency — gated/feature-flagged so C completes without B.
- Commit per unit; `npm run build` + `npm run i18n:check` at phase boundaries; push per phase; poll the preview READY. **Front-load Phase A** (the demo-visible #1 ask) and make C1's per-skill result screen a deliberate showpiece.

## Risks & dependencies

- **Curation still source-bounded** — niche RSS + interestingness-primary + photo-penalty deliver real non-mainstream/interesting gains, but quality depends on the niche feed list; graceful fallback to photo-first on any failure. The score is folded into the existing call → no added latency.
- **Theory correctness (jury credibility)** — the AI correctness gate + a human proofread of the core + multi-source synthesis with own examples; B2b deferred so the core ships clean first.
- **Scraped-content XSS** — no-raw-HTML renderer + a validator that rejects any HTML tag in a body.
- **Placement honesty** — per-skill readiness only for reading/UoE; writing/speaking/listening from graded history; history > placement precedence (no regression). The dedicated table + live RLS/constraint probe guards the grade-then-fail-INSERT class.
- **Bank ambiguity** — a single-answer validator at author time (the project's #1 defect).
- **Removing the gate** — verified: B1 default + default-topic For-you fallback are solid; a first-load nudge restores the personalization the gate used to force.
- **Parallel-agent coupling** — hybrid execution (independent content parallel, coupled wiring serial) + the documented cross-stream file rules avoid the i18n-sweep merge pain.
- **i18n** — new plan/today strings to all 4 locales; theory + Learn shell stay English (tracked follow-up).

## Deferred to implementation

- The exact `NICHE_FEEDS` source list + the `expandQueries` niche-angle wording + the `PHOTO_PENALTY` value + the interestingness rubric — tuned on the real-feed probe.
- The adaptive runner's start level, step rules, stop/length caps, and the bank's per-cell item count — tuned on the probe.
- The theory topic taxonomy partition across scrape agents — finalized when the multi-source list is curated.
- The Refresh angle-rotation vs exclude-shown-ids choice — decided at execution.
- `updateProfileAction` reuse vs a thin `setLearnLevelAction` — decided at execution (both `cefrSchema`-validated).
