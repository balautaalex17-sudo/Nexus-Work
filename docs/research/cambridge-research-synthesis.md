# Cambridge Fidelity Research: Full Synthesis

Master overview of the whole research effort behind nexus-work's exam-generation fidelity. It explains what we set out to learn, exactly what was done (including the missteps and how they were corrected), everything that was found about Cambridge exam format and difficulty, the model bake-off and its results, and the final conclusions and recommendations.

This is the single entry point. The detailed sources are the four sibling documents in this folder (see the Artifacts index at the end).

Authored on 2026-06-17. Recommendation-only study: no application code was changed.

---

## 1. The question we set out to answer

nexus-work generates English exercises with AI (currently Gemini via OpenRouter). The competition goal is that those exercises read like genuine Cambridge English papers. Two things were unknown:

1. **What does "a genuine Cambridge paper" actually mean**, precisely, for each level (A2 Key, B1 Preliminary, B2 First, C1 Advanced, C2 Proficiency) and each paper and part? Exact task types, item counts, input shapes, mark schemes, and, crucially, how hard each task is pitched (the CEFR difficulty calibration).
2. **Which model should generate the exercises** to be as close to authentic as possible?

So the work split into two halves: a research half (define the target) and a bake-off half (measure which model hits the target).

---

## 2. How the work was structured

Seven units (a Deep compound-engineering plan), executed in order:

| Unit | What it produced |
|------|------------------|
| U1 | Research brief: the scope contract and the per-cell data schema (what to collect, from where) |
| U2 | Multi-agent web research across all 5 exams |
| U3 | The dossier: consolidated, authoritative format + difficulty reference |
| U4 | Verification that the subscription model-chat / `claude -p` panel actually works |
| U5 | The authenticity rubric and the bake-off design |
| U6 | The bake-off itself: models generate items, a blind panel judges them |
| U7 | The model recommendation report |

A dedicated listening research pass was inserted between U5 and U6 (section 6 below explains why).

Everything ran on the Claude Pro Max subscription via `claude -p` subprocess spawns. No paid API and no per-token cost.

---

## 3. What we found about Cambridge format (the dossier)

Full detail: `cambridge-format-dossier.md`. The headline facts:

### 3.1 The five qualifications at a glance

| Exam | CEFR | Reading paper | Writing | Listening | Speaking |
|------|------|---------------|---------|-----------|----------|
| A2 Key (KET) | A2 | Reading **and Writing combined**, 60 min, 7 parts | (in the combined paper) | 5 parts, ~30 min | 8-10 min/pair |
| B1 Preliminary (PET) | B1 | Reading, 45 min, 6 parts | separate, 2 tasks | 4 parts, ~30 min | 10-12 min/pair |
| B2 First (FCE) | B2 | Reading **and Use of English**, 75 min, 7 parts | 80 min, 2 tasks | 4 parts, ~40 min | 14 min |
| C1 Advanced (CAE) | C1 | Reading and Use of English, 90 min, **8 parts** | 90 min, 2 tasks | 4 parts, ~40 min | 15 min |
| C2 Proficiency (CPE) | C2 | Reading and Use of English, 90 min, 7 parts | 90 min, 2 tasks | 4 parts, ~40 min | 16 min |

All listening recordings are heard twice at every level.

### 3.2 The single most important finding for nexus-work

**The app's fixed set of seven reading-part slugs matches only B2 First.** It does not transfer to the other four levels:

- A2 Key has no standalone reading paper at all; it is Reading **and Writing** combined into 7 parts (Parts 6 and 7 are writing tasks: guided writing and a picture story).
- B1 Preliminary Reading has **6** parts, with different tasks (a gapped-text-with-sentences part, a vocabulary cloze, an open cloze).
- C1 Advanced has **8** parts, including a **cross-text multiple matching part (Part 6) that exists only at C1+** (comparing opinions across four short texts).
- C2 Proficiency has 7 parts but with different task types and a longer gapped-text (7 paragraphs removed from 8).

