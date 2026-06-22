---
title: "feat: IELTS Writing on a generalized exam engine (Phase 6.0 + 6.1 + 6.2)"
type: feat
status: completed
date: 2026-06-22
origin: docs/phase-6.md
---

# feat: IELTS Writing on a generalized exam engine (Phase 6.0 + 6.1 + 6.2)

## Summary

Generalize the generation/scoring engine off its hardcoded Cambridge assumptions, then stand up **IELTS Writing** on the generalized engine. Three sub-phases of [docs/phase-6.md](../phase-6.md), delivered as one cohesive plan:

- **Phase A (6.0) — Exam-family foundation.** Introduce a per-exam registry with a **pluggable scoring scale** (CEFR vs IELTS 9-band) and a **supported-parts** declaration. Refactor the five existing Cambridge exams onto it with **zero behavior change** (characterization-first).
- **Phase B (6.1) — IELTS Writing essays + GT letter.** Add `IELTS_A` + `IELTS_GT` to the exam enum, fill every `Record<Exam>` table, and **generalize the writing grader** to a per-exam rubric spec (Cambridge 4×0-5 unchanged; IELTS 4 criteria on 0-9, averaged). Ships IELTS General Training Task 1 (letter) + Task 2 (essay) and IELTS Academic Task 2 (essay).
- **Phase C (6.2) — IELTS Academic Task 1 (charts).** Add a chart-description task: the model emits **structured chart data**, the app renders a deterministic SVG chart, and the grader marks the description against the known data on the IELTS Task 1 descriptors. Completes IELTS Academic Writing.

Scope chosen with the user: **both IELTS variants** (Academic + General Training), Writing only. IELTS Reading/Listening/Speaking and the other languages (Spanish/French/TOEFL) are deferred to later sub-phases.

---

## Problem Frame

The engine is language-agnostic in spirit but **Cambridge-coupled in code**. `EXAM_CODES` is a fixed 5-value enum in [src/lib/exercises/types.ts](../../src/lib/exercises/types.ts), carried as `exam: examSchema` on every exercise schema, and every exam-specific fact lives in a scattered `Record<Exam, …>` table:

- Difficulty descriptors — [src/lib/gemini/prompts.ts](../../src/lib/gemini/prompts.ts) (CEFR per exam, e.g. "Target level is B2 First").
- Writing specs/word-ranges/genres/rubric — [src/lib/exercises/writing.ts](../../src/lib/exercises/writing.ts).
- Target level + skill weights + readiness band labels — [src/lib/diagnostics/readiness.ts](../../src/lib/diagnostics/readiness.ts) (hardwired CEFR: `EXAM_TARGET_LEVEL`, `READINESS_BANDS`).
- Writing grader — [src/lib/exercises/aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts) (4 fixed criteria on a 0-5 band, "Cambridge examiner" prompt, `WRITING_MAX_BAND = 20`).
- Selector exam list + per-exam genres — [src/components/PracticeSelectorForm.tsx](../../src/components/PracticeSelectorForm.tsx).

IELTS breaks two of these assumptions: it is **not CEFR-scored** (4 criteria averaged to a 0-9 band) and its Academic Task 1 is a **chart-description** task with no Cambridge analog. But IELTS Writing keeps the **same `writing_part1`/`writing_part2` part slugs** as Cambridge, so the rest of the pipeline (history, diagnostics, mistakes, persistence, review UI) reuses unchanged. The work is therefore: a one-time scale/registry abstraction, then IELTS as enum + table entries + a generalized grader + one new task type.

**Compiler-enforced completeness.** Widening `EXAM_CODES` turns `npx tsc --noEmit` red at every `Record<Exam>` map and exhaustive `switch` until IELTS is fully wired — the same pattern documented in CLAUDE.md for part-slug additions. `tsc` is the checklist for Phase B.

---

## Requirements

