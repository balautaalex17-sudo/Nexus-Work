---
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
execution: code
product_contract_source: ce-plan-bootstrap
date: 2026-07-06
---

# Personalized exercise pool: the pool as a personalization engine

**Status:** implementation-ready (enriched in place by ce-plan, pipeline mode). Product Contract unchanged — sections 0-3 below are the confirmed requirements; this run scopes to **U1-U7 (Phase 0 + A + B)**; Phases C/D/E + speaking-photo decoupling are Deferred to Follow-Up Work.
**Supersedes/extends:** Fix 1 + Fix 2 of `2026-07-06-001-perf-instant-generation-plan.md`
**Scope directive (Alex, 2026-07-06):** applies to **ALL exams and ALL parts/items of each** — every code in `EXAM_CODES` × every slug in that exam's registry `supportedParts`. Nothing in fill, serve, or selection may be scoped to a subset of exams; coverage grows lazily per (exam, part) cell but the machinery is exam-agnostic by construction.
**Goal:** exercises serve instantly (<1s common path) AND every serve is the *most useful possible exercise for this learner right now* — chosen by level, weaknesses, vocabulary state, and interests.

---

## 0. Decisions (forks resolved 2026-07-06 — recommendations adopted on Alex's go)

- **KTD1 → item bank.** Reusable shared rows + a `pool_serves` per-user serve log (not delete-on-claim). Cheaper (one generation serves many users) and enables calibration.
- **KTD2 → both tiers, tier 1 first.** Shared bank + fit-scored selection ships first (this run); personal pre-gen queue second (deferred).
- **KTD3 → yes, teaching→exam crossing allowed.** Exam selection may read `word_knowledge` + interests. One-way read; the mode-isolation rule (history reads filter `mode='exam'`) is untouched.
- **KTD4 → visible difficulty chip.** `support|standard|stretch` shown honestly; practice only, never mocks. (Chip UI ships with Phase D; Phase B stores the metadata.)
- **KTD5 (amended at plan time) → pool serves everything that routes through `generateExerciseAction`:** the practice selector, "Do this next", plan tasks, AND "Another like this" (it navigates to the same route — one integration point; exclusions guarantee novelty). Custom tests and mocks stay live-generation: they must not route through the pool serve (KTD8 check below).
- **KTD6 (plan-time) → fill-time metadata via one tiny classify call, not per-part schema changes.** The ideation's "grammar_focus in the same JSON response" would touch ~30 `schemaByPart` contracts (huge blast radius). Instead: `vocab_lemmas` + `topic` are derived deterministically (existing tokenizer), and ONE small fill-time `chatJson` call classifies `grammar_focus` (from the theory-topic vocabulary) + `difficulty` — off the click path so latency-free, graceful null on failure (metadata is optional; fit scoring treats missing terms as 0).
- **KTD7 (plan-time) → writing cells are keyed by genre.** `generateExerciseAction` takes a `genre` param for writing parts; pool rows carry a nullable `genre` column and the serve matches on it.
- **KTD8 (plan-time) → verify mock/custom-test generation does NOT call `generateExerciseAction`.** If any of them do, add an explicit `skipPool` bypass at that call site (grep `startMockAction` / custom-test generators during U5).

## 0b. What must not go wrong (failure list — seed for the prompt-contracts checklist)

1. **No repeats:** a user must never be served a pool row they already got, nor one colliding with their recent history titles/topics (`pool_serves` ∪ the existing title/`topic_normalized` exclusion).
2. **No cross-user leakage:** personal (tier-2, deferred) rows are readable ONLY by their owner (RLS); shared rows must NEVER be generated with personal context. Writes are service-role only.
3. **No invalid serves:** every served row re-parses through `exerciseSchema`; `prompt_version` mismatch or `retired_at` set ⇒ never served. Pool rows run the FULL existing pipeline (validate + key check) at fill time.
4. **No regression on miss or on non-pool surfaces:** pool miss falls through to today's live generation unchanged (no added serial calls); mocks/custom tests byte-identical. If the `exercise_pool` table does not exist yet (migration not applied), the serve path catches the error and falls through to live gen — the branch must be deployable before the migration lands.

## 0c. FAILURE contract (prompt-contracts escalation — any unchecked item = not done)

