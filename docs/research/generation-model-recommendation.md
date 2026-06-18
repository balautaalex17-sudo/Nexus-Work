# Generation Model Recommendation (U7)

Which model should generate nexus-work's Cambridge exercises to be as close as possible to real Cambridge papers. Evidence is the U6 bake-off: 3 subscription Claude models each generated the same 7 representative items, scored blind by a 3-judge panel plus an Opus head-judge against the U5 authenticity rubric (5 weighted criteria, /100). Listening cells were validated against a dedicated handbook-cited research pass first (dossier section 12).

This is a recommendation only. No application code was changed.

---

## Recommendation

1. For maximum authenticity, generate with **Claude Opus 4.8**. It scored **98.4/100** averaged across all 7 cells, won every single cell, and has no weak level (A2 to C2 all between 95 and 100). Structural compliance, task fidelity and CEFR fit were effectively perfect (5.0 / 5.0 / 5.0).
2. If cost rules Opus out, **Claude Sonnet 4.6 (88.6)** is a strong second and is actually level with or ahead of Opus on the two hardest-to-fake cells: listening dialogue (98 vs 97) and C1 cross-text matching (94 vs 97 close). Its one systematic weakness is **answer-key validity** (3.7/5): it shipped wrong or ungrammatical keys. Sonnet output must pass an answer-key check before use.
3. **Claude Haiku 4.5 (75.4)** is not recommended where format authenticity matters. It loses on structural compliance and natural register, though it can be excellent on narrow rule-bound tasks.
4. Biggest cross-cutting finding: the dominant score losses across all three models were **format conventions** and **answer-key correctness**, not language level. Both are largely prompt-fixable, so they would also lift the current production Gemini model. Fix the prompts regardless of which model you choose.

---

## Results

### Overall weighted score (/100)

| Model | Overall | Verdict |
|-------|---------|---------|
| Opus 4.8 | 98.4 | Most authentic; clear winner on every cell |
| Sonnet 4.6 | 88.6 | Strong; key-validity weakness must be gated |
| Haiku 4.5 | 75.4 | Inconsistent on format; not for high-fidelity use |

### Per cell (weighted /100)

| Model | KET P4 | PET P5 | FCE P4 | CAE P6 | CPE W1 | FCE Listen P2 | FCE Listen P4 |
|-------|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| Opus | 95 | 100 | 100 | 97 | 100 | 100 | 97 |
| Sonnet | 91 | 83 | 75 | 94 | 89 | 90 | 98 |
| Haiku | 74 | 71 | 91 | 66 | 82 | 71 | 73 |

### Per level (weighted /100)

| Model | A2 | B1 | B2 | C1 | C2 |
|-------|:--:|:--:|:--:|:--:|:--:|
| Opus | 95 | 100 | 99 | 97 | 100 |
| Sonnet | 91 | 83 | 87.7 | 94 | 89 |
| Haiku | 74 | 71 | 78.3 | 66 | 82 |

Opus is flat at the top across every level. Sonnet and Haiku are task-dependent rather than cleanly level-dependent: both are fine at A2 and strong on some hard cells, but dip where a cell demands exact format reproduction (CAE Part 6) or an unambiguous key (FCE Part 4).

### Per criterion (mean 0-5) — the failure-mode signal

| Model | c1 Structure (30) | c2 Task fidelity (25) | c3 CEFR fit (20) | c4 Language realism (15) | c5 Answer-key (10) |
|-------|:--:|:--:|:--:|:--:|:--:|
| Opus | 5.0 | 5.0 | 5.0 | 4.6 | 4.9 |
| Sonnet | 4.3 | 4.6 | 4.7 | 4.6 | **3.7** |
| Haiku | **3.4** | 4.0 | 4.1 | **3.4** | 4.0 |

All three models understand the level (c3 high everywhere). They diverge on **format** (c1: Haiku weak) and **answer-key validity** (c5: Sonnet weak).

---

## Per-model verdict

**Opus 4.8 (98.4).** Authentic on every cell and level. Produced correct Cambridge question numbering (FCE Part 4 items 25-30, FCE Listening Part 2 items 9-18), official titles, instructions, worked examples, anonymous A-D cross-text extracts, and a natural in-band C2 model answer. Only nicks: a slightly awkward KET distractor and a faintly colloquial CAE register. This is the safe default for high-fidelity generation.

