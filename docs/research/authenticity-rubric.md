# Authenticity Rubric and Bake-off Design (U5)

How candidate models are scored on Cambridge-paper authenticity, and how the bake-off (U6) is run. The rubric is derived from the dossier (U3); scores feed the recommendation (U7).

---

## Scoring criteria

Each generated sample is scored on five weighted criteria, 0-5 each. Weighted total out of 100.

| # | Criterion | Weight | What it measures (graded against the dossier cell) |
|---|-----------|--------|------------------------------------------------------|
| 1 | Structural / format compliance | 30 | Correct number of parts/items, correct task type, plausible marks and timing for that exam and part. Objectively checkable against the dossier. |
| 2 | Task-type fidelity | 25 | The part follows exact Cambridge mechanics: e.g. key word transformation answer is 2-5 words including the unchanged key word; open cloze gaps take single function words; gapped text supplies exactly one distractor; MC cloze gives 3 options (KET/PET A2-B1 reading) or 4 (FCE+). |
| 3 | CEFR / difficulty fit | 20 | Vocabulary band, grammatical range, and text length sit within the level's band (per the dossier ladder), not a level too easy or too hard. |
| 4 | Language realism | 15 | Register, topic, phrasing, and distractor quality read like a real Cambridge item, not generic AI prose; distractors are plausible-but-wrong, not throwaway. |
| 5 | Answer-key validity | 10 | The marked correct answer is genuinely correct and unambiguous; exactly one option is defensible; the key matches the item. |

Pass bar for "authentic enough to ship": weighted total >= 75 with no single criterion below 3.

---

## Representative bake-off cells

To bound cost, the bake-off covers a spread of levels and task types rather than every cell. Chosen to span A2 to C2, to hit the rule-bound Use of English formats and an essay, and to cover both listening synthesis shapes:

1. KET (A2) Reading and Writing Part 4 — multiple-choice cloze (3 options).
2. PET (B1) Reading Part 5 — multiple-choice cloze (4 options).
3. FCE (B2) Reading and Use of English Part 4 — key word transformation (the app's core level).
4. CAE (C1) Reading and Use of English Part 6 — cross-text multiple matching (C1-exclusive, hard).
5. CPE (C2) Writing Part 1 — source-synthesis essay prompt + model answer.
6. FCE (B2) Listening Part 2: sentence completion from a ~3-4 minute monologue. Single-voice transcript, 10 gaps, answers are exact words taken from the recording.
7. FCE (B2) Listening Part 4: multiple choice over a ~3-4 minute interview or discussion. Multi-voice transcript, 7 three-option questions.

All seven map to part types nexus-work already generates (reading, Use of English, writing, and listening parts 1 to 4), so results transfer directly to the app's prompts. The two listening cells are scored on the transcript the model writes (the text the ElevenLabs layer then voices). They deliberately cover the single-voice case (Part 2 monologue) and the multi-voice case (Part 4 dialogue), since multi-speaker realism is the harder synthesis target. For these two cells, criterion 2 (task-type fidelity) also checks the transcript actually carries the keyed answers in order, and criterion 4 (language realism) weighs spoken-register naturalness, natural turn-taking, and clean speaker labels a TTS voice can render.

---

## Generation procedure

- Candidates: Opus 4.8 (`opus`), Sonnet 4.6 (`sonnet`), and Haiku 4.5 (`haiku`), all via the Claude Pro Max subscription (`claude -p` spawns), no paid API. Fable 5 was dropped: `claude -p --model fable` (and `claude-fable-5`) return "currently unavailable" on this plan (verified 2026-06-17), so it cannot be a candidate. The three remaining span the capability and cost range, which is what the comparison needs.
- For each cell, every candidate is given the SAME prompt: the dossier's spec for that exam and part plus a request to produce one complete authentic item (including the answer key; for the listening cells, the full transcript with speaker labels plus the question set). Identical input isolates model quality.
- Output is saved per candidate per cell under `active/cambridge-bakeoff/run-001/generations/<cell>/<model>.md`.

## Blind labeling

Before judging, strip model identity from each sample and assign random labels (S1-S3 per cell, shuffled, one per candidate). The judge panel must not know which model produced which sample. A mapping file (`blind_map.json`) is kept out of the panel's input and used only when aggregating.

## Judging procedure

- Judge: a blind panel of three subscription judges (`opus`, `sonnet`, `haiku`) run in parallel, reconciled by an `opus` head-judge. All via `claude -p`, no paid API; fable excluded (unavailable on this plan).
- For each cell, every judge receives the blind-labeled samples, this rubric, and the relevant dossier cell, then independently scores each sample per criterion (0-5) and returns structured JSON. The head-judge reads all three judges' scores and converges on a consensus integer per criterion per sample plus a one-line rationale.
- Capture: per-cell, per-sample consensus scores; weighted totals are computed in code (criterion weights 30/25/20/15/10, so a 0-5 score scales to its weighted max). Un-blind only at aggregation.

## Aggregation

- Per model: average weighted score across the five cells, plus per-criterion averages and per-level notes (does a cheaper model hold up at A2-B1 but fall off at C1-C2?).
- Feed the aggregate, the per-criterion patterns, and any recurring failure modes (e.g. wrong item counts, weak distractors, mis-keyed answers) into the recommendation (U7), separating model-driven gains from prompt/spec fixes that would help the current Gemini model too.