Implication: a faithful per-exam generator cannot reuse one 7-part shape across all five levels. The Use-of-English task families (open cloze, word formation, key word transformation) are distinct, rule-bound formats with exact item counts and mark schemes per level, and the generation prompts must encode them per exam, not generically. Writing word-count bands are a clean, checkable fidelity signal: roughly 25-50 words (A2), 100 (B1), 140-190 (B2), 220-260 (C1), 240-320 (C2).

### 3.3 The cross-level difficulty ladder

| Dimension | A2 | B1 | B2 | C1 | C2 |
|-----------|----|----|----|----|----|
| Active vocabulary | ~600-1,000 | ~1,500-2,500 | ~5,000 families | low-frequency + idiomatic | full idiomatic mastery |
| Grammar | simple tenses, basic modals | conditionals 1-2, passive, relatives | complex forms, general control | inversion, cleft, all conditionals, accurate | flexible, near-flawless |
| Reading length | 10-250 words | 100-350 | 550-700 | 550-850 | 700-850 |
| Reading demand | literal, concrete | some inference | inference + attitude | stylistic nuance | irony, implicit argument |
| Distinctive task | picture story | gapped sentences | key word transformation, gapped text | cross-text matching, dual-task listening | source-synthesis essay |

### 3.4 2026-relevant changes

- A2 Key (adult) paper-based version is withdrawn after June 2026; A2 Key Digital and A2 Key for Schools continue, content identical.
- The set-text Writing option was removed (Jan 2024) at B2 and C2.
- From November 2025 the digital multiple-matching task moved to a drag-and-drop UI in B2 First (Part 3), C1 Advanced (Part 4), and C2 Proficiency (Part 4). Interface only; content and difficulty unchanged. Paper-based unaffected.

---

## 4. What we found about listening level-fit (the dedicated pass)

Listening got its own multi-agent research pass (one handbook-cited agent per level), focused on whether a generated listening task is pitched at the right CEFR level, not just structured correctly. Full detail: dossier section 12.

### 4.1 The listening difficulty ladder

| Level | Delivery | Lexis | Dominant demand | Step up from the level below |
|-------|----------|-------|-----------------|------------------------------|
| A2 | "reasonably slowly", scripted, clear pauses | A2 high-frequency only | specific-information extraction; little inference | (entry) |
| B1 | natural conversational pace, contractions | B1 everyday, no technical | gist + literal selective listening; stated attitude only in Part 4 | longer texts + an interview; stated attitudes appear |
| B2 | normal educated native rate, connected speech | upper-intermediate, occasional idiom | inference + attitude; contrast/negation distractors | long monologue, abstract-ish topics, implied attitude |
| C1 | faster, spontaneous, overlapping turns | low-frequency + idiomatic | implication, speaker purpose; dual-task Part 4 | faster, idiom, dual-task memory load, less signposting |
| C2 | dense spontaneous speech, hedges | idiomatic, figurative, register-mixing | irony, implicit stance, cultural allusion; abstract ideas | abstraction, irony, dual cognitive load, lexical ceiling |

No official words-per-minute figure is published by Cambridge at any level; the delivery descriptors are qualitative (handbook + CEFR).

### 4.2 Corrections this pass produced

- **B1 Preliminary Listening Part 4 is 3-option multiple choice and has been since the 2020 revision.** Our earlier dossier note had it as True/False (that was the pre-2020 format). This was a genuine factual error, now fixed and flagged.
- B2 First Listening Part 4 is a **two-speaker** interview (interviewer + one guest), not a 3-speaker panel.
- B2 First Part 2 sentences **paraphrase** the recording: the answer word is heard verbatim, but the surrounding printed sentence is reworded.
- C1 Advanced Part 1 is 3-option (some third-party sources wrongly say 4-option).

These corrections were applied to the two FCE listening items in the bake-off before they were judged, which is the whole reason the listening pass ran before scoring rather than after.

---

## 5. The bake-off: design

Full detail: `authenticity-rubric.md`.

### 5.1 The seven representative cells

To bound cost while spanning A2 to C2 and the main task families:

