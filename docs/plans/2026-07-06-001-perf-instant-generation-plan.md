# Perf: instant exercise generation (pool) + remaining latency fixes

**Date:** 2026-07-06 · **Status:** planned (follow-up to the model-routing commit)
**Goal:** practice generation feels ≤5s everywhere, and ideally instant (<1s) for the common path.

## Where we are after the model-routing commit

Measured E2E through the real pipeline (flash generation where routed, Sonnet key check, re-key repair):

| Part class | Before | Now (expected) | Floor cause |
|---|---|---|---|
| DELE cloze / part1 (strict model) | 16-25s + frequent errors | ~9-11s, deterministic | serial haiku gen + Sonnet check |
| Gapped / matching / part5-family | 7-19s | ~5-8s | output tokens on flash |
| Listening (all) | 10-16s | ~6-8s | transcript size |
| Writing | 4.5-5.4s | ~2.5-3.5s | — |
| Speaking photo | 11-12s | ~10s | ~8s serial image gen |

The remaining floors are structural: a serial model call can't go below output_tokens/streaming_rate, and the key-checked family pays one extra judge round-trip. The way past them is to move generation OFF the user's click path.

## Fix 1 — pre-generated exercise pool (the <1s lever)

A shared pool of ready exercises, in the same spirit as the `listening-audio` / `leveled_articles` shared caches.

- **Table `exercise_pool`**: `id, exam, part, exercise jsonb, title, topic_normalized, created_at`. Shared across users. RLS: authenticated read; writes only via service role (admin client). One migration.
- **Serve path**: `generateExerciseAction` first tries the pool: select rows for `(exam, part)`, exclude any whose `title`/`topic_normalized` collide with the caller's recent history (the exclusion lists already computed today), claim one (delete-on-claim keeps repeats impossible), return instantly. Miss → live generation exactly as today.
- **Refill**: Next 15 `after()` (runs post-response on Vercel Fluid) — after serving from the pool, generate one replacement into the pool; on a miss, also backfill an extra. **Never a cron** (Hobby plan caps crons at once/day — documented trap).
- **Fill lazily per cell**: depth 2-3 per `(exam, part)`, created on first demand for that cell, NOT pre-filling 20 exams × 13 parts up front. Steady-state AI cost ≈ today's (one refill per serve); only the timing moves.
- **Listening**: pool rows store the transcript with voices already baked; audio still warms via `ensureListeningAudioAction` on mount (content-hash cache). Optionally call the audio warm at refill time so even first play is instant — bounded by pool depth, fine for Azure F0.
- **Speaking photo**: generate the image at refill time — the ~8s image cost disappears from the user path entirely. This alone fixes the last >5s number.
- **Safety**: pool rows are already validated/key-checked at fill time (they run the normal pipeline); a claimed row re-parses through `exerciseSchema` like today.

## Fix 2 — speaking photo decoupling (independent of the pool)

If the pool is deferred: move Part 2/dele photo generation to warm-on-mount like listening audio. `generateSpeaking` returns immediately with the image prompt; the component calls an `ensureSpeakingImagesAction` that fills the media cache and swaps the image in. Exercise appears in ~2s, photo fades in a few seconds later.

## Fix 3 — revisit the strict-model set with more evidence

`STRICT_MODEL_PARTS` (part1-4 + dele cloze) is pinned to haiku on 1-sample-per-cell judge evidence. Before relaxing it, run a proper judged sample (5+ per cell, the `active/probe-quality.mjs` harness) — if a cheaper fast model reaches parity on cloze-family key validity, cloze drops to ~7s. Also worth one probe: `google/gemini-3.1-flash-lite` for gapped/matching (probe showed ~3s but 1 of 2 runs returned empty).

## Rollback levers (no deploy needed beyond env)

- `OPENROUTER_GENERATION_MODEL=anthropic/claude-haiku-4.5` → all generation back on haiku.
- `OPENROUTER_KEY_CHECK_MODEL=anthropic/claude-haiku-4.5` → judge back on haiku.
- `DISABLE_AI_KEY_CHECK=1` → no key audit at all (fastest, least safe).

## Notes

- The `/dev/perf` "Run test" numbers on `next dev` include dev-server noise; confirm wins on the preview deployment too.
- The perf sweep generates real exercises: pool + sweep together would drain/refill the pool — the sweep bypasses the pool by design or accepts it.
