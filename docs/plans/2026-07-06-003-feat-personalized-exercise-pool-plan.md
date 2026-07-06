# Personalized exercise pool: the pool as a personalization engine

**Date:** 2026-07-06 · **Status:** requirements finalized — entering /cl build loop (prompt-contracts + lfg)
**Supersedes/extends:** Fix 1 + Fix 2 of `2026-07-06-001-perf-instant-generation-plan.md`
**Scope directive (Alex, 2026-07-06):** applies to **ALL exams and ALL parts/items of each** — every code in `EXAM_CODES` × every slug in that exam's registry `supportedParts`. Nothing in fill, serve, or selection may be scoped to a subset of exams; coverage grows lazily per (exam, part) cell but the machinery is exam-agnostic by construction.
**Goal:** exercises serve instantly (<1s common path) AND every serve is the *most useful possible exercise for this learner right now* — chosen by level, weaknesses, vocabulary state, and interests.

---

## 0. Decisions (forks resolved 2026-07-06 — recommendations adopted on Alex's go)

- **KTD1 → item bank.** Reusable shared rows + a `pool_serves` per-user serve log (not delete-on-claim). Cheaper (one generation serves many users) and enables calibration.
- **KTD2 → both tiers, tier 1 first.** Shared bank + fit-scored selection ships first; personal pre-gen queue second.
- **KTD3 → yes, teaching→exam crossing allowed.** Exam selection/generation may read `word_knowledge` + interests. One-way read; the mode-isolation rule (history reads filter `mode='exam'`) is untouched.
- **KTD4 → visible difficulty chip.** `support|standard|stretch` shown honestly; practice only, never mocks.
- **KTD5 → pool serves the practice selector + "Do this next" + plan tasks.** "Another like this", custom tests, and mocks stay live-generation.

## 0b. What must not go wrong (failure list — seed for the prompt-contracts checklist)

1. **No repeats:** a user must never be served a pool row they already got, nor one colliding with their recent history titles/topics (`pool_serves` ∪ the existing title/`topic_normalized` exclusion).
2. **No cross-user leakage:** personal (tier-2) rows are readable ONLY by their owner (RLS); shared rows must NEVER be generated with personal context. Writes are service-role only.
3. **No invalid serves:** every served row re-parses through `exerciseSchema`; `prompt_version` mismatch or `retired_at` set ⇒ never served. Pool rows run the FULL existing pipeline (validate + key check) at fill time.
4. **No regression on miss or on non-pool surfaces:** pool miss falls through to today's live generation unchanged (no added serial calls); mocks/custom tests/"Another like this" byte-identical. If the `exercise_pool` table does not exist yet (migration not applied), the serve path catches the error and falls through to live gen — the branch must be deployable before the migration lands.

## 0c. FAILURE contract (prompt-contracts escalation — any unchecked item = not done)

Each item names its verification method. Items marked **[handoff]** cannot be verified live this session (Supabase MCP unauthenticated) — the probe artifact must exist and the item is re-verified at handoff.

**F1 — repeats**
- F1.1 The pool serve excludes every row already in `pool_serves` for the caller. *Verify: code read of the serve query/filter.*
- F1.2 The serve also applies the caller's existing title/`topic_normalized` exclusion lists (same arrays practice.ts already computes). *Verify: code read.*
- F1.3 A `pool_serves` record is written in the same serve before the exercise is returned. *Verify: code read (no fire-and-forget gap that lets a double-click serve the same row twice).*

**F2 — cross-user leakage**
- F2.1 RLS: shared rows (`user_id IS NULL`) authenticated-read; personal rows owner-read only. *Verify: migration SQL read + negative-probe SQL file. [handoff: run probes live]*
- F2.2 No authenticated INSERT/UPDATE/DELETE policy on `exercise_pool`; writes go through the admin client only. *Verify: migration read + grep for non-admin writes.*
- F2.3 The shared (tier-1) fill path structurally cannot receive personalization input — the personalization block is only reachable from the per-user fill. *Verify: call-graph grep of `buildPrompt` personalization param.*
- F2.4 `pool_serves` RLS: a user reads/writes only their own serve records (or service-role only). *Verify: migration read. [handoff]*
- F2.5 The "Why this exercise" line derives only from the caller's own signals. *Verify: code read of the fit-explanation builder.*

