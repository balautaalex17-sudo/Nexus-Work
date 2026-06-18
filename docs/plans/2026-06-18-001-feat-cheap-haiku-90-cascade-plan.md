---
title: "feat: Cheapest-first cascade to drive Haiku to >=90% Cambridge authenticity at minimal Opus cost"
status: active
date: 2026-06-18
type: feat
depth: deep
origin: docs/plans/2026-06-17-001-feat-haiku-prompt-hardening-plan.md
ideation: active/cambridge-bakeoff/ratchet-run/strategy.json (5-Sonnet + Opus frequency-weighted ranking)
---

# feat: Cheapest-first cascade to drive Haiku to >=90% Cambridge authenticity at minimal Opus cost

## Summary

The prompt-hardening proof (origin plan 2026-06-17-001) set the goal: prove Claude Haiku 4.5 can generate Cambridge English items at **>=90/100 authenticity on every exam-part cell** through prompt design plus the app's shipped post-processing. This plan defines **HOW to run that proof as cheaply as possible** on the Claude Pro Max subscription, where the only scarce resource is the **Opus rate-cap** (Sonnet and Haiku calls are effectively free and abundant; every Opus call is precious and the cap stalls the run for hours when hit).

The approach is a **cheapest-first cascade**, the top-ranked output of a 5-Sonnet independent ideation panel reconciled by an Opus frequency-weighted ranker (`active/cambridge-bakeoff/ratchet-run/strategy.json`). Each cell flows through the cheapest filter that can resolve it, and only genuinely ambiguous cases reach Opus:

> few-shot exemplars -> best-of-3 Haiku + self-rank -> **deterministic Python pre-filter (hard-scores structure + answer-key, regenerates broken items with zero LLM calls)** -> Sonnet judge on clean survivors -> Opus only on borderline cells -> one Opus critique per part family replayed across siblings -> plateau detection escalates the generator Haiku->Sonnet.

This is a **harness change only**, not a nexus-work application change. It modifies the existing bake-off harness in the gitignored workspace scratch dir `active/cambridge-bakeoff/`. Porting any winning prompt or check back into the app's `src/lib/gemini/prompts.ts` remains a deferred follow-up (tracked in the origin plan).

**Two roots.** The harness lives in `active/cambridge-bakeoff/` (Bussines workspace scratch, gitignored). This plan and the eventual report live in the nexus-work repo under `docs/`. Harness paths below start with `active/`; repo paths start with `docs/` or `src/`.

---

## Problem Frame

The origin plan's `ratchet.py` already implements a measure-improve loop, but it judges **every cell with Opus on every iteration** (`JUDGE_MODELS = ["opus"]`), so a full 65-cell run hits Opus 65+ times per pass and tripped the cap after 14 cells in its first run. The lessons-learned cost model is explicit: on Max, the only way to cut cost is to cut **Opus frequency**, not total calls.

Two facts shape the cheap design:

1. **The dominant failure cluster is deterministically checkable.** The iter-0 run showed failures concentrated on answer-key ambiguity and task mechanics: multiple defensible MC answers, invalid affixation (a word-formation answer that is not actually an affixation of the stem), all-same-letter keys, count and word-band violations. Criterion c1 (structure, weight 30) and c5 (answer-key, weight 10) are 40% of the rubric and are mostly checkable in pure Python. Every check moved into code is a judge call never paid.

2. **Some cells may exceed Haiku's reasoning ceiling.** Prior research concluded natural register and unambiguous keys at C1-C2 are "not fully prompt-fixable" for a small model. A cheap plan must therefore **detect plateau cells and escalate cheaply (Haiku->Sonnet)** rather than loop Opus against an unreachable target.

The question this plan answers: what is the lowest-Opus workflow that still produces an honest per-cell >=90 verdict and the prompt that achieved it?

---

## Goal & Success Criteria