- **R1.** Cambridge exams (KET/PET/FCE/CAE/CPE) produce byte-identical generated output, readiness numbers, score reports, and writing grades after the Phase A refactor.
- **R2.** A scoring scale is a per-exam property; readiness, the score report, and the writing grader render the correct units (CEFR bands vs IELTS 0-9) without per-call-site `if (exam === …)` branching.
- **R3.** The exam registry declares which parts each exam supports; the practice selector and Settings only offer supported parts/exams.
- **R4.** Learners can generate and submit IELTS General Training Writing Task 1 (letter), Task 2 (essay), and IELTS Academic Task 2 (essay), graded on the IELTS 9-band writing descriptors (4 criteria, overall band to the nearest 0.5).
- **R5.** Learners can generate and submit IELTS Academic Writing Task 1 (chart description): a deterministic chart renders from generated data, and the grade reflects factual accuracy of the description against that data.
- **R6.** Old persisted Cambridge `writing_feedback` rows still parse and render after the grader generalization (no data loss, no error banner).
- **R7.** IELTS exemplars + a creation-time validation pass keep generated IELTS tasks authentic (per the project "don't ship a format you can't make authentic" rule).
- **R8.** No generated exercise content, options, passages, or AI feedback is wrapped in i18n `t()`; only chrome/labels are localized. New IELTS exam blurbs are added to all locale catalogs and `npm run i18n:check` passes.

---

## Key Technical Decisions

### KTD1 — Scoring scale is a registry property, not a per-exam branch

Introduce a `ScoringScale` discriminator (`"cefr" | "ielts_9band"`) on a per-exam registry entry. `readiness.ts` reads the scale to choose target descriptor + band labels; the writing grader reads it to choose the rubric + band range. CEFR stays the default and the existing CEFR exams keep identical output. Rationale: one extension point per concern instead of scattered `exam === "IELTS_A"` checks, and it is exactly the abstraction 6.7 (TOEFL 0-30) plugs into later.

### KTD2 — IELTS modeled as two exam codes (`IELTS_A`, `IELTS_GT`), not one exam with a variant field

The existing architecture is a **flat exam enum** where each exam = one set of specs. Academic and General Training differ in the Writing paper (and later Reading), so two codes fit the flat-enum pattern with zero new axis to thread through every `Record<Exam>`. They share Listening/Speaking, but those are out of scope here, so no duplication cost is paid in this plan. Rationale: smallest correct change against the existing pattern; reversible (a `variant` field can be introduced later if L/S sharing becomes painful).

### KTD3 — Writing grader generalized via a per-exam `WritingRubricSpec`

A rubric spec defines: ordered criteria (`id`, `label`, descriptor text), the band scale (`min`, `max`, `step`), and how the overall is computed (Cambridge = sum/20; IELTS = average to nearest 0.5 on 0-9). The grader prompt and the band parser become spec-driven. Cambridge's spec reproduces today's behavior exactly. Rationale: IELTS's 4 criteria (Task Achievement/Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy) do **not** map cleanly onto Cambridge's 4 (no Communicative Achievement; IELTS splits Language into two), so a forced reuse of the 4 fixed keys would mislabel criteria — unacceptable for an explainable jury project.

### KTD4 — `writing_feedback` band representation: additive generic `bands` map + back-compat preprocess

Generalize `writingFeedbackSchema` to carry a `bands: Record<criterionId, number>` map alongside the existing fields. New attempts populate `bands` from the rubric spec. A `z.preprocess` synthesizes `bands` from the legacy top-level keys (`content`/`communicativeAchievement`/`organisation`/`language`) when an old row lacks it, so persisted Cambridge rows parse and render unchanged (R6). This is the documented schema-extension gotcha (use `.default()`, handle the literal fallback objects in `placeholderFeedback` and the `history.ts` fallback). Rationale: a single representation that scales to any rubric, without a migration or a backfill.

### KTD5 — Charts: generate structured data → render a deterministic SVG (not a model-drawn image)