Each item names its verification method. Items marked **[handoff]** cannot be verified live this session (Supabase MCP unauthenticated) — the probe artifact must exist and the item is re-verified at handoff.

**F1 — repeats**
- F1.1 The pool serve excludes every row already in `pool_serves` for the caller. *Verify: code read of the serve query/filter.*
- F1.2 The serve also applies the caller's existing title/`topic_normalized` exclusion lists (same arrays practice.ts already computes). *Verify: code read.*
- F1.3 A `pool_serves` record is written in the same serve before the exercise is returned. *Verify: code read (no fire-and-forget gap that lets a double-click serve the same row twice).*

**F2 — cross-user leakage**
- F2.1 RLS: shared rows (`user_id IS NULL`) authenticated-read; personal rows owner-read only. *Verify: migration SQL read + negative-probe SQL file. [handoff: run probes live]*
- F2.2 No authenticated INSERT/UPDATE/DELETE policy on `exercise_pool`; writes go through the admin client only. *Verify: migration read + grep for non-admin writes.*
- F2.3 The shared (tier-1) fill path structurally cannot receive personalization input — the personalization block is only reachable from the per-user fill (deferred tier 2). *Verify: call-graph grep.*
- F2.4 `pool_serves` RLS: a user reads/writes only their own serve records (or service-role only). *Verify: migration read. [handoff]*
- F2.5 The "Why this exercise" line derives only from the caller's own signals. *Verify: code read of the fit-explanation builder.*

**F3 — invalid serves**
- F3.1 Every served row re-parses through `exerciseSchema` before return; a parse failure retires the row and falls through to live generation (never a user-facing error). *Verify: code read + a node probe with a corrupted row.*
- F3.2 The serve filters `retired_at IS NULL` AND `prompt_version` = current. *Verify: code read.*
- F3.3 The fill path runs the SAME pipeline as live generation (normalize → Zod parse → validatePartShape → key check) — no shortcut generator. *Verify: fill calls the existing generator entries, confirmed by code read.*

**F4 — no regression**
- F4.1 On pool miss, the remaining flow is today's live generation unchanged (no added serial awaits before the gen call). *Verify: diff read of `generateExerciseAction`.*
- F4.2 ANY pool DB error (including relation-does-not-exist before the migration lands) is caught, logged once, and falls through to live gen. *Verify: try/catch wraps the pool lookup; code read.*
- F4.3 Mocks and custom tests never consult the pool. *Verify: grep pool-serve call sites (KTD8).*
- F4.4 `POOL_DISABLED=1` bypasses the pool entirely (serve + refill). *Verify: code read.*
- F4.5 `npx tsc --noEmit` and `npm run build` green in the worktree. *Verify: run.*

**F5 — migration safety**
- F5.1 Migration 0040 is purely additive (new tables + a nullable `history.pool_row_id`); no existing row can be invalidated. *Verify: SQL read.*
- F5.2 The RLS negative-probe SQL file exists and covers: cross-user personal-row read denied, authenticated direct write denied, shared-row read allowed. *Verify: file read. [handoff: execute live]*

---

## 1. Reframe

The original pool plan treated the pool as a latency cache: pre-generate generic rows, claim one, refill. This plan reframes it: **the pool is an item bank plus a matching layer.** Generation happens off the click path (that alone gives <1s), which means at serve time we have a *choice* among candidate rows — and choice is where personalization lives.

Two tiers: **Tier 1 — shared item bank + fit-scored selection** (this run). **Tier 2 — personal pre-generation queue** (deferred; per-user rows with a personalization prompt block).

## 2. Signals we already have (no new collection needed)

| Signal | Source |
|---|---|
| CEFR level / target exam | `profiles` + `placement_sessions` |
| Rolling per-part accuracy | `history` (score/max_score) |
| Weakest part / skill | `mergeWeakAreas` (src/lib/study/weakAreas.ts), `getStudyFocus` |
| Mistake pattern tags | `mistake_log[].pattern` (src/lib/exercises/mistakeLog.ts) |
| Grammar-topic gaps | recast→theory classification (`THEORY_TOPIC_IDS`) |
| Vocabulary state (learning lemmas) | `word_knowledge` (src/lib/teaching/graph/) |
| Interests / topics read | `preferences.learn.topic` + `leveled_articles.topic` |
| Recent titles/topics (repeat exclusion) | `history.title` / `topic_normalized` (already queried in src/actions/practice.ts) |