**F3 — invalid serves**
- F3.1 Every served row re-parses through `exerciseSchema` before return; a parse failure retires the row and falls through to live generation (never a user-facing error). *Verify: code read + a node probe with a corrupted row.*
- F3.2 The serve filters `retired_at IS NULL` AND `prompt_version` = current. *Verify: code read.*
- F3.3 The fill path runs the SAME pipeline as live generation (normalize → Zod parse → validatePartShape → key check) — no shortcut generator. *Verify: fill calls the existing `generateExercise` entry, confirmed by code read.*

**F4 — no regression**
- F4.1 On pool miss, the remaining flow is today's live generation unchanged (no added serial awaits before the gen call). *Verify: diff read of `generateExerciseAction`.*
- F4.2 ANY pool DB error (including relation-does-not-exist before the migration lands) is caught, logged once, and falls through to live gen. *Verify: try/catch wraps the pool lookup; code read.*
- F4.3 Mocks, custom tests, and "Another like this" never consult the pool. *Verify: grep pool-serve call sites.*
- F4.4 `POOL_DISABLED=1` bypasses the pool entirely (serve + refill). *Verify: code read.*
- F4.5 `npx tsc --noEmit` and `npm run build` green in the worktree. *Verify: run.*

**F5 — migration safety**
- F5.1 Migration 0040 is purely additive (new tables + a nullable `history.pool_row_id`); no existing row can be invalidated. *Verify: SQL read.*
- F5.2 The RLS negative-probe SQL file exists and covers: cross-user personal-row read denied, authenticated direct write denied, shared-row read allowed. *Verify: file read. [handoff: execute live]*

## 1. Reframe

The original pool plan treated the pool as a latency cache: pre-generate generic rows, claim one, refill. This plan reframes it: **the pool is an item bank plus a matching layer.** Generation happens off the click path (that alone gives <1s), which means at serve time we have a *choice* among candidate rows — and choice is where personalization lives. Latency and tailoring stop being competing goals; the pool buys both.

Two tiers:

- **Tier 1 — shared item bank + fit-scored selection.** Shared rows (like `listening-audio` / `leveled_articles`) enriched with metadata at fill time; a deterministic scoring function picks the best row for the caller. Cost-amortized, cold-start friendly, instantly explainable.
- **Tier 2 — personal pre-generation queue.** Per-user rows generated in the background (post-submit / on plan view) with a personalization prompt block: the learner's mistake patterns, due vocabulary, interests. Deepest tailoring, RLS-scoped to the user, served when they follow "Do this next".

## 2. Signals we already have (no new collection needed)