IELTS Academic Task 1 carries a new `chartSpec` (chart type, series, axis labels, title, units) on the `writing_part1` seed. The app renders an inline **SVG** chart from that data in [WritingBrief.tsx](../../src/components/exercises/WritingBrief.tsx). The grader receives the same structured data so it can judge whether the candidate's figures/trends are accurate. Rationale: known ground-truth values make the description **gradeable**; deterministic rendering needs no image model, no Storage bucket, and no `media-src` CSP/cache work. (Supersedes the breakdown doc's "reuse speaking image-gen" note — SVG-from-data is strictly cleaner here.)

### KTD6 — IELTS Writing reuses the `writing_part1`/`writing_part2` slugs

Only `exam` differs; no new `partSchema` slug. Diagnostics (`diagnosticSkillForPart`), mistakes, history, the persist path, and the writing review route all key off the slug and therefore work for IELTS unchanged. The only new schema axes are the exam enum (KTD2) and one new writing genre for charts (KTD5).

---

## High-Level Technical Design

### Registry as the single source of exam facts

```mermaid
flowchart TD
    REG["exam registry\nsrc/lib/exams/registry.ts\n{ scale, targetDescriptor, supportedParts, displayMeta }"]
    REG --> READ["readiness.ts\nscale-aware bands + target"]
    REG --> GRADE["aiWritingFeedback.ts\nrubric spec by scale"]
    REG --> SEL["PracticeSelectorForm + Settings\nsupportedParts gate"]
    REG --> PROMPT["prompts.ts\ndifficulty descriptor by exam"]
    REG --> PERSIST["persistAttempt\nscore/max from rubric spec"]
    SCALE{{"scale: cefr | ielts_9band"}}
    SCALE -.selects.-> READ
    SCALE -.selects.-> GRADE
```

For Cambridge exams the registry returns `scale: "cefr"`, `supportedParts: <all current parts>`, and the existing CEFR descriptors — so every consumer behaves identically (R1).

### IELTS Writing generate → grade flow (rubric-driven)

```mermaid
sequenceDiagram
    participant U as Learner
    participant Gen as generateExerciseAction
    participant Grade as gradeWriting
    participant Spec as WritingRubricSpec(exam)
    U->>Gen: pick IELTS_A / writing_part1 (chart)
    Gen->>Gen: buildPrompt (IELTS task framing + chartSpec contract)
    Gen-->>U: writing seed { genre, chartSpec, prompt }
    Note over U: app renders SVG chart from chartSpec
    U->>Grade: submit essay text
    Grade->>Spec: criteria + band range + chartSpec (for Task 1 accuracy)
    Spec-->>Grade: 4 IELTS criteria, 0-9 each
    Grade-->>U: bands{} + overall band (avg→0.5) + rewrites + model paras
```

---

## Output Structure

New files introduced by this plan (existing files modified are listed per unit):

```
src/lib/exams/
  registry.ts          # exam registry: scale, supportedParts, display metadata (Phase A)
src/lib/exercises/
  writingRubric.ts      # WritingRubricSpec per exam (Cambridge + IELTS) (Phase B)
src/lib/writing/
  ieltsExemplars.ts     # one gold exemplar per IELTS writing task (Phase B/C)
src/components/exercises/
  Chart.tsx             # deterministic SVG chart renderer from chartSpec (Phase C)
```

The registry may absorb the existing CEFR `Record<Exam>` tables or wrap them — the implementer picks the lighter refactor at execution time; the per-unit Files lists are authoritative.

---

## Implementation Units

### Phase A — Exam-family foundation (6.0)

### U1. Scoring-scale abstraction + exam registry (behavior-preserving)