- **Primary:** the harness reaches a per-cell verdict for all ~65 cells while keeping total Opus calls to roughly **one per part family plus the borderline arbitrations** (target order-of-magnitude ~15-30 Opus calls for a full run, versus 65+ per pass today).
- **Quality preserved:** the cheap judging path agrees with the old Opus-only judging on a calibration sample (pass/fail decisions match on >=90% of a spot-checked set), so cost cuts do not corrupt the scoreboard.
- **Honest plateau accounting:** every cell ends as one of {passed on Haiku, passed after Haiku->Sonnet escalation, quarantined as a genuine ceiling with its best score and prompt recorded}. No cell loops Opus indefinitely.
- **Artifact:** the final per-part prompt library plus a report mapping each cell to its outcome and the cheapest path that resolved it.

---

## Scope Boundaries

**In scope**
- Refactoring `active/cambridge-bakeoff/` (`ratchet.py`, `key_check.py`, `prompts_hardened.py`) into the cheapest-first cascade.
- A deterministic pre-filter that hard-scores c1/c5 and regenerates broken items with no LLM call.
- Few-shot exemplar injection, best-of-3 Haiku generation, Sonnet-judge + Opus-arbiter routing, part-family critique propagation, plateau detection + generator escalation.
- A calibration check that the cheap judge agrees with the prior Opus judge.

### Deferred to Follow-Up Work
- Porting any winning prompt, exemplar, or deterministic check into the app's `src/lib/gemini/prompts.ts` / `src/lib/exercises/generate.ts`. The app already carries the base hardening; deltas ship in a later, separate PR (tracked in origin plan).
- Adding the current Gemini production model as a bake-off candidate (separate question).

### Out of Scope
- Changing the production generation model (`OPENROUTER_MODEL`).
- Re-running the Cambridge format/difficulty research (the dossier is source of truth).
- Human Cambridge-examiner certification (judges are LLMs; results are a strong comparative signal).

---

## Key Technical Decisions

### KTD1. Cheapest-first cascade, Opus last
Each cell flows through filters ordered by cost: free Python -> abundant Haiku -> abundant Sonnet -> scarce Opus. A cell only advances to the next stage if the current one cannot resolve it. This is the ranked panel's top recommendation and the single organising principle.

### KTD2. Hard-score the deterministic criteria; never send them to a judge
c1 (structure/format) and c5 (answer-key validity) are computed in Python from explicit rules per part. The LLM judge is asked to score only c2 (task fidelity), c3 (CEFR fit), c4 (realism). This removes 40% of the rubric from every judge call and lets broken items early-exit to Haiku regeneration before any paid judging.

### KTD3. Sonnet is the workhorse judge; Opus is a gated arbiter
The loop judge is Sonnet. Opus is called only when (a) a cell lands in the borderline band (~83-94) where Sonnet's judgement is least trustworthy, or (b) once per failing **part family** to produce a critique that is replayed across all sibling cells. This is the dominant Opus-frequency cut.

### KTD4. Raise the first-pass floor with free Haiku work
Few-shot gold exemplars (one real Cambridge item per part baked into the prompt) and best-of-3 Haiku generation with Haiku self-ranking lift the candidate that reaches the judge, so fewer judge iterations fire. Both spend only abundant Haiku tokens.

### KTD5. Plateau detection over infinite refinement
Per-cell score deltas are tracked. A cell gaining <2-3 points over 2-3 iterations is flagged a Haiku-ceiling cell; its generator is swapped to Sonnet (abundant) for one pass. Cells that still stall are quarantined as genuine ceilings, not looped further. This resolves the "may be unreachable by Haiku" tension without Opus spend.

### KTD6. Calibrate before trusting the cheap scoreboard
Before a full cheap run, a small calibration set is judged by BOTH the new Sonnet+Python path and the old Opus path; if pass/fail decisions diverge materially, the borderline band or deterministic rules are adjusted. Prevents cost cuts from silently corrupting results.