1. **KET (A2)** Reading and Writing Part 4: multiple-choice cloze, 3 options.
2. **PET (B1)** Reading Part 5: multiple-choice cloze, 4 options.
3. **FCE (B2)** Reading and Use of English Part 4: key word transformation.
4. **CAE (C1)** Reading and Use of English Part 6: cross-text multiple matching (C1-exclusive, hard).
5. **CPE (C2)** Writing Part 1: source-synthesis essay.
6. **FCE (B2)** Listening Part 2: sentence completion from a single-voice monologue.
7. **FCE (B2)** Listening Part 4: multiple choice over a two-voice interview.

Cells 6 and 7 cover the two listening synthesis shapes that the ElevenLabs audio feature voices: single-voice and multi-voice.

### 5.2 The rubric

Each generated item is scored 0-5 on five weighted criteria, totalling /100:

| Criterion | Weight | What it measures |
|-----------|--------|------------------|
| c1 Structural / format compliance | 30 | Correct item/option counts, correct task type, plausible marks |
| c2 Task-type fidelity | 25 | Exact Cambridge mechanics for the task |
| c3 CEFR / difficulty fit | 20 | Vocabulary, grammar, length sit within the level |
| c4 Language realism | 15 | Reads like a real Cambridge item, not generic AI prose |
| c5 Answer-key validity | 10 | The marked answers are genuinely correct and unambiguous |

Pass bar for "authentic enough to ship": 75 with no single criterion below 3.

### 5.3 The procedure

- **Candidates** (generators): Opus 4.8, Sonnet 4.6, Haiku 4.5. (Fable 5 was meant to be a 4th but is unavailable on this plan, see section 6.)
- Every candidate got the **same prompt** per cell (the dossier spec + a request for one complete authentic item with answer key). Identical input isolates model quality.
- Outputs were **blind-labelled** (S1-S3, shuffled per cell) so judges did not know which model wrote which sample.
- **Judges**: a blind panel of three (Opus, Sonnet, Haiku) scored every sample independently and returned structured JSON; an **Opus head-judge** reconciled the three into a consensus per-criterion score.
- Weighted totals were computed in code from the consensus criteria, then un-blinded for aggregation.

---

## 6. What actually happened during execution (the honest log)

This matters because two of the events changed the results, and both are worth remembering.

**Fable 5 is unavailable on this plan.** The first bake-off launch failed every `fable` generation with `Claude Fable 5 is currently unavailable`. It was dropped; the study ran with the three available models. The remaining three still span the capability and cost range, which is what the comparison needs.

**The model-chat verification nearly hid this.** The U4 smoke test used a mixed panel including fable and exited cleanly with a full synthesis, which initially looked like proof that all four models worked. It was not: the model-chat skill is fault-tolerant and silently drops a failed agent, synthesizing from the survivors. The lesson (now recorded) is that an exit code of 0 from a multi-model panel does not prove every model ran; per-model success must be checked explicitly. This is why the rig is verified before, not after, spending on a full run.

**The listening cells were re-grounded before judging.** The listening cells first went into generation on dossier-derived specs. A dedicated listening research pass was then run (section 4), which confirmed the FCE specs but produced two refinements (Part 4 = two speakers; Part 2 sentences paraphrase the audio) and caught the PET Part 4 error. The two listening specs were corrected, only those two cells were regenerated, and the bake-off resumed. Generation for the other five cells was untouched.

**The run was fully checkpointed.** Each generation and each judged cell wrote a file and was skipped if it already existed. That made pause/resume free (stop the orchestrator, relaunch, it continues) and made the mid-run listening correction trivial: delete only the two listening cells' files and relaunch to redo just those. The whole 49-call run completed in about twelve minutes.

---

## 7. The bake-off: results

### 7.1 Overall (weighted /100, averaged across the 7 cells)

| Model | Overall |
|-------|---------|
| **Opus 4.8** | **98.4** |
| Sonnet 4.6 | 88.6 |
| Haiku 4.5 | 75.4 |

### 7.2 Per cell

| Model | KET P4 | PET P5 | FCE P4 | CAE P6 | CPE W1 | FCE Listen P2 | FCE Listen P4 |
|-------|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| Opus | 95 | 100 | 100 | 97 | 100 | 100 | 97 |
| Sonnet | 91 | 83 | 75 | 94 | 89 | 90 | 98 |
| Haiku | 74 | 71 | 91 | 66 | 82 | 71 | 73 |