The only new derived data: **per-row metadata** (fill time) and **per-row outcome stats** (deferred Phase E).

## 3. Ideas (kept: A item bank, B metadata rows, C fit-scored selection, D personal queue*, E weakness-injected gen*, F difficulty dial*, G vocab weaving, H calibration flywheel*, I cold start, J speaking photo decoupling*; * = deferred). Cut: AI-ranked selection (latency), per-user ELO (over-engineering), personalizing shared rows (leakage), cross-exam level swaps (authenticity), reverse vocab bridge (separate feature).

Fit score (idea C, deterministic, no AI at serve):
`fit = w1·weakAreaMatch (grammar_focus ∩ mistake patterns/theory gaps) + w2·vocabOverlap (vocab_lemmas ∩ learning lemmas) + w3·difficultyFit (rolling part accuracy → support/standard/stretch) + w4·topicInterest + w5·unseen/freshness` — each term contributes 0 when its signal is empty (cold start = difficultyFit + freshness only).

---

## High-Level Technical Design

```mermaid
flowchart TD
    A[User clicks practice exam/part] --> B[generateExerciseAction]
    B --> C{POOL_DISABLED?}
    C -- yes --> LG[Live generation - today's path unchanged]
    C -- no --> D[Pool lookup: exam+part+genre, not retired, prompt_version match,\nnot in pool_serves, title/topic not in recent history]
    D -- DB error/table missing --> LG
    D -- no candidates --> LG
    D -- candidates --> E[poolFit.ts: deterministic score per row vs caller signals]
    E --> F[exerciseSchema.parse best row]
    F -- parse fails --> R[retire row] --> LG
    F -- ok --> G[insert pool_serves record] --> H[return exercise + whyThis <1s]
    H --> I["after(): refill cell to depth via admin client"]
    LG --> J["after(): backfill cell"]
    I --> K[fillCell: REAL generator pipeline + metadata stamp + insert]
    J --> K
```

Data model (migration 0040, additive only):

```mermaid
erDiagram
    exercise_pool {
        uuid id PK
        text exam
        text part
        text genre "nullable, writing only"
        jsonb exercise
        text title
        text topic_normalized
        text-array grammar_focus "nullable"
        text-array vocab_lemmas "nullable"
        text difficulty "support|standard|stretch, nullable"
        int prompt_version
        uuid user_id "nullable = shared row"
        int serve_count
        timestamptz retired_at "nullable"
        timestamptz created_at
    }
    pool_serves {
        uuid user_id PK
        uuid row_id PK
        timestamptz served_at
    }
    history {
        uuid pool_row_id "new nullable FK, set null on delete"
    }
    exercise_pool ||--o{ pool_serves : "served to users"
    exercise_pool ||--o{ history : "produced attempts"
```

---

## Implementation Units

### U1. Land the queued perf-review fixes (Phase 0)

**Goal:** close review run 20260706-125451's queue before the pool reuses the same retry loop.
**Requirements:** review findings #1, #4, #5, #6, #7, #8, #9. **Dependencies:** none.
**Files:** src/lib/exercises/generate.ts, src/lib/listening/generate.ts, src/lib/speaking/generate.ts, src/lib/exercises/aiCheck.ts, .env.local.example, docs/preview-demo-checklist.md.
**Approach:**
- #1: the timeout short-circuit must not defeat the strict-model failover. generate.ts:874 → `if (isTimeoutAbort(error) && (STRICT_MODEL_PARTS.has(part) || attempt > 0)) break;`. Listening (11 sites) and speaking (13 sites) → `if (isTimeoutAbort(error) && attempt > 0) break;` (attempt 0 = fast model; retries = strict default). All sites share the exact line text — `replace_all` per file, then grep-count to confirm every site changed (documented replace_all-indentation trap).
- #4: aiCheck.ts:395-401 — normalize the verdict (`String(verdict).trim().toLowerCase()`) before comparison so "Wrong"/enum drift can't silently pass.
- #5: aiCheck.ts:421 catch — add `console.error("[verifyGeneratedKey] check failed, shipping unaudited", ...)`; keep the all-valid degrade.
- #6: aiCheck.ts:407-410 — `console.warn` when the self-contradiction rule flips a verdict.
- #7: validatePartShape — reject duplicate heading/matching text contents (protects the re-key text→id mapping).
- #8/#9: add `OPENROUTER_GENERATION_MODEL` + `OPENROUTER_KEY_CHECK_MODEL` to .env.local.example; fix the checklist's stale "(fast gen)" label on `OPENROUTER_MODEL`.
**Test scenarios:** timeout on attempt 0 for a non-strict part does NOT break the loop (code-path read; no runtime harness for aborts) · verdict "Wrong"/" WRONG " maps to wrong (node probe of the mapping if extracted, else code read) · duplicate heading texts fail validatePartShape (node probe via the tsx/NODE_PATH recipe or code read).
**Verification:** tsc green; grep-count of conditional breaks = 1 + 11 + 13.