**Goal.** Introduce the exam registry and the pluggable scoring scale; refactor `readiness.ts` and the score report to read scale/target from it. Cambridge output identical.
**Requirements.** R1, R2.
**Dependencies.** None.
**Files.**
- `src/lib/exams/registry.ts` (new) — per-exam entry `{ scale, targetDescriptor, supportedParts, displayMeta }`; Cambridge entries reproduce current values.
- `src/lib/diagnostics/readiness.ts` — `EXAM_TARGET_LEVEL` + `READINESS_BANDS` become scale-aware (CEFR labels for `cefr`; band labels for `ielts_9band`, unused until Phase B).
- `src/components/diagnostics/ScoreReport.tsx` — render units from the scale (still source-agnostic per Phase 2).
- `src/lib/exams/registry.test.ts` (new) — characterization.
**Approach.** Registry is the single lookup; keep the existing CEFR tables but key them through the registry (or move them in). No enum change yet. `overallReadiness`/`readinessFormula` math unchanged; only the **labels/target** become scale-driven.
**Execution note.** Characterization-first: snapshot `readinessFormula` + `bandForAccuracy` outputs for KET/PET/FCE/CAE/CPE across a range of accuracies before refactoring; assert identical after.
**Patterns to follow.** The `Record<Exam>` table style already in `readiness.ts`; the source-agnostic `ScoreReportSkill[]` props from Phase 2.
**Test scenarios.**
- Covers R1. For each Cambridge exam, `bandForAccuracy(exam, pct)` returns the same label string as before the refactor at pct ∈ {0, 44, 45, 59, 60, 74, 75, 100}.
- Covers R1. `readinessFormula` output is byte-identical for a fixed multi-skill input on FCE.
- Covers R2. A registry entry with `scale: "ielts_9band"` yields a band-style target label (e.g. "Band 7"), not a CEFR letter — proving the scale switch works before any IELTS exam exists.
**Verification.** Characterization snapshots pass unchanged; `npx tsc --noEmit` and `npm run build` green; diagnostics pages render identically for a Cambridge user.

### U2. Selector + Settings read the registry's exam list and supported parts

**Goal.** Drive the exam list and the per-exam part visibility from the registry instead of the hardcoded `EXAMS` array and the all-parts `PART_OPTIONS`. Cambridge unchanged.
**Requirements.** R1, R3.
**Dependencies.** U1.
**Files.**
- `src/components/PracticeSelectorForm.tsx` — build the exam cards + filter `PART_OPTIONS` by `registry[exam].supportedParts`.
- `src/components/SettingsForm.tsx` — target-exam options from the registry (currently keyed off `examSchema`/`EXAM_CODES`).
**Approach.** Cambridge `supportedParts` = the current full roster, so all parts show exactly as today (R1). The selector already filters writing genres per exam (`writingAllowedGenres`); this adds the same idea at the part level.
**Patterns to follow.** The existing `useMemo` part-option mapping in `PracticeSelectorForm`.
**Test scenarios.**
- Covers R1. For FCE, every part currently shown is still shown (no regression in the offered roster).
- Covers R3. A registry entry whose `supportedParts` is writing-only shows only the writing group — exercised fully in Phase B with IELTS.
**Verification.** Selecting any Cambridge exam shows the identical part set as before; `tsc` + build green.

---

### Phase B — IELTS Writing essays + GT letter (6.1)

### U3. Widen the exam enum to IELTS and fill every `Record<Exam>` table