### 7.3 Per level

| Model | A2 | B1 | B2 | C1 | C2 |
|-------|:--:|:--:|:--:|:--:|:--:|
| Opus | 95 | 100 | 99 | 97 | 100 |
| Sonnet | 91 | 83 | 87.7 | 94 | 89 |
| Haiku | 74 | 71 | 78.3 | 66 | 82 |

### 7.4 Per criterion (mean 0-5): the failure-mode signal

| Model | c1 Structure | c2 Task fidelity | c3 CEFR fit | c4 Realism | c5 Answer-key |
|-------|:--:|:--:|:--:|:--:|:--:|
| Opus | 5.0 | 5.0 | 5.0 | 4.6 | 4.9 |
| Sonnet | 4.3 | 4.6 | 4.7 | 4.6 | **3.7** |
| Haiku | **3.4** | 4.0 | 4.1 | **3.4** | 4.0 |

The shape of the table is the real result: **all three models understand the level** (c3 is high for everyone). They diverge on **format** (c1, where Haiku is weak) and on **answer-key validity** (c5, where Sonnet is weak).

---

## 8. What the judges actually found, cell by cell

The concrete defects, which is where the "what was found" lives:

- **KET P4 (cloze):** Opus produced clean distractors and correct numbering; Haiku omitted the Part label, used 1-6 numbering, and ran the text slightly long.
- **PET P5 (cloze):** Opus was a near-perfect facsimile (correct word count, title, instructions, numbering). **Sonnet's answer key was wrong** ("keen in" instead of "interested in"), caught independently by two judges. Haiku was underlength and missing the official title/instructions/numbering.
- **FCE P4 (key word transformation):** Opus had a worked example, correct 25-30 numbering, six varied transformations. **Sonnet committed two real spec violations**: a one-word answer that breaks the 2-5 word rule, and a key that double-counts the pre-printed "not" into a double negative. Haiku, interestingly, scored highest of its own cells here (91): valid answers, but non-authentic format (1-6 numbering, no example).
- **CAE P6 (cross-text matching):** Opus used ideal ~105-word anonymous A-D extracts and standard stems. Sonnet's texts ran long and named their authors instead of staying anonymous. Haiku missed the "may be chosen more than once" rubric and used 1-4 numbering.
- **CPE W1 (essay):** Opus was unanimously flawless, with an in-band 262-word model answer in natural C2 register. **Haiku's model answer read AI-stiff** ("architecturally embedded", "capital accumulation"), missing natural Cambridge register.
- **FCE Listening P2 (sentence completion):** Opus had authentic Q9-18 numbering and all ten answers concrete, verbatim, and in order. Haiku's transcript ran well over the word band and read like written narrative rather than speech.
- **FCE Listening P4 (interview MC):** Sonnet was the strongest here (98), with subtle contrast/attribution distractors. **Haiku shipped an all-B answer key**, a test-design failure any test-wise candidate would beat, flagged by two judges.

Two patterns recur: wrong surface format (numbering, titles, rubrics, worked examples) and unreliable answer keys. Both, notably, appear even when the underlying language is at the right level.

---

## 9. Conclusions and recommendation

Full detail: `generation-model-recommendation.md`.

### 9.1 Which model

1. **For maximum authenticity, generate with Opus 4.8.** It scored 98.4, won every cell, and has no weak level. Structure, task fidelity, and CEFR fit were effectively perfect.
2. **Sonnet 4.6 (88.6) is a strong, cheaper second**, and is actually level with or ahead of Opus on the two hardest-to-fake cells (listening dialogue 98, C1 cross-text 94). Its one systematic weakness is answer-key validity, which is dangerous (a wrong key marks correct students wrong), so Sonnet output must pass an automatic answer-key check before reaching a learner.
3. **Haiku 4.5 (75.4) is not recommended where format authenticity matters.** It is inconsistent on surface format and natural register, though it can be excellent on a tightly rule-bound task. Use only for cost-critical, narrow generation with format post-processing.

### 9.2 The most useful insight: model choice is not the only lever