### U2. Migration 0040 + RLS negative probes (write only, NOT applied)

**Goal:** the pool schema exists as reviewable artifacts; live application is a handoff step.
**Requirements:** F2, F5; KTD1, KTD7. **Dependencies:** none.
**Files:** supabase/migrations/0040_exercise_pool.sql, supabase/probes/0040_exercise_pool_rls_probe.sql.
**Approach:** two tables per the ERD + `history.pool_row_id uuid null references exercise_pool(id) on delete set null`. RLS: `exercise_pool` SELECT for authenticated where `user_id is null or user_id = auth.uid()`; NO write policies (service role only). `pool_serves` SELECT/INSERT own rows only (`auth.uid() = user_id`) — INSERT policy needed because the serve runs under the request-scoped client. Index: `(exam, part, genre) where retired_at is null`. Probe file follows the Phase-7 pattern (`set local role authenticated; set local request.jwt.claims = ...` in a rolled-back txn): cross-user personal-row read denied, direct authenticated INSERT on exercise_pool denied, shared-row read allowed, cross-user pool_serves read denied.
**Test scenarios:** covered by the probe file itself (executed at handoff). `Test expectation: none locally — DB artifacts; verified by SQL read + live probes at handoff.`
**Verification:** F5.1 (SQL read: purely additive), F5.2 (probe file covers the three cases).

### U3. Pool store module (server-only)