**Goal.** Add `IELTS_A` + `IELTS_GT`; make the build green by filling all exam-keyed tables; IELTS writing generatable end-to-end (graded by Cambridge rubric until U4).
**Requirements.** R2, R3, R4 (partial).
**Dependencies.** U1, U2.
**Files.**
- `src/lib/exercises/types.ts` — `EXAM_CODES` gains `IELTS_A`, `IELTS_GT`.
- `src/lib/exercises/writing.ts` — IELTS entries in `WRITING_PART1_GENRE_BY_LEVEL`, `WRITING_PART2_GENRES_BY_LEVEL`, `WRITING_WORD_RANGE`, `WRITING_EXAM_SPECS`, `WRITING_LEVEL_RUBRIC` (real IELTS task framing + word ranges: ~150 words Task 1, ~250 Task 2).
- `src/lib/diagnostics/readiness.ts` — `SKILL_WEIGHTS` + scale = `ielts_9band`, target = a band descriptor.
- `src/lib/gemini/prompts.ts` — IELTS difficulty/target descriptors (band-targeted, not CEFR letter).
- `src/lib/exams/registry.ts` — IELTS entries; `supportedParts` = `writing_part1`/`writing_part2` only (IELTS_A part1 lands in Phase C; gate it writing_part2-only until then).
- `src/lib/mock/papers.ts` — keep IELTS out of the official mock templates for now (declare unsupported, or guard) so a "full IELTS mock" can't assemble Cambridge-shaped papers.
**Approach.** `schemaByPart`'s `examEnum` derives from `EXAM_CODES`, so the Gemini JSON contract widens for free. IELTS Academic Task 2 + GT Task 1/2 are essay/letter genres that already exist in the genre enum (`essay`, `letter`) — no new genre yet. Drive every site that `tsc` flags red.
**Patterns to follow.** The documented "add one enum value → fill every `Record` → `tsc` green" vertical-slice pattern (CLAUDE.md, listening/speaking parts).
**Test scenarios.**
- Covers R4. `generateExerciseAction("IELTS_GT", "writing_part1")` returns a seed that `exerciseSchema.parse` accepts with `genre: "letter"` and an IELTS word range.
- Covers R4. `generateExerciseAction("IELTS_A", "writing_part2")` parses with `genre: "essay"`.
- Edge: selecting IELTS_A in the selector offers only `writing_part2` (part1 gated until Phase C); IELTS_GT offers both writing parts; neither offers reading/listening/speaking.
- Error: requesting a non-supported part for an IELTS exam is rejected/῾not offered (no Cambridge-shaped content generated under an IELTS label).
**Verification.** `tsc` green (all maps filled); IELTS writing generates and parses; Cambridge unaffected.

### U4. Generalize the writing grader to a per-exam rubric spec (0-5 Cambridge / 0-9 IELTS)

**Goal.** Make grading scale-driven; IELTS scored on its 4 criteria at 0-9 with overall to nearest 0.5; Cambridge identical; old rows still parse (R6).
**Requirements.** R2, R4, R6.
**Dependencies.** U3.
**Files.**
- `src/lib/exercises/writingRubric.ts` (new) — `WritingRubricSpec` per scale (Cambridge 4×0-5 sum/20; IELTS 4 criteria 0-9 avg→0.5).
- `src/lib/exercises/aiWritingFeedback.ts` — prompt + band parser + `writingFeedbackSchema` driven by the spec; add `bands: Record<criterionId, number>` (KTD4) with a back-compat `z.preprocess`; `writingTotalBand`/`WRITING_MAX_BAND` become scale-aware (IELTS overall band + max 9).
- `src/components/exercises/WritingFeedbackPanel.tsx` — render criterion labels + scale from the spec instead of the four hardcoded headings.
- `src/actions/history.ts` — the literal fallback feedback object gains `bands` (tsc will flag it).
- `src/lib/exercises/persistAttempt.ts` — score/max for a writing attempt comes from the rubric spec (Cambridge sum/20; IELTS band/9).
- `src/lib/exercises/aiWritingFeedback.test.ts` (new).
**Approach.** The Cambridge spec reproduces the current prompt verbatim. The IELTS spec swaps "Cambridge examiner" → "IELTS examiner", the four criteria, and the 0-9 descriptors. `bands` is the single representation; legacy named keys are retained for Cambridge and synthesized into `bands` on read for old rows.
**Execution note.** Characterization-first on the back-compat path: snapshot-parse a real stored Cambridge `writing_feedback` JSON before the change; assert it still parses and renders identically after.
**Patterns to follow.** The existing tolerant `bandScore` preprocess; the `.default()` schema-extension pattern (CLAUDE.md, Phase 1 `WritingFeedback`/`SpeakingFeedback`).
**Test scenarios.**
- Covers R4. An IELTS essay grade returns 4 IELTS-labeled criteria each 0-9 and an overall band that is the average rounded to the nearest 0.5.
- Covers R1/R6. A Cambridge essay grade returns the same 4 criteria 0-5 and total/20 as before.
- Covers R6. A persisted pre-change Cambridge feedback row (legacy keys, no `bands`) parses and renders without the "marker unavailable" banner.
- Edge: a model returning a half-band ("6.5") for an IELTS criterion is clamped/rounded into the 0-9 integer-per-criterion contract (overall keeps the 0.5).
- Error: a non-numeric band still fails parse and degrades to the placeholder (existing behavior preserved).
**Verification.** Cambridge grades + stored rows unchanged; IELTS grades render on the 9-band scale; diagnostics show IELTS writing as band/9.