| Signal | Source | Freshness |
|---|---|---|
| CEFR level / target exam / exam date | `profiles` (Phase 0b) + placement (`placement_sessions`) | per profile |
| Rolling per-part accuracy | `history` (score/max_score, per_item) | every attempt |
| Weakest part / skill | `mergeWeakAreas` ([weakAreas.ts](../../src/lib/study/weakAreas.ts)), `getStudyFocus` | live |
| Mistake pattern tags | `mistake_log[].pattern` (Phase 3 classifier, [mistakeLog.ts](../../src/lib/exercises/mistakeLog.ts)) | per classify run |
| Grammar-topic gaps | recast→theory classification (`THEORY_TOPIC_IDS`, [match.ts](../../src/lib/teaching/theory/match.ts)) | per conversation |
| Vocabulary state (known/learning/due) | `word_knowledge` + SRS ([srs.ts](../../src/lib/teaching/graph/srs.ts)) | live |
| Interests / topics read | `preferences.learn.topic` + `leveled_articles.topic` via `source_article_id` | live |
| Committed study plan (today's task, weekly skill focus) | `study_plans` ([planEngine.ts](../../src/lib/study/planEngine.ts)) | live |
| Recent titles/topics (repeat exclusion) | `history.title` / `topic_normalized` (already queried in [practice.ts](../../src/actions/practice.ts)) | live |

The only genuinely new derived data is **per-row metadata** (computed once at fill time) and **per-row outcome stats** (accumulated from attempts).

## 3. Ideas (full list, kept and cut)

### Kept

**A. Reusable item bank instead of delete-on-claim.** Rows are served to many users; a `pool_serves` record (user_id, row_id) prevents repeats per user. One generation amortizes across users (cost drops below today's), and reuse is what enables idea H (calibration). Repeat safety = `pool_serves` ∪ the existing title/topic exclusion lists.

**B. Metadata-enriched rows.** At fill time, stamp each row with: `topic_normalized` (already derived), `grammar_focus` tags (the generator names 1-3 tags from the theory-topic vocabulary in the same JSON response — zero extra calls), `vocab_lemmas` (content words via the existing tokenizer — deterministic, no AI), `difficulty` (self-assessed `support|standard|stretch` within the level, same response), `prompt_version` (retire stale rows after prompt upgrades).

**C. Fit-scored selection (the tier-1 core).** Deterministic, explainable score over candidate rows:
`fit = w1·weakAreaMatch (grammar_focus ∩ mistake patterns/theory gaps) + w2·vocabOverlap (vocab_lemmas ∩ learning-status lemmas) + w3·difficultyFit (rolling part accuracy → support/standard/stretch) + w4·topicInterest (learn.topic + read-article topics) + w5·unseen/freshness`.
Pure function, node-probe-able, no AI call at serve time. Surface a one-line **"Why this exercise"** ("targets dependent prepositions · includes 3 words you're learning") — honest, jury-friendly.

**D. Personal pre-generation queue (tier 2).** After each submit (and on dashboard/plan view), Next 15 `after()` pre-generates 1-2 exercises for the user's *predicted next need* — the study plan's next task, else `getStudyFocus().weakest` — into per-user pool rows (`user_id` set, RLS owner-scoped). The "Do this next" card and plan tasks then serve instantly AND personally.

**E. Weakness-injected generation (tier-2 prompt block).** New optional `personalization` param on `buildPrompt` (it currently has no steer params): recent mistake patterns as instructions ("include 2 items testing dependent prepositions"), 2-4 due/learning lemmas to weave naturally into the passage, a topic steer from interests. **Personal rows only** — shared rows must stay generic (reusability + no personal-data leakage). Authenticity guard: the block is additive; exemplars + surface conventions still anchor format, and the block explicitly says "do not distort the exam format".

**F. Difficulty dial within level.** `support|standard|stretch` as a calibration nudge in the prompt, driven by rolling accuracy (<50% → support, >85% → stretch). **Practice only, never mocks.** Shown as a small chip ("Stretch") per the honest-numbers rule.

**G. Vocabulary weaving / SRS bridge.** Exam passages that re-expose due words double as spaced repetition. One-way read from `word_knowledge` into exam generation (KTD3: approved).

**H. Calibration flywheel (the item-bank payoff).** Tag each attempt with the pool row that produced it (`history.pool_row_id`, nullable). `per_item` is already stored per attempt keyed by itemKey, so per-row/per-item pass rates across users fall out of a query. Auto-retire rows with an ambiguity signature (an item that otherwise-strong users fail at a high rate = suspect key — the same defect class the key-check pipeline exists to catch, now caught empirically). The pool self-curates toward high-quality items.

**I. Cold start.** New user → placement → `cefr_level` → shared rows selected by difficultyFit only; personalization terms activate as signals accumulate (each term contributes 0 when its signal is empty — no special-casing).

**J. Speaking photo decoupling.** Independent of the pool. Photo generation moves to fill time for pooled rows (invisible), and to warm-on-mount (`ensureSpeakingImagesAction`, the listening-audio pattern) for live generations.

### Cut (and why)

- **AI-ranked selection** (a model picks the best row per serve): an AI call at serve time re-introduces the latency the pool exists to remove; the deterministic score is explainable and free.
- **Per-user fine-tuned difficulty (ELO per item/user):** over-engineering at this data volume; the 3-notch dial captures the value.
- **Personalizing shared rows:** breaks reuse and leaks personal context into rows other users can read. Hard no.
- **Cross-exam level swaps** (serve B1 content to a struggling FCE user): breaks exam authenticity and the part-format contract; the within-level dial covers the need.
- **Reverse vocab bridge** (exam review taps feed `word_knowledge`): good idea, separate feature — out of scope here.

## 4. Implementation phases

**Phase 0 — land the queued perf-review fixes first** (run 20260706-125451): #1 timeout-vs-strict-failover in all 3 generators, #4/#5/#6 aiCheck verdict/logging hardening, #8/#9 env-example + checklist docs. The pool's fill path reuses this exact retry loop.

**Phase A — pool foundation (instant serves).** Migration 0040: `exercise_pool` (id, exam, part, exercise jsonb, title, topic_normalized, grammar_focus text[], vocab_lemmas text[], difficulty, prompt_version, user_id uuid null, serve_count, retired_at, created_at; RLS: shared rows authenticated-read, personal rows owner-read, writes service-role) + `pool_serves` (user_id, row_id, served_at). Serve path in `generateExerciseAction`: pool lookup → exclusion (serves + titles/topics) → return; miss → live gen (unchanged). **Table-missing tolerance:** serve path catches the select error and falls through to live gen. Refill via `after()` — never a cron (Hobby cap). Env kill switch `POOL_DISABLED=1`. Rows run the full existing pipeline at fill and re-parse via `exerciseSchema` on serve. Covers **every** (exam ∈ EXAM_CODES, part ∈ supportedParts) cell lazily; an optional dev warm script can pre-fill cells eagerly.

**Phase B — fit-scored selection + "Why this" line.** Pure `poolFit.ts` (import-free, node-probed) + metadata stamping at fill + the one-line explanation threaded to `PracticeSession`.

**Phase C — personal queue.** Post-submit `after()` pre-gen driven by study plan / `getStudyFocus`; per-user rows; "Do this next" serves from it.

**Phase D — personalized generation + dial.** `buildPrompt` personalization block (tier-2 rows only) + difficulty dial (practice only, visible chip). Quality gate: probe personalized outputs against the exemplar format checks before shipping.

**Phase E — calibration flywheel.** `history.pool_row_id` (part of migration 0040, written from Phase A), stats query, auto-retire piggybacked on refill (`after()`), retired rows logged.

**Independent — speaking photo decoupling** (can ship before/parallel to Phase A).

## 5. Session constraints (2026-07-06 build run)

- **Supabase MCP is unauthenticated this session** → migration 0040 is WRITTEN + RLS negative-probe SQL provided as a file, but live application is a HANDOFF step (Alex authorizes the connector or applies via dashboard). The table-missing tolerance (failure item 4) makes the branch safe to deploy before that.
- **Vercel MCP unauthenticated** → preview verification is local build + push; deploy check is a handoff.
- **Alex edits `test/classroom-demo` concurrently and the tree carries the local-only /dev/perf tool (uncommitted, deliberately unpushed)** → build runs in an isolated worktree branched from HEAD; stage only build-owned files; never `git add -A`.
- All subagents run on **sonnet** (standing rule). Never push master.

## 6. Risks / notes

- **Staleness after prompt upgrades:** `prompt_version` mismatch → row treated as retired; refill replaces naturally.
- **RLS probes first** (Phase 7 lesson): negative SQL probes for shared-read/owner-read/no-cross-user-write written with the migration; run them live at handoff before any UI relies on the data.
- **dev-perf sweep** would drain/refill the pool — the sweep bypasses the pool via its existing header gate.
- **Personal rows contain derived personal data** — owner-scoped RLS, never surfaced to other users, excluded from shared stats.
- **Cost:** tier 1 reduces AI spend below today (reuse); tier 2 adds ≤1 background gen per submit (skippable via env).