### KTD7. Subscription-only, fully checkpointed
All generation and judging run through `claude -p` (`run_claude_cli`). Every stage checkpoints to `ratchet-run/` so a cap-stop resumes without rework. A shared Opus call-counter instruments actual Opus frequency so the cap, not a guess, bounds spend.

---

## High-Level Technical Design

### The cascade (per cell)

```mermaid
flowchart TD
    A[Hardened prompt + few-shot exemplar] --> B[Best-of-3 Haiku generate<br/>Haiku self-ranks -> best candidate]
    B --> C[Render-parity shim]
    C --> D[Deterministic pre-filter<br/>hard-score c1 structure + c5 key<br/>counts, key-letter diversity, affixation,<br/>word bands, MC answer in options]
    D -->|broken| E[Haiku-only regenerate<br/>bounded, zero judge cost]
    E --> C
    D -->|clean| F[Sonnet judge<br/>scores c2 c3 c4 only]
    F --> G[Combine: c1+c5 from Python, c2-c4 from Sonnet]
    G --> H{Weighted band}
    H -->|>= 90 clean| P[PASS - resolved cheap]
    H -->|borderline 83-94| I[Opus arbiter<br/>single call]
    H -->|< bar| J[Part-family critique:<br/>1 Opus critique per part type<br/>replayed across sibling cells]
    J --> K{Improving?}
    K -->|delta >= 2-3| A
    K -->|plateau| L[Escalate generator Haiku -> Sonnet<br/>one pass]
    L --> M{Clears?}
    M -->|yes| P
    M -->|no| Q[Quarantine: genuine ceiling<br/>record best score + prompt]
```

### Where Opus is spent (the whole budget)

| Stage | Judge/model | Opus calls |
|-------|-------------|-----------|
| Generation (best-of-3 + self-rank) | Haiku | 0 |
| Deterministic pre-filter (c1, c5) | Python | 0 |
| Loop judging (c2, c3, c4) | Sonnet | 0 |
| Borderline arbitration | Opus | ~1 per borderline cell |
| Part-family critique | Opus | ~1 per failing part family (~10-15 families) |
| Plateau escalation | Sonnet generator | 0 |

---

## Implementation Units

Grouped into three phases: free quality wins first, then the Opus-frequency cuts, then ceiling handling and reporting.

### Phase 1 - Free first-pass-floor and free scoring

### U1. Deterministic pre-filter that hard-scores structure + answer-key

**Goal:** Move criteria c1 and c5 out of the judge into pure-Python checks that also early-exit broken items to Haiku regeneration.
**Requirements:** KTD2, KTD1; primary Opus-cut; answer-key + structure success.
**Dependencies:** none.
**Files:** `active/cambridge-bakeoff/key_check.py` (extend `deterministic_guard`, add `score_structure_and_key`), `active/cambridge-bakeoff/cells_full.py` (per-part rule data if missing).
**Approach:** Extend `deterministic_guard` from the single all-same-letter check into a full per-part validator returning both issues (for regeneration) and a 0-5 score for c1 and c5. Checks: exact item count and option count; MC correctAnswer is among its options; answer-key letter diversity (not degenerate); key-word-transformation answer is 2-5 words and contains the unchanged key word; word-formation answer is a genuine affixation of the capitalised stem (not truncation/substitution masquerading as affixation); listening transcript and writing model answer within the level word band; listening answers appear verbatim/in order where the task requires. Items with hard structural breaks regenerate with Haiku only (bounded, no judge call). c1/c5 scores are returned to the combiner in U4.
**Patterns to follow:** existing `deterministic_guard` and `PART_RULES` in `key_check.py`; `validatePartShape` checks in `src/lib/exercises/generate.ts`; per-part `PART_FORMATS` in `cells_full.py`.
**Test scenarios:**
- Happy path: a well-formed MC cloze scores c1=5, c5=5 and passes with zero LLM calls.
- Edge: an item with baked-in numbering is not double-penalised; a 5-option item where the format wants 4 is caught on count.
- Error path: an all-B listening key is flagged and regenerates; a word-formation answer that strips a suffix instead of affixing is flagged invalid; a key-word-transformation answer of 1 word or 6 words is flagged.
- Integration: a structurally broken item triggers bounded Haiku regeneration and never reaches the Sonnet judge.
**Verification:** for a sample item per part, Python c1/c5 scores match a hand-graded expectation and broken items are reliably rejected before judging.

