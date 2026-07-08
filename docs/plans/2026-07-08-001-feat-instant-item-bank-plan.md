# Instant Item Bank: every practice start in ~1s, from a judge-gated, self-refilling, tag-rich bank

Date: 2026-07-08. Status: **ALL PHASES BUILT** — A+B shipped `abee80e` (probes, seed, serve E2E, quota, locked refill), C+D shipped `92ce48d` (U6 audio pre-bake, U7 critique-revise in admission, U8 tag-steered refill, U9 calibration flywheel; migration 0043 applied live). Bank at 223 rows / 112 cells at C+D ship time.
Builds directly on `feat/personalized-pool` (plan 2026-07-06-003: `exercise_pool` + `pool_serves` + `poolFit` + serve seam in `generateExerciseAction`) and on the gen-quality ratchet loop (`loops/gen-ratchet/STATE.md`, judge + verify infrastructure in `active/`).

## 0. Decisions (forks resolved with Alex 2026-07-08)

- KTD1 — **Shared bank, personalization in the ranker.** Refill never creates per-user rows in v1. "Targets mistakes" is achieved by (a) the existing deterministic `poolFit` ranking over tag-rich shared rows and (b) refill biased toward TAG-COVERAGE GAPS (tags underrepresented in the bank relative to aggregate user weakness). Per-user generated items = deferred (fragmentation + cost scale per user).
- KTD2 — **"All gen is 1s" is an SLO, not an invariant**: target ≥99% of practice starts served <1s from the bank. Miss path = today's live gen (loader shown) + a refill signal. Explicitly excluded from the SLO: paste-your-own-text, custom word lists (user-supplied input is un-pre-generatable), and submit-time AI (scoring/explanations are a separate latency class users tolerate).
- KTD3 — **Mechanical admission bar, no "perfect", EMPIRICALLY ANCHORED.** A bank item = pipeline-valid (schema + `validatePartShape` + key audit) AND rubric judge avg ≥ the real-paper anchor with both axes ≥70 AND zero single-answer violations. The 2026-07-08 calibration (20 real expert-written Cambridge items judged with the identical rubric, `loops/gen-ratchet/STATE.md`) put REAL papers at median 86.5 / q25 83.5, with 30% of real items scoring below 85 — so the bar is **≥83.5 (real-paper q25)**, not the arbitrary 85. Best-of-k selection pushes admitted quality above the real-paper median. Re-anchor whenever the judge model or rubric changes.
- KTD4 — **Judge = `anthropic/claude-sonnet-4.6` via the OpenRouter API only** (never `claude -p`: ~126K subscription tokens/spawn measured). Two-tier screen (cheap model first, Sonnet on borderline) deferred until judge spend actually hurts.
- KTD5 — **A real per-user rate limiter is a BLOCKER for Phase B.** `consumeAiQuota` is a documented no-op stub; user-behavior-triggered generation cannot ship on a stub.
- KTD6 — **k (candidates per admitted item) is tiered per cell** by traffic + observed reject rate (part3/part4 burn more candidates; DELE long-tail needs depth 3, FCE needs 10+).
- KTD7 — **Seed policy is two-class**: existing ratchet gens (ratchet-run3, ~300 pipeline-valid papers) seed NOW with their cell-level judge scores stamped in metadata; all FUTURE refill items pass the full per-item admission gate. The seed class gets retroactively re-judged/culled in Phase D if serve data flags rows.
- KTD8 — **part3/part4 residual model misbehavior becomes a COST issue, not a UX issue**, in the bank world: rejects raise k for those cells offline; the user never waits on a retry. No live-path attempts bump needed.

## 0b. What must not go wrong

- A refill item skipping the admission gate (bank erodes exactly where usage is heaviest).
- Thundering-herd refills: N users trip the watermark for one cell in the same minute → N duplicate jobs. Per-cell in-flight lock + idempotency required.
- Cost runaway from a hot user looping practice starts (KTD5 blocker).
- Re-serving a paper a user already saw: serve must exclude `pool_serves` rows for the caller AND respect `excludeTitles`/`excludeTopics`.
- Listening/speaking rows serving instantly but with COLD media (defeats the 1s promise on first play) — media pre-bake at admission (U6).
- Seeding fabricated JSONB: only ratchet gens (already `exerciseSchema`-parsed) enter; `seed-pool.mts` re-parses before insert.

## 1. Reframe

Live generation pins paper quality to the model's one-shot distribution (~83 judged avg) and paper delivery to model latency (8–25s). A bank decouples both: quality becomes selection (best-of-k, judged offline, nobody waiting) and delivery becomes retrieval (one DB read + parse, <1s). Tailoring becomes retrieval too — `poolFit` already ranks by weak grammar > learning-vocab > topic > difficulty at $0/serve. Serve data then flows back (per-item results per bank row) as free calibration. The ratchet loop keeps shrinking the generator's defect rate so admission gets cheaper; the bank converts whatever quality exists into what users actually receive.

## 2. Cost model