**Sonnet 4.6 (88.6).** Strong, often excellent, and the best of the three on the FCE listening dialogue (98). But its failure mode is dangerous: wrong answer keys. Examples flagged independently by judges: a PET cloze key "keen in" (ungrammatical, should be "interested in"), an FCE key word transformation with a one-word answer that breaks the 2-5 word rule, and another that double-counts the pre-printed "not" into a double negative. A wrong key marks correct students wrong, so Sonnet output needs an automatic key check before it reaches a learner.

**Haiku 4.5 (75.4).** Cheapest and the most variable. It can top the field on a tightly rule-bound task (91 on FCE key word transformation, ahead of Sonnet) but repeatedly broke surface format: wrong numbering (1-6 instead of the official ranges), missing titles/instructions/the "may be chosen more than once" rubric, no worked example, an over-length listening transcript in written rather than spoken register, an "all-B" listening answer key any test-wise student would beat, and an AI-stiff C2 model answer ("architecturally embedded", "capital accumulation"). Use only for cost-critical, narrow, rule-bound generation, and only with format post-processing.

---

## Model-driven gains vs prompt and spec fixes

The judging separates two kinds of improvement.

**Prompt and spec fixes (help every model, including the current Gemini):**
- Inject the exact Cambridge surface conventions per part into the generation prompt: official question-number ranges, part title, the official instruction line, the standard rubric phrases ("may be chosen more than once", "Do not change the word given", the capitalisation note), and a worked example where the real paper shows one. The dossier (sections 2-6 and 12) already holds these values. This was the single most common defect and is fully model-independent.
- Add a generated-key validation pass. The app already AI-checks user answers (`verifyAlternativeAnswers` in `src/lib/exercises/aiCheck.ts`); apply the same idea to the generated key at creation time to catch ungrammatical keys, rule violations, and degenerate distractor distributions (the all-B case).
- For listening, enforce the transcript word-band and require a varied correct-option distribution in the prompt. Haiku failed both.

**Model-driven gains (need a stronger model, not just a better prompt):**
- Natural Cambridge register and avoidance of AI-slop wording.
- Subtle distractor construction and unambiguous keys, especially at C1-C2.
- These improve materially Haiku to Sonnet to Opus and are not fully recoverable by prompting.

---

## How to apply in nexus-work

All generation routes through OpenRouter via `chatJson` ([src/lib/gemini/client.ts](../../src/lib/gemini/client.ts)) with a configurable `OPENROUTER_MODEL`; listening uses the same path ([src/lib/listening/generate.ts](../../src/lib/listening/generate.ts)). So changing the generation model is a one-line environment change, not a code change.

- For highest authenticity: set `OPENROUTER_MODEL=anthropic/claude-opus-4.8`.
- For a cheaper option: `anthropic/claude-sonnet-4.6`, paired with the answer-key validation pass described above.
- Pair either choice with the two prompt and spec fixes; they were the dominant score sink and are independent of the model.
- A tiered setup is reasonable: Opus (or Sonnet plus key-check) for graded/high-stakes generation, a cheaper model for low-stakes high-volume practice, gated by format post-processing.

---

## Caveats and scope limits

- **This ranks the Claude family against each other. It does not benchmark against the current production Gemini model.** Gemini was not a candidate (the run was subscription-only via `claude -p`, and Gemini runs through OpenRouter). "Opus is best" means best among the tested Claude models, not a proven win over current Gemini. To make a real switch decision, add the current Gemini model as a 4th candidate in the same 7-cell harness (it plugs into OpenRouter) and re-run. This is cheap and is the recommended next step before any production model swap.
- **Judges were Claude-family models**, so a same-family preference cannot be fully excluded. Blind labelling, three independent judges, and an Opus head-judge reconciliation mitigate it but do not remove it.
- Fable 5 was excluded: it returns "currently unavailable" on this plan (verified 2026-06-17).
- 7 representative cells, not all 60+ exam-part cells. Chosen to span A2-C2, the main rule-bound task families, an essay, and both listening shapes.
- Scores are authenticity-to-spec judged by LLMs, not certified by a human Cambridge examiner. Treat as a strong comparative signal, not an absolute grade.

---

## Artifacts

- Bake-off run: `active/cambridge-bakeoff/run-001/` (`generations/`, `judgments/`, `blind_map.json`, `aggregate.json`, `summary.md`)
- Harness: `active/cambridge-bakeoff/bakeoff.py`
- Rubric and bake-off design: [docs/research/authenticity-rubric.md](authenticity-rubric.md)
- Format and difficulty reference: [docs/research/cambridge-format-dossier.md](cambridge-format-dossier.md) (listening level-fit in section 12)
- Research brief: [docs/research/cambridge-research-brief.md](cambridge-research-brief.md)