**Goal:** one module owns every pool DB interaction, with the table-missing/error tolerance built in.
**Requirements:** F1, F3, F4.2, F4.4. **Dependencies:** U2 (schema shape only — code must run without the table).
**Files:** src/lib/pool/store.ts (new), src/lib/pool/config.ts (new: `POOL_DISABLED`, `POOL_DEPTH` default 2, `PROMPT_VERSION` const).
**Approach:** `fetchCandidates(supabase, {userId, exam, part, genre, excludeTitles, excludeTopics})` — one SELECT on shared rows for the cell (not retired, version match, not in the caller's pool_serves via a NOT-IN subselect or left join, title/topic not in exclusions [apply small exclusion lists in SQL, cap + re-filter in JS to dodge `.or()` string-injection edge cases with exotic titles]); `recordServe(supabase, userId, rowId)` (awaited, before return — F1.3) **returns a boolean; doc-review fix #2: a failed serve record must NOT be swallowed as success — U5 treats `false` as a pool miss and falls through to live generation** (otherwise a silently-failed insert lets the same row re-serve, violating F1.1); `insertRow(admin, row)` / `retireRow(admin, id)` / `cellCount(admin, cell)` for the fill path. Read-path fns wrap queries in try/catch → return empty + one `console.error` (F4.2); recordServe catches too but reports failure via its return value. Read `word_knowledge`/profile signals NOT here — store stays dumb.
**Test scenarios:** table missing → fetchCandidates returns [] without throwing (code read; the catch is unconditional) · exclusion filtering drops a candidate whose topic collides (node probe on the pure JS re-filter helper).
**Verification:** tsc; grep confirms no other file imports supabase for pool tables.

### U4. Fill path: fillCell + metadata stamping

**Goal:** background generation into the bank via the REAL pipeline, stamped with matching metadata.
**Requirements:** F2.3, F3.3; KTD6; scope directive (exam-agnostic). **Dependencies:** U3.
**Files:** src/lib/pool/fill.ts (new), src/lib/pool/metadata.ts (new).
**Approach:** `fillCell(exam, part, genre?)`: if cell count ≥ POOL_DEPTH → no-op; else generate ONE exercise via the existing entry points (`generateExercise` for generic parts, `generateListening`, `generateSpeaking` — the same lib generators `generateExerciseAction` routes to), passing the CELL's existing titles/topics as exclusions (intra-cell variety). **Doc-review fix #1:** the TOEFL integrated-writing lecture-voice bake is ACTION-level post-processing (practice.ts:155-181), NOT inside `generateExercise` — extract it into a shared helper (new src/lib/exercises/integratedVoice.ts, `ensureIntegratedLectureVoice(exercise, exam)`) called by BOTH `generateExerciseAction` (behavior-preserving refactor) and `fillCell`, so pooled TOEFL writing_part1 rows carry a baked en-US lecture voice. Metadata: `vocab_lemmas` from the existing client-safe tokenizer (`extractWords`, src/lib/teaching/words.ts) over the exercise's text fields; `topic_normalized` as practice.ts derives it; `difficulty` + `grammar_focus` from ONE small `chatJson` classify call constrained to `THEORY_TOPIC_IDS` (graceful null → row still inserted, fit terms contribute 0). Insert via `createAdminClient()`. No personalization input reaches this path (F2.3). Depth races tolerated (worst case depth+1 rows — harmless).
**Test scenarios:** metadata extraction returns lemmas for a reading_part5 fixture (node probe on the pure extraction over an Exercise JSON) · classify failure still inserts the row (code read: null-tolerant) · fillCell respects POOL_DEPTH (code read).
**Verification:** tsc; F3.3 code read (fill calls the real generators).

### U5. Serve integration in generateExerciseAction + after() refill

**Goal:** pool-first serve for every practice route call, zero regression on miss.
**Requirements:** F1, F3.1, F3.2, F4; KTD5, KTD8. **Dependencies:** U3 (works without U4 — empty pool just misses).
**Files:** src/actions/practice.ts, .env.local.example (pool vars).
**Approach:** immediately after the exclusion lists are computed (practice.ts:95-98) and before the listening/speaking branches: if not POOL_DISABLED → `fetchCandidates` → rank (U6's poolFit; until U6 lands, freshness order) → `exerciseSchema.safeParse` the top row (fail → `retireRow` + next candidate → all fail = miss) → `recordServe` (awaited; **`false` → treat as miss, doc-review fix #2**) → `after(() => fillCell(...))` → return `{ exercise, whyThis? }`. Miss → existing code untouched, plus `after(() => fillCell(...))` backfill. **Doc-review fix #3: EVERY `after()` refill/backfill call is inside the same `!POOL_DISABLED` gate as the lookup — the flag disables serve AND refill (F4.4).** `after` from `next/server` (Next 15.5, stable; runs post-response on Vercel Fluid — never a cron). KTD8: grep mock/custom-test generation paths; confirm they do not call `generateExerciseAction` (they import lib generators directly per Phase-5 architecture) — if any do, thread a `skipPool` flag at that call site only.
**Test scenarios:** pool hit returns a valid Exercise and writes a serve record (code read; no live DB) · corrupted-row candidate falls through to the next candidate then live gen (node probe on the candidate-selection helper with a bad fixture) · POOL_DISABLED short-circuits before any pool query (code read).
**Verification:** F4.1 diff read (miss path unchanged); F4.3 grep; tsc + build.

### U6. poolFit: deterministic fit scoring + signal collection

**Goal:** the tier-1 personalization core — pick the best candidate for THIS learner.
**Requirements:** idea C; KTD3; F2.5; cold start (idea I). **Dependencies:** U3 (types), used by U5.
**Files:** src/lib/pool/poolFit.ts (new, import-free pure module), src/lib/pool/signals.ts (new, server-only), active/probe-poolfit.mjs (new, gitignored probe).
**Approach:** `signals.ts` collects the caller's signal bundle in ONE place (weakest-part labels + pattern tags from the mistake log rows, learning-status lemmas from `word_knowledge` [KTD3, read-only], interest topics from `preferences.learn.topic`, rolling accuracy for THIS part from recent history rows already fetched or one small query) — all best-effort, empty defaults. **Doc-review fix #4: the lookups run CONCURRENTLY (`Promise.all`), each individually caught → empty default, so a slow/failed signal never erodes the <1s serve; reuse the already-fetched recent-history rows for rolling accuracy instead of a new query.** `poolFit.ts` is a pure function `(candidateMeta[], signalBundle) → ranked rows + whyThis fragments`; weights as named constants; each term 0 on empty signal; freshness/unseen breaks ties. Import-free (type-only imports) per the node-probe recipe.
**Execution note:** probe-first — write active/probe-poolfit.mjs assertions (term-by-term: vocab overlap ranks higher; empty signals = freshness order; difficulty fit prefers support for low accuracy) before wiring into U5.
**Test scenarios:** empty bundle → order by freshness (probe) · candidate sharing 3 learning lemmas outranks one sharing 0 (probe) · low accuracy prefers `support` difficulty (probe) · whyThis mentions only bundle-derived facts (probe asserts fragment provenance).
**Verification:** probe green; tsc.

### U7. "Why this exercise" line in PracticeSession

**Goal:** surface the honest selection rationale (jury-friendly explainability).
**Requirements:** idea C; F2.5. **Dependencies:** U5, U6.
**Files:** src/components/PracticeSession.tsx, src/app/(app)/practice/[exam]/[part]/page.tsx (thread the prop), messages/{en,ro,es,fr}/practice.json.
**Approach:** `generateExerciseAction` already returns the exercise; extend its return with optional `whyThis: string[]` (fragment keys + params, NOT prose, so it localizes). PracticeSession renders one muted line above the exercise when present (e.g. "Picked for you: targets prepositions · includes 3 words you're learning"). ICU messages ×4 catalogs (placeholder-seeded same-commit for parity); pool-served only — live gens show nothing.
**Test scenarios:** no whyThis → no line rendered (code read) · fragments render localized labels (build + i18n parity script).
**Verification:** `npm run i18n:check` green; build green.

---

## Verification Contract

- `npx tsc --noEmit` and `npm run build` green (F4.5). `npm run i18n:check` green after U7.
- Node probes green: probe-poolfit.mjs (U6), metadata extraction (U4), candidate-selection corrupted-row fallthrough (U5).
- FAILURE contract 0c self-check: every F-item verified by its named method; [handoff] items have their artifacts in the diff.
- Grep gates: conditional timeout breaks = 25 sites (U1); no pool writes outside src/lib/pool/ + admin client (F2.2); mock/custom-test paths pool-free (F4.3).

## Definition of Done

U1-U7 complete and verified per above; FAILURE contract 0c passes (handoff items = artifact-present); branch `feat/personalized-pool` builds green and is pushed (never master); PR opened with the handoff steps (apply migration 0040 → run the RLS probe file → verify a pool serve on preview) listed in the body.

## Scope Boundaries

### Deferred to Follow-Up Work
- **Phase C** — personal pre-gen queue (tier 2: per-user rows, post-submit `after()` pre-gen driven by study plan / getStudyFocus).
- **Phase D** — personalized generation prompt block + visible difficulty chip (KTD4 UI).
- **Phase E** — calibration flywheel (write `history.pool_row_id` at submit, stats query, auto-retire; the column ships in 0040 so no second migration).
- **Speaking photo decoupling** for LIVE generations (pooled speaking rows already carry fill-time photos).
- Dev warm script for eager cell pre-fill.
- The dev-perf sweep's pool bypass header (the sweep lives outside this branch).

### Outside scope
- Personalizing shared rows; AI-ranked selection at serve time; cross-exam level swaps; reverse vocab bridge (exam review → word_knowledge).

## Session constraints (2026-07-06 build run)

- **Supabase MCP unauthenticated** → migration + probes are artifacts only; live apply is handoff. **Vercel MCP unauthenticated** → local build + push; preview check is handoff.
- Isolated worktree on `feat/personalized-pool`; stage specific paths only; never `git add -A`; never push master.
- Max 2 sonnet subagents for the whole run (doc review + code review); all other work inline. No test runner — tsc/build/node probes are the gates.

## Risks / notes

- `prompt_version` mismatch = retired (staleness after prompt upgrades); refill replaces naturally.
- `after()` on `next dev` runs post-response too; refill failures must be swallowed with a console.error (background path can never affect the response).
- Depth races → worst case depth+1 rows per cell (harmless; documented in fill.ts).
- Cost: tier 1 reduces AI spend below today (reuse); fill adds one tiny classify call per row (fractions of a cent, off-path).