- Admission: k=3 candidates × (~$0.05 gen + ~$0.02 judge) ≈ **$0.21/admitted item**; critique-revise adds ~$0.05 when triggered.
- Seed: **$0** (ratchet-run3 already paid for).
- Full depth (112 cells × tiered 3–10 ≈ 700 items) ≈ **$150–250, spread over refills**, amortized to ~$0.003/serve at modest reuse.
- OpenRouter balance at planning time: $7.56 — enough for Phase A + a slice of B; top up before deep refill.

## High-Level Technical Design

```
OFFLINE / REFILL (nobody waiting)                    SERVE (<1s)
generateExercise ×k ──► pipeline validation          practice start
        │                     │                            │
        │              judgeCell (sonnet)            fetchCandidates ─ excl. served/titles
        │                     │                            │
        └── best-of-k ── [revise on notes] ──►       poolFit ranking (weak tags)
                              │                            │
             classifyPoolMetadata (tags)             serve + recordServe
                              │                            │
             media pre-bake (TTS audio / photo)      after(): watermark check ──► refill job
                              │                                        (per-cell lock)
                        insertPoolRow                miss ──► live gen (loader) + refill signal
```

New module: `src/lib/pool/admission.ts` (server-only) — `admitItem(cell, k)` implementing the left column; used by the refill worker and by an offline top-up script (`active/bank-topup.mts`). The judge prompt is the ratchet's (`active/ratchet-judge.mts` promoted into `src/lib/pool/judge.ts` so server code can import it; the ratchet scripts then import from src).

## Implementation Units

### Phase A — jury-ready, ~$0 (bank serves what already exists)
- **U1. RLS probes P1–P7** from the pool plan against the live `exercise_pool`/`pool_serves` (tables exist, 0 rows; probes were never run). Blocker for everything.
- **U2. Seed from ratchet-run3** via `seed-pool.mts` (per KTD7, stamp cell judge scores into metadata). ~300 rows across ~104 cells.
- **U3. E2E serve verification** on the preview: practice start hits the bank (<1s, verify via `pool_serves` row + timing), repeat start excludes the served paper, drained-cell miss falls back to live gen.

### Phase B — self-refilling (needs KTD5 blocker cleared)
- **U4. Real `consumeAiQuota`**: per-user daily cap on generation-triggering actions. Prerequisite, own small unit.
- **U5. `admission.ts`** + watermark refill: global stock < min OR caller's unseen < threshold → `after()` refill job (1–2 items, per-cell lock via a `pool_refill_locks` row or advisory lock, idempotent, full admission gate).

### Phase C — instant everywhere
- **U6. Media pre-bake at admission**: listening rows synthesize audio blocks into the `listening-audio` bucket at insert (reuse `audioJobs` + `audioCache`); `dele_speaking_photo`/`speaking_part2` rows pre-generate images into `speaking-media`. Kills the two >1s first-play exceptions.
- **U7. Critique-revise in admission**: when the best candidate scores 80–84, one revision call from the judge's defect note, re-judge, admit if it clears (proven cheaper than a fresh candidate).

### Phase D — tailoring + flywheel
- **U8. Tag-steered generation**: optional `focusTags` param in `buildPrompt` ("a standard exam item whose tested points cover X, Y — never exotic content"); refill picks focusTags from bank coverage gaps vs aggregate `mistake_log` patterns.
- **U9. Calibration flywheel**: join `history.per_item` through `pool_serves` → per-row difficulty/discrimination stats; auto-flag rows everyone fails/aces for re-judge or `retireRow`. Zero AI cost.

## Verification Contract

- Every deterministic piece node-probed at $0 (admission selection logic, watermark math, lock behavior) — the `probe-part4-fix.mts` pattern.
- U3 timings measured on the preview via `pool_serves` + `/dev/perf`, not asserted.
- Refill E2E: drain a test cell, trip the watermark, confirm exactly ONE job fires under concurrent starts and the new row carries a judge score ≥ the bar.
- SLO measured, not assumed: % of practice starts with a pool hit, from `pool_serves` vs generation logs.

## Definition of Done

Phase A: jury demo serves banked papers <1s on the preview for all seeded cells, with live-gen fallback intact. Phase B: a drained cell refills itself within minutes, gated and rate-limited. Phase C: listening/speaking starts are <1s including first audio/image. Phase D: refill demonstrably shifts toward weak-tag coverage; ≥1 row auto-flagged by serve stats.

## Scope Boundaries

Deferred: per-user generated items; two-tier judge screen; cross-exam difficulty dial; personal queues (pool plan idea D); real IRT. Outside scope: submit-time AI latency; BYO-content latency; teaching-mode content (separate track).

## Risks / notes

- Sonnet judge scores cluster at 82–84 for "solid with a nitpick" — the 85 admission bar relies on best-of-k; monitor admitted-rate per cell and tier k up rather than lowering the bar.
- `after()` on Vercel has a bounded budget; one admission (k=3 sequential worst case ~40s) may need k candidates fired concurrently or the job split. Measure in U5.
- Ratchet loop continues in parallel: every generator fix lowers k and refill cost. Bank metrics (reject rate per cell) become the ratchet's new triage input.