Across all three models the dominant score losses were **format conventions** and **answer-key correctness**, not language level. Both are largely **prompt-fixable**, which means they would also lift the current Gemini production model:

- **Prompt and spec fixes (help every model, Gemini included):** inject the exact Cambridge surface conventions per part into the prompt (official question-number ranges, part titles, instruction lines, standard rubric phrases like "may be chosen more than once" and the capitalisation note, and a worked example where the real paper has one); add a generated-key validation pass (extend the `verifyAlternativeAnswers` idea in `aiCheck.ts` to validate the key at creation time); for listening, enforce the transcript word-band and a varied correct-option distribution. The dossier already holds all the per-part values.
- **Model-driven gains (need a stronger model):** natural Cambridge register, avoidance of AI-slop wording, subtle distractor construction, and unambiguous keys at C1-C2. These improve materially Haiku to Sonnet to Opus and are not fully prompt-fixable.

### 9.3 How this applies to nexus-work (no code changed here)

All generation routes through OpenRouter with a configurable `OPENROUTER_MODEL` (`src/lib/gemini/client.ts`), and listening uses the same path. So switching the generation model is a one-line environment change:

- Highest authenticity: `OPENROUTER_MODEL=anthropic/claude-opus-4.8`.
- Cheaper: `anthropic/claude-sonnet-4.6`, paired with the answer-key validation pass.
- Pair either with the prompt and spec fixes above; they were the dominant score sink and are model-independent.

---

## 10. Caveats and scope limits

- **This ranks the Claude family against itself. It does not benchmark against the current production Gemini model.** Gemini was not a candidate (the run was subscription-only via `claude -p`). "Opus is best" means best among the tested Claude models. The recommended next step before any real production switch is to add the current Gemini model as a 4th candidate in the same 7-cell harness (it plugs into OpenRouter) and re-run. This is cheap.
- **Judges were Claude-family models**, so a same-family preference cannot be fully excluded. Blind labelling, three independent judges, and an Opus head-judge reconciliation mitigate it but do not remove it.
- Fable 5 was excluded as unavailable on this plan (verified 2026-06-17).
- Seven representative cells, not all 60+ exam-part cells. Chosen to span A2-C2, the main rule-bound task families, an essay, and both listening shapes.
- Scores are authenticity-to-spec judged by LLMs, not certified by a human Cambridge examiner. Treat as a strong comparative signal, not an absolute grade.

---

## 11. Recommended next steps

1. **Apply the prompt and spec fixes** (per-part numbering/titles/rubrics/worked-examples from the dossier, plus a generated-key validation pass). Highest value, model-independent, helps the current setup immediately.
2. **Re-run the bake-off with Gemini added** as a candidate to get a true head-to-head against the current production model before any switch.
3. If switching, set `OPENROUTER_MODEL` to Opus for high-stakes generation, or Sonnet plus the key check for a cheaper tier.
4. When listening generation is expanded beyond FCE, use the dossier (sections 2-6 and 12) to encode each level's listening parts; the app currently has a single `listening_part1`-style shape, but real listening papers have 4-5 distinct parts per level.

---

## 12. Artifacts index

All under `projects/nexus-work/docs/research/`:

| File | What it is |
|------|------------|
| `cambridge-research-synthesis.md` | This document, the master overview |
| `generation-model-recommendation.md` | U7, the model recommendation with the bake-off results |
| `cambridge-format-dossier.md` | The authoritative format + difficulty reference (listening level-fit in section 12) |
| `authenticity-rubric.md` | The scoring rubric and bake-off design |
| `cambridge-research-brief.md` | U1, the original scope contract and data schema |

Run artifacts and the harness, under `Bussines/active/cambridge-bakeoff/`:

| Path | What it is |
|------|------------|
| `bakeoff.py` | The orchestration harness (generation, blind judging, aggregation; checkpointed) |
| `run-001/generations/<cell>/<model>.md` | Every generated item |
| `run-001/judgments/<cell>_consensus.json` | Per-cell consensus scores |
| `run-001/blind_map.json` | The label-to-model mapping (kept out of judge input) |
| `run-001/aggregate.json` and `run-001/summary.md` | The aggregated scores |