### U2. Few-shot gold exemplar injection

**Goal:** Bake one real Cambridge exemplar per part into the Haiku generation prompt to lift structure and mechanics for free.
**Requirements:** KTD4; format + task-fidelity success.
**Dependencies:** none.
**Files:** `active/cambridge-bakeoff/prompts_hardened.py` (extend `build_prompt`), `active/cambridge-bakeoff/exemplars.py` (new: one curated exemplar per part).
**Approach:** Add a curated exemplar per part (drawn from the dossier's per-part specs and known authentic shapes) and inject it into the prompt as a worked example, clearly marked as a format/quality reference the model must match in shape but not copy in content. Keep exemplars level-neutral where the prompt is shared across levels, or per-level where the part differs by level.
**Patterns to follow:** `surfaceConventions`/`partInstructions` in `src/lib/gemini/prompts.ts`; the dossier per-part tables; the existing refinement-injection mechanism in `prompts_hardened.py`.
**Test scenarios:**
- Happy path: each part's `build_prompt` output contains exactly one exemplar with the correct counts, title, and rubric phrasing for that part.
- Edge: a part shared across A2-C2 injects a level-neutral exemplar and does not hardcode one level's vocabulary or length.
- Error path: requesting an exemplar for a deferred/non-generatable cell raises rather than emitting a malformed prompt.
**Verification:** generation with exemplars shows a measurable first-pass c1/c5 lift versus without, on a small A/B sample.

### U3. Best-of-3 Haiku generation with Haiku self-rank

**Goal:** Generate three Haiku candidates per cell and forward the best, raising the first-pass floor with free tokens.
**Requirements:** KTD4.
**Dependencies:** U1 (the pre-filter is the cheapest ranker for hard breaks), U2.
**Files:** `active/cambridge-bakeoff/ratchet.py` (generation stage in `gen_and_eval`).
**Approach:** Fire three Haiku generations in parallel; run each through the deterministic pre-filter; among survivors, a single Haiku self-rank call picks the strongest, which proceeds to judging. If all three fail the pre-filter, regenerate bounded as today. Self-rank is Haiku, not Opus.
**Patterns to follow:** the existing `gen_and_eval` generate/regenerate loop and the `asyncio.gather` fan-out already used for judges.
**Test scenarios:**
- Happy path: three candidates produced; the pre-filter-clean, self-ranked best is the one judged.
- Edge: two of three fail the pre-filter; the one survivor is forwarded without a wasted self-rank when only one remains.
- Error path: all three fail; bounded regeneration fires; the loop does not deadlock.
**Verification:** best-of-3 yields a higher mean pre-judge score than single-shot on a sample, at zero Opus cost.

### Phase 2 - The Opus-frequency cuts

### U4. Sonnet judge on c2/c3/c4 with combined scoring, Opus borderline arbiter

**Goal:** Replace the per-cell Opus judge with a Sonnet judge scoring only the three subjective criteria, combine with the Python c1/c5 scores, and route only borderline cells to a single Opus arbiter.
**Requirements:** KTD2, KTD3; primary Opus-cut; quality-preserved criterion.
**Dependencies:** U1.
**Files:** `active/cambridge-bakeoff/ratchet.py` (`JUDGE_MODELS`, `judge_item`, `gen_and_eval`, new band routing).
**Approach:** Set the loop judge to Sonnet. Narrow the judge prompt to c2/c3/c4 only. Combine into the weighted total using the existing `WEIGHTS` with c1/c5 supplied by U1. Define a borderline band (default 83-94 weighted, tunable in U6 calibration); cells in-band get one Opus arbiter call that re-scores the subjective criteria and breaks the tie; cells clearly >=90 pass and clearly-low cells go to refinement. Track all Opus calls through a shared counter (KTD7).
**Patterns to follow:** existing `judge_item` median-consensus structure; `WEIGHTS` weighting; the global `CLAUDE_SEM`.
**Test scenarios:**
- Happy path: a clean cell scored c1/c5 by Python and c2-c4 by Sonnet yields a weighted total with zero Opus calls.
- Edge: a cell at 88 (in-band) triggers exactly one Opus arbiter call; a cell at 96 triggers none.
- Error path: a Sonnet judge call failing is fail-soft (recorded, retried once) and does not abort the cell.
- Integration: the Opus call-counter increments only on arbiter/critique calls, confirming the frequency target.
**Verification:** a full pass records Opus calls at roughly the borderline-cell count, not the cell count.

### U5. Part-family critique propagation

**Goal:** Amortise Opus across siblings: one Opus critique per failing part type, replayed as a prompt patch across every cell of that part.
**Requirements:** KTD3 (Opus amortisation); refinement success.
**Dependencies:** U4.
**Files:** `active/cambridge-bakeoff/ratchet.py` (replace/extend `refine_part`), reuses `prompts_hardened.save_refinements`.
**Approach:** When cells of a part fail, assemble the failing samples plus their Python/Sonnet criticisms and make ONE Opus call that proposes concrete per-part prompt patches. Apply the patch to that part's shared template so all sibling cells inherit it; re-run only the failing siblings. This replaces the current 3-proposer + Opus-synth refine (which spends Opus per refine round) with one Opus call per part per round.
**Patterns to follow:** the existing `refine_part` proposer/synth structure and per-part `refinements` accumulation with the `[-5:]` bloat cap.
**Test scenarios:**
- Happy path: three failing siblings of one part share a single Opus critique; all three re-run with the patched prompt.
- Edge: a patch that helps one sibling but regresses a passing sibling is caught by a re-check of a passing sample after the batch.
- Error path: the Opus critique call failing falls back to the existing Sonnet proposers rather than aborting.
**Verification:** Opus refine calls scale with failing part-families (~10-15), not failing cells.

### Phase 3 - Ceiling handling and reporting

### U6. Plateau detection, generator escalation, and calibration

**Goal:** Detect Haiku-ceiling cells and escalate cheaply; validate the cheap judge against the old Opus judge before trusting the board.
**Requirements:** KTD5, KTD6; honest-plateau + quality-preserved criteria.
**Dependencies:** U4, U5.
**Files:** `active/cambridge-bakeoff/ratchet.py` (delta tracking, escalation, calibration mode).
**Approach:** Record each cell's score history. A cell gaining <2-3 points over 2-3 iterations is flagged plateaued; swap its generator Haiku->Sonnet for one pass (Sonnet abundant). If it clears, mark "passed via Sonnet escalation"; if not, quarantine with best score + prompt. Add a `--calibrate` mode that judges a small fixed sample with BOTH the Sonnet+Python path and the old Opus path and reports pass/fail agreement; use it to tune the borderline band and deterministic rules once before the full run.
**Patterns to follow:** the existing `run_loop` iteration/checkpoint structure; the origin plan's anti-overfit `gen_and_eval` reuse.
**Test scenarios:**
- Happy path: a stuck cell flagged after 2 flat iterations escalates to Sonnet and clears.
- Edge: a cell improving by 4 points per iteration is NOT flagged plateaued and keeps refining on Haiku.
- Error path: an escalated cell that still fails is quarantined, not looped further.
- Calibration: on the fixed sample, Sonnet+Python pass/fail matches Opus pass/fail on >=90% of cells; divergent cells surface the band/rule to adjust.
**Verification:** every cell terminates in {Haiku pass, Sonnet-escalation pass, quarantined ceiling}; calibration agreement is recorded.

### U7. Cap-aware run + results report

**Goal:** Run the full cascade resumably under the Opus cap and capture the outcome and the reusable prompt library.
**Requirements:** KTD7; artifact success.
**Dependencies:** U1-U6.
**Files:** `active/cambridge-bakeoff/ratchet.py` (Opus counter, resume), `docs/research/haiku-cheap-cascade-results.md` (nexus-work repo), final templates in `active/cambridge-bakeoff/prompts_hardened.py` + `exemplars.py`.
**Approach:** Instrument a shared Opus call-counter logged each iteration; resume from `ratchet-run/` after any cap-stop. The report records, per cell: final score, the cheapest path that resolved it (Haiku / Sonnet-escalation / quarantined), the prompt + exemplar that achieved it, and total Opus calls spent. State caveats (LLM judges, same-family bias, no human examiner) and the explicit map of each winning refinement to its app target for the deferred port.
**Patterns to follow:** `docs/research/generation-model-recommendation.md` structure and tone; the origin plan's U7.
**Test scenarios:** Test expectation: none -- documentation + instrumentation. Self-check: every cell appears in the report with a final status and resolving path; the logged Opus total matches the counter.
**Verification:** a reader sees per cell the final score, the cheapest path, the prompt that achieved it, and the run's total Opus spend.

---

## Risks & Mitigations

- **Cheap judge miscalibration.** Sonnet may score the subjective criteria differently from Opus, shifting the bar. Mitigation: U6 calibration gate against the old Opus judge before the full run; Opus arbiter on the borderline band where divergence matters most.
- **Deterministic rules too strict or too loose.** A bad affixation or word-band rule could reject valid items or pass broken ones. Mitigation: per-part sample validation in U1; calibration in U6; rules derived from the dossier and `validatePartShape`.
- **Haiku ceiling on hard cells.** Some cells (CAE cross-text, CPE synthesis, A2 distractor ambiguity) may never reach 90 on Haiku. Mitigation: KTD5 escalation to Sonnet, then honest quarantine — "done" means resolved or documented, not forced to 90.
- **Opus cap still hit.** Even at low frequency, a long run can hit the cap. Mitigation: shared counter, checkpoint/resume, the documented one-call probe to detect cap-reset.
- **Few-shot overfitting.** Exemplars could make Haiku copy the example. Mitigation: exemplars marked shape-not-content; the origin plan's held-out fresh-topic generalization gate still applies.

---

## Success Metrics

- Total Opus calls for a full ~65-cell run in the low tens (target ~15-30), versus 65+ per pass today, logged by the shared counter.
- Cheap-path pass/fail agreement with the old Opus judge >=90% on the calibration sample.
- Every cell terminates as Haiku-pass, Sonnet-escalation-pass, or documented quarantine; zero cells in an unbounded Opus loop.
- A per-cell report + portable prompt/exemplar library ready for the deferred app port.

---

## Sources & Research

- `docs/plans/2026-06-17-001-feat-haiku-prompt-hardening-plan.md` — the origin proof goal and the existing harness this plan makes cheaper.
- `active/cambridge-bakeoff/ratchet-run/strategy.json` — the 5-Sonnet independent ideation + Opus frequency-weighted ranking this plan operationalises (top 5 ideas were unanimous).
- `docs/research/cambridge-research-synthesis.md` — the Haiku 75.4 baseline, the format/key failure-mode finding, and the "not fully prompt-fixable" ceiling note.
- `docs/research/cambridge-format-dossier.md` — per-part format/difficulty ground truth and the per-part rule source for U1/U2.
- `docs/research/authenticity-rubric.md` — the 5-criterion weighted rubric the cascade scores against.
- Harness (modify): `active/cambridge-bakeoff/ratchet.py`, `key_check.py`, `prompts_hardened.py`, `cells_full.py`; backend `run_claude_cli` via `model_chat.py`.
- App (mirror targets, not modified): `src/lib/gemini/prompts.ts`, `src/lib/exercises/generate.ts`, `src/lib/exercises/questionNumbers.ts`, `src/lib/exercises/aiCheck.ts`.