### U5. IELTS writing authenticity — exemplars, prompt tuning, shape validation

**Goal.** Make generated IELTS GT letter + essays authentic; add the creation-time validation appropriate to writing.
**Requirements.** R4, R7.
**Dependencies.** U3, U4.
**Files.**
- `src/lib/writing/ieltsExemplars.ts` (new) — one real gold exemplar per IELTS writing task (GT Task 1 letter, GT Task 2 essay, Academic Task 2 essay), sourced like the existing speaking exemplars (Firecrawl scrape of public IELTS practice tasks).
- `src/lib/gemini/prompts.ts` — IELTS writing branch appends the exemplar block ("copy the FORMAT, write a new task") and IELTS task conventions.
- `src/lib/exercises/generate.ts` — `validatePartShape` writing checks extended for IELTS word ranges / required task framing.
**Approach.** Mirror the speaking-exemplar pattern (`src/lib/speaking/exemplars.ts`). Writing has no answer key, so "key-check" here is task-coverage + word-range validation, not an answer audit.
**Patterns to follow.** `speakingExemplarBlock` injection in `buildPrompt`; the Firecrawl scrape pattern (CLAUDE.md, gold exemplars).
**Test scenarios.**
- Covers R4. Generated IELTS GT Task 1 reads as a letter (greeting/sign-off appropriate to the prompt's formality), within the IELTS word range.
- Covers R7. The exemplar block is present in the IELTS writing prompt and instructs a new-topic generation, not a copy.
- Edge: a generation under the IELTS minimum word range triggers the first-attempt retry (reuse the existing retry loop), then accepts rather than hard-failing.
**Verification.** Spot-checked IELTS writing tasks look authentic; validation rejects malformed shapes; generation stays within the timeout budget.

### U6. Surface IELTS in the selector, Settings, and i18n catalogs

**Goal.** Expose IELTS_A/IELTS_GT to learners with correct labels and localized chrome.
**Requirements.** R3, R8.
**Dependencies.** U3.
**Files.**
- `src/components/PracticeSelectorForm.tsx` — IELTS exam cards (title/subtitle/blurb) from the registry; writing-only parts via U2's gate.
- `src/components/SettingsForm.tsx` — IELTS target-exam options.
- `messages/en/practice.json` + `messages/ro|es|fr/practice.json` — IELTS exam blurb keys (chrome only; R8).
- `scripts/check-i18n-parity.mjs` is the guard (no edit; run it).
**Approach.** IELTS product names (IELTS Academic / General Training) are proper nouns and stay untranslated (same rule as the Cambridge subtitles); only the descriptive blurb is localized.
**Test scenarios.**
- Covers R3. The selector lists IELTS Academic + IELTS General Training and, when selected, shows only the writing group.
- Covers R8. `npm run i18n:check` passes (all four catalogs have the new keys).
- Edge: a profile with `targetExam: "IELTS_A"` saves and reloads (schema already accepts it via `examSchema`).
**Verification.** Manual: pick IELTS in the selector and Settings; i18n parity green.

---

### Phase C — IELTS Academic Task 1: charts (6.2)

### U7. Chart data model + chart genre

**Goal.** Add the `chart_description` genre and an optional `chartSpec` to the `writing_part1` seed; enable IELTS_A `writing_part1`.
**Requirements.** R5.
**Dependencies.** U3.
**Files.**
- `src/lib/exercises/types.ts` — add `chart_description` to the writing genre enum; add optional `chartSpec` to `writingPart1Zod` (chart type ∈ {bar, line, pie, table, process}; `series`/`categories`/`title`/`axisLabels`/`units`).
- `src/lib/exercises/writing.ts` — `chart_description` in `WRITING_GENRES`, label, genre hint; IELTS_A `writing_part1` spec; IELTS_A `supportedParts` gains `writing_part1`.
- `src/lib/gemini/schemas.ts` — `chart_description` in the JSON genre list; `chartSpec` object in the writing JSON contract.
- `src/lib/exams/registry.ts` — IELTS_A now supports both writing parts.
**Approach.** `chartSpec` is optional on the shared `writing_part1` Zod, so non-chart writing parts ignore it. Keep the chart-type set small and renderable.
**Test scenarios.**
- Covers R5. A `writing_part1` seed with a valid `chartSpec` parses; one without it (all Cambridge + IELTS GT) still parses (optional field).
- Edge: a `chartSpec` with mismatched series/label lengths is rejected by `validatePartShape` (U8).
**Verification.** Schema accepts chart and non-chart writing parts; `tsc` green.

### U8. Chart task generation + grounded-data validation

**Goal.** Generate IELTS_A Task 1: a coherent `chartSpec` + the task prompt, with internal-consistency validation.
**Requirements.** R5, R7.
**Dependencies.** U7.
**Files.**
- `src/lib/gemini/prompts.ts` — IELTS_A `writing_part1` branch: instruct the model to emit structured chart data + a "describe the chart" prompt (~150 words, overview + key features).
- `src/lib/exercises/generate.ts` — `normalizeGeneratedPayload` + `validatePartShape` for `chartSpec` (series/label lengths match; numeric values present; ≥1 describable trend).
- `src/lib/writing/ieltsExemplars.ts` — Academic Task 1 exemplar (text form; the chart described as data).
**Approach.** Data-first generation (KTD5): the model never "draws" — it returns numbers + labels. Validation guarantees the chart is renderable and the description has ground truth to be graded against.
**Test scenarios.**
- Covers R5. Generated IELTS_A Task 1 yields a `chartSpec` whose series/category counts are consistent and whose values render a non-degenerate chart.
- Covers R7. The Task 1 exemplar is injected; the generated prompt asks for an overview + key features (IELTS Task 1 convention), not an opinion essay.
- Error: an inconsistent `chartSpec` (e.g. 4 categories, 3 values) fails validation and triggers regeneration.
**Verification.** Repeated generations produce renderable, internally consistent charts; malformed specs are caught.

### U9. SVG chart renderer + IELTS Task 1 grading

**Goal.** Render the chart deterministically in the task UI; grade the description against the chart data on the IELTS Task 1 descriptors.
**Requirements.** R5.
**Dependencies.** U7, U8, U4.
**Files.**
- `src/components/exercises/Chart.tsx` (new) — pure SVG render from `chartSpec` (bar/line/pie/table/process); no chart library, no `"use client"` unless interaction is needed.
- `src/components/exercises/WritingBrief.tsx` — render `<Chart>` when `chartSpec` is present (alongside the existing prompt/source-text/picture-prompt rendering).
- `src/lib/exercises/aiWritingFeedback.ts` — when grading IELTS_A Task 1, pass the `chartSpec` into the prompt so the examiner can flag inaccurate figures/trends; use the Task 1 rubric variant (Task Achievement for Task 1 = data coverage + accuracy + overview).
- `src/components/exercises/Chart.test.tsx` (new).
**Approach.** The renderer is deterministic and printable (reuses cleanly in the Phase-5 PDF path later). The grader gains the chart data as ground truth — the single thing that makes a chart-description gradeable.
**Patterns to follow.** The Phase-2 hand-rolled inline SVG (progress chart) — no chart dependency is installed; follow that precedent.
**Test scenarios.**
- Covers R5. A bar `chartSpec` renders bars proportional to values with correct axis/category labels; a table spec renders a table; a line spec renders a polyline.
- Covers R5. Grading an IELTS_A Task 1 response that misstates a figure ("sales doubled" when the data shows +10%) is reflected in lower Task Achievement, with the note quoting the inaccuracy.
- Edge: a `chartSpec` with one category / a flat series renders without crashing.
- Integration: a full IELTS_A Task 1 attempt (generate → render → submit → grade → review) persists and shows in diagnostics as a writing/9 score.
**Verification.** Charts render for all supported types; the grade reflects factual accuracy; the attempt round-trips through history + diagnostics.

---

## Scope Boundaries

### In scope
- The scale/registry abstraction (Cambridge behavior-preserving).
- IELTS Academic + General Training **Writing** only: GT Task 1 (letter) + Task 2 (essay), Academic Task 1 (chart) + Task 2 (essay).
- IELTS 9-band writing grading, exemplars, validation, selector/Settings/i18n surfacing.

### Deferred to Follow-Up Work (later Phase 6 sub-phases)
- IELTS Reading + Listening (6.3) and Speaking (6.4) — new part formats + raw-score→band conversion.
- Full IELTS timed **mock** (paper-anatomy generalization in `papers.ts` beyond the writing-only gate).
- Spanish DELE (6.5), French DELF (6.6), TOEFL integrated task + 0-30 scale (6.7).
- A generalized multi-exam bake-off harness (today `active/cambridge-bakeoff/` is Cambridge-only); this plan adds IELTS exemplars inline rather than building the harness.

### Out of scope (non-goals)
- No new `partSchema` slug (IELTS Writing reuses `writing_part1`/`writing_part2`).
- No database migration (writing feedback generalization is additive JSONB; `targetExam` is a free-text column).
- No chart **image** generation or Storage bucket (charts are data + SVG).

---

## Risks & Mitigations

- **Phase A refactor silently changes Cambridge output.** Mitigation: characterization-first (U1/U4 snapshot tests); `npm run build` + a manual diagnostics/grade check on a Cambridge user before Phase B.
- **Old `writing_feedback` rows break after the grader generalization (R6).** Mitigation: KTD4 back-compat preprocess + a parse test on a real stored row (U4); the `accepted:false` banner is the canary if it regresses.
- **`tsc` red sprawl when widening the enum (U3).** Mitigation: this is expected and is the checklist — fill every flagged `Record<Exam>`/`switch`; don't push until green (the documented "green local build with an uncommitted fix still fails on Vercel" lesson — confirm `git status` clean).
- **IELTS authenticity (R7).** Mitigation: gold exemplars + validation per task; spot-check generations; this is the project's standing "don't ship a format you can't make authentic" rule.
- **9-band overall rounding ambiguity.** Mitigation: KTD3 fixes the rule (average of 4 criteria, round to nearest 0.5) and surfaces it in the rubric spec, not scattered.

---

## System-Wide Impact

- **Diagnostics/readiness** gain a second scoring scale; ensure mixed-exam histories (a user who did FCE and IELTS) render each on its own scale (the score report is per-attempt/per-skill, so this is natural).
- **persistAttempt** now computes writing score/max from the rubric spec — verify Cambridge attempts still store (sum, 20).
- **i18n**: new chrome keys only; generated IELTS content stays English (R8).
- **No production migration**; the single shared Supabase DB is untouched. Preview deploy is the verification surface (test login `test@nexuswork.app` / `NexusDemo2026!`).

---

## Open Questions (execution-time)

- Exact IELTS band descriptor wording for the grader prompt — resolve from official public IELTS Writing band descriptors during U4 (not a structural question).
- Whether `chartSpec` needs a `process` (flow-diagram) renderer in v1 or can defer to bar/line/pie/table — decide in U7 by what the exemplar/generation actually produces; process diagrams are the rarest Task 1 type and can be a fast-follow.
- Whether to fold the CEFR `Record<Exam>` tables into `registry.ts` or wrap them — implementer's call in U1 based on which refactor is smaller and lower-risk.
