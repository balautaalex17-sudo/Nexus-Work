# Gen-quality ratchet — loop state

## Iteration count
1 (completed 2026-07-08)

## Spend
- OpenRouter before iteration 1: $19.78 remaining → after: $7.56 remaining = **$12.22 spent** (Alex explicitly waived the $1.20/iteration cap mid-run).
- Why so high: (a) the app's own Sonnet key-check fires on every part1/4/5-family gen incl. retries; (b) a mid-run relaunch overlapped the still-alive first instance and duplicated ~60 cells; (c) three judged passes (run1 full 112, run2 rejudge 91 + regen 21, run3 regen 10 + rejudge 3).
- Judge = `anthropic/claude-sonnet-4.6` via OpenRouter API only. NEVER `claude -p` (measured ~126K subscription tokens/spawn from this repo).

## Run dirs (active/, gitignored)
- `ratchet-out` — pre-loop baseline (2026-07-07, old code, no rubric scores): 12 gen-fail / 17 ambiguity.
- `ratchet-run1` — full 112-cell run on 5b0630e-era code + new rubric judge: 5 gen-fail (all Cambridge part4), judge-pass 28/112 (blueprint-strict judge).
- `ratchet-run2` — after fix batch 1 + judge recalibration: 10 gen-fail, judge-pass 69/112.
- `ratchet-run3` — after fix batch 2 (CURRENT BEST): **8 gen-fail, judge-pass 71/112 (63.4%)**. Gate (avg ≥85, floors ≥70) NOT met; at a hypothetical avg ≥80 gate it is 96/112 (85.7%). Median judged cell avg = 86.

## Fixes applied (all offline-proven 20/20 in active/probe-part4-fix.mts, tsc green, pushed to test/classroom-demo)
- `01ccadb` — part4 gap-boundary repair in normalize (move whole words across the gap boundary until count is in band; completed sentence byte-identical) + part3 guards (single word, ≠ base word) + duplicate-option guards (part1 / DELE cloze). KILLED the part4 word-count failure class entirely.
- `1519107` — part4 checker-correction repair path in `applyKeyCorrection` (adopt the checker-named phrase, redraw boundary; probe showed the checker rejecting GOOD items with no repair path) + checker prompt states what "wrong" means for a transformation + part3 prompt gains the mechanical no-zero-derivation rule. KILLED the part4 checker-false-positive class.

## Loop infrastructure built this iteration (active/, untracked scratch)
- `ratchet-judge.mts` — shared rubric judge (authenticity + level 0-100 + single-answer violations, ONE Sonnet call per cell on the first ok gen; per-gen judging would triple cost). Calibrated to accept the app's unified task format as given (Alex's decision — KET/PET deliberately reuse the FCE-shaped task set; word bands/question counts are platform config).
- `rejudge.mts` — re-scores saved cells in place, no regeneration; `errors` filter re-judges only null/errored cells. THE cost lever: a judge change costs judge tokens only.
- `ratchet-verify.mjs` — the gate (0 gen-fails AND ≥95% cells at avg ≥85, floors ≥70) + >10% regression detection vs a previous run.
- Delta-run recipe (the cheap iteration): `mkdir active/ratchet-runN && cp active/ratchet-run<N-1>/*.json active/ratchet-runN/ && rm` the retry cells, then launch — the script's file-existence resume skips everything copied. Only failing/fixed cells regenerate.
- Gotchas hit: tsx needs the explicit `.mts` extension on relative imports; a bare `cd` in one Bash call sticks for later background launches (use subshell `(cd … && …)`); background 10-min cap kills long runs — resumable, relaunch; two overlapping instances = duplicate spend.

## Open failure classes (run3)
1. **part3 zero-derivation** (~5 Cambridge cells, worst PET 0/3): haiku keys the base word unchanged (EARLY→early) ~1 gap/attempt despite the prompt rule; the new guard correctly rejects, retry often saves but not always. No mechanical repair exists (can't invent a derived form). Levers needing Alex: bump attempts 2→3 for UoE parts (latency tradeoff) OR move part3 off haiku (model-routing change = ask first).
2. **part4 key-word inflection** (~4 cells at 1-2/3): model inflects the key word (ACCOUNT→accounting etc.); guard rejects correctly, same levers as above.
3. **Judge-low tail** (41 cells): mostly avg 82-84 "solid, minor nitpick" scores — Sonnet rarely scores >85 when it writes ANY note, so the 85-avg gate demands near-perfection. Genuine repeat offenders worth prompt work: DELE/DELF matching two-prompts-one-text; IELTS completion answers over word limit / repeated words in passage; distractor-too-obvious notes on gapped texts.

## Judge calibration vs real papers (2026-07-08, active/judge-calibration.mts + .json)
20 real expert-written Cambridge items (engexam.info printable tests: FCE ×2 full papers, CAE ×1; scraped to scratchpad) judged blind with the IDENTICAL rubric:
- REAL: mean 85.4, median 86.5, q25 83.5, min 80, max 91. GENERATED (run3, all): mean 84.5, median 86. Same-cells (FCE/CAE UoE-heavy): real 85.4 vs gen 82.4.
- **6/20 (30%) of REAL items score BELOW the 85 admission bar** — the judge nitpicks real papers exactly like ours ("near-synonymous", "slightly awkward"), so 85 is miscalibrated high; the judge's ceiling is ~91.
- **Generated papers are at parity on median (86 vs 86.5).** True content gaps confirmed per-part: part4 (gen 73.5-75 vs real 81-91) and part1 (gen 75-83.5 vs real 80-86.5); parts 5/7 at parity; CAE part6/7 generated BEAT the real items (89.5 vs 83.5, 87.5 vs 81).
- Judge reliability: 1 item (FCE-2 part3) returned null twice — ~5%/call error rate, retry needed in admission.
- Caveats: n=20, single judge, engexam items are expert practice material not literal Cambridge papers, real items judged as markdown text vs generated as JSON.
- **Recommendation adopted into the bank plan: anchor the admission/gate bar at the REAL-paper q25 = 83.5 (floors ≥70) instead of the arbitrary 85.** At ~83.5 run3 would pass ≈70-75% of cells; remaining gap is genuinely part1/part4 craft, the ratchet's existing targets.

## Decisions pending from Alex
- Gate threshold: keep avg ≥85 (unreachable-ish under this judge's scoring style) or ratchet in steps (e.g. ≥80 now = 85.7%, tighten later)?
- part3/part4 residual: retries 2→3, or model change (needs explicit ok), or accept the residual?
- Seeding: `exercise_pool`/`pool_serves` tables exist live (0 rows). 104/112 run3 cells have ≥1 bank-grade gen. Awaiting go-ahead for `seed-pool.mts ratchet-run3`.

## Next iteration
Start from `ratchet-run3` as previous run. Use the delta-run recipe (copy passing cells, regen only fixed cells, rejudge only what changed). Gate 0: `node active/probe-credits.mjs` ($7.56 remaining at iteration 1 close — one more delta iteration ≈ $1-2; a FULL clean re-run ≈ $10 with judge, do not start one without checking with Alex).
