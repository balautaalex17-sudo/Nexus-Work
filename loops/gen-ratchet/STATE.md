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

## Deep-seed pass (2026-07-08, post-iteration-1, Alex-directed)
- **Judge switched to `anthropic/claude-sonnet-5` for seeding (Alex: "use sonnet 5 on openrouter").** Cheaper than 4.6 ($2/$10 vs $3/$15 per M) BUT (a) it THINKS by default on OpenRouter — without `reasoning: { enabled: false }` it burns the whole max_tokens on reasoning and returns content null (finish=max_tokens); ratchet-judge.mts now sets it always; (b) it judges ~5.5 points HARSHER on identical papers (11-paper overlap probe, active/probe-judge-s5.mts) and flags more violations → **Sonnet-5 bar = 78 ≡ sonnet-4.6 bar 83.5**. Runtime admission (src/lib/pool/judge.ts) still runs 4.6 @ 83.5 — flipping it needs Alex's ok.
- **Violations gate made part-class-aware** (active/admission-gate.mts, shared by seed + sweep): "alsoValid" blocks only CHOICE parts; on open-answer parts (part2/3/4) alternates are mark-scheme normal and the app's aiCheck accepts them at scoring — the old blanket rule was discarding part2 papers scoring 78-82 over one flag.
- **Judge-sweep = the cheapest bank rows** (active/judge-sweep.mts): run3 saved 3 gens/cell but judged only the first; sweeping the unseeded saved gens through the judge admitted +20 rows for ~$0.45 (judge-only, $0 gen).
- Then depth-1 fill of remaining empty cells (active/deep-seed.mts, generalized: all exams, env-tiered depth, resumable from live DB depth): +5 rows, 56 tries.
- **Bank after the pass: 208 rows / 97 of 112 text cells.** 15 cells GAVE UP at bar 78 — the exact known-weak families: part1 MC cloze (KET/PET/FCE/CAE/CPE), part4 (FCE/CAE/CPE), part3 (KET/PET), dele_reading_cloze (A1/B1/B2/C2), IELTS_GT completion. Do NOT brute-force with retries (each failed try ≈ $0.01, the bar is the symptom of prompt craft, not luck).
- **Critique-revise gap-fill (active/gap-fill.mts, $1.22 real): 4 of the 15 filled → 212 rows / 101 cells.** DELE_B2 cloze (fresh), DELE_A1 cloze (saved+repair), IELTS_GT completion (saved), CAE part4 (fresh). Proven conversion rule: repair only pays when viol≤1 AND avg≥75; multi-violation part1 papers are whack-a-mole (fixing one flagged gap surfaces another; one repair scored LOWER). **Iteration 2 target list (11 cells, ALL generation-prompt craft): CAE/CPE/FCE part1, FCE/CPE part4, KET/PET part1 + part3, DELE_B1/DELE_C2 dele_reading_cloze.**
- **Iteration 2a — prompt-rule fix APPLIED + tested (2026-07-08): partInstructions hardened in src/lib/gemini/prompts.ts** (part1 + dele_cloze: every gap LOCKED by an objective anchor, near-synonym meaning-choice ban with named failure pairs, passage fact-consistency; part3: derived form must be within exam level; part4: no count-padding, no invented content, genuine structural change only). Result of the re-run (gap-fill2.log): **+1 fill (DELE_B1 via saved+repair) → 213 rows / 102 cells; 10 cells still empty.** Violations per part1 roll dropped (6 → 2 on several) but not to 0 — **haiku cannot fully execute the anchor discipline; this is the bake-off's model-capability ceiling (haiku 75.4 vs sonnet 88.6 vs opus 98.4 authenticity), not a prompt gap anymore.** Remaining levers (both need Alex): (a) one-off OFFLINE seed of the 10 cells with Sonnet as generator via env `OPENROUTER_MODEL=anthropic/claude-sonnet-4.6` in the seed process (~$1-1.5, needs a top-up; production routing untouched), or (b) accept live-gen fallback for these 10. **Balance after iteration 2a: $0.67 — top up before ANY further paid run (runtime refills share this key).**
- **Iteration 2b — the 10 cells FILLED via subscription-authored papers (Alex's call): BANK AT FULL 112/112 COVERAGE, 223 rows.** One Sonnet subagent authored against the dumped real buildPrompt contracts (active/dump-prompts10.mts); admitted through the real pipeline gates + Sonnet 5 judge (active/sub-admit.mts): 6/10 first pass, +2 after one feedback round (89 avg each), +1 orchestrator distractor surgery (89), +1 KET/part1 via majority-of-3 (82/85, 82/85 vs one noisy 62/55). ~552K subscription tokens + ~$0.10 judge spend. **Residual for iteration 2: these 10 cells sit at depth 1 and their RUNTIME refills still generate with Haiku — refill attempts on part1-family will mostly fail the runtime judge, so these cells will NOT self-deepen until the part1/part3/part4 prompts get Haiku over the bar (the original iteration-2 goal) or routing changes. Balance $0.58.**

## Bank Phases C+D shipped (2026-07-08, commit 92ce48d on feat/item-bank) — affects refill economics
- Runtime refill now: tag-steered (focusTags = aggregate unresolved mistake-pattern tags minus the cell's grammar_focus coverage; advisory prompt bias, judge gate unchanged) + critique-revise fallback (ONE judge-notes edit when best-of-k lands avg ≥75 with ≤1 violation — the proven gap-fill conversion rule, now automatic on every refill). Expect a higher admitted-rate per cell on the part1/part4 families without a bar change.
- Listening rows pre-bake audio at fill time (first serve plays instantly); speaking photos were already baked at generation.
- Calibration flywheel live: history.pool_row_id now written on verified pool serves; rows with attempts ≥5, users ≥3, accuracy ≤0.2 / ≥0.98 get flagged_at/flag_reason (migration 0043, applied). **Flagged rows = a new zero-cost triage input for the next ratchet iteration** — check `select id, exam, part, flag_reason from exercise_pool where flagged_at is not null` before picking iteration targets.

## Next iteration
Start from `ratchet-run3` as previous run. Use the delta-run recipe (copy passing cells, regen only fixed cells, rejudge only what changed). Gate 0: `node active/probe-credits.mjs` (**$2.96 remaining after the deep-seed pass** — a delta iteration on the 15 gave-up cells ≈ $1-2; a FULL clean re-run ≈ $10 with judge, needs a top-up + Alex's ok). Iteration 2 target = the 15 gave-up cells above; success = prompt fixes that get them past bar 78 (Sonnet 5) with ≤3 tries.
