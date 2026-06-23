---
title: "feat: TOEFL iBT exam (the rest of Phase 6)"
type: feat
status: completed
date: 2026-06-23
origin: docs/phase-6.md (sub-phase 6.7)
depth: deep
---

# feat: TOEFL iBT exam — the rest of Phase 6

## Summary

Phase 6 (exam/language expansion) is complete through 6.6 — IELTS, Spanish DELE, and French DELF all ship across reading/listening/writing/speaking. The only remaining sub-phase is **6.7 — TOEFL iBT**, and the agreed scope is the **full four-section exam** (matching the complete coverage IELTS/DELE/DELF each got), not just the integrated task the breakdown doc named.

TOEFL is the architecturally hardest remaining exam for two reasons that no prior exam exercised:

1. **A third scoring scale.** Sections are scored **0–30** (total 0–120), so the pluggable `ScoringScale` abstraction (`cefr | ielts_9band`) gains a `toefl_30` member with its own transparent raw-%→score relabel — the exact pattern `ieltsBands.ts` already proves.
2. **The integrated task** — read a passage **+** listen to a lecture **+** write/speak a synthesis. The passage and lecture must be generated as an *interrelated pair* (the lecture challenges/supports the reading), and the exercise carries an audio sub-component while being **writing/speaking-graded**. This is a genuinely new exercise shape that touches the listening-audio pipeline and the writing/speaking grading path at once.

Everything else reuses proven seams: the `LANGUAGE_PROFILES`/registry (TOEFL is English, so en-US voices are the only new locale wrinkle), the Azure audio pipeline + `SequencePlayer`, the source-agnostic `ScoreReport`, the per-exam `WritingRubricSpec`/`SpeakingRubricSpec`, and the documented slug-vertical-slice + KTD8 prefix-gate checklist. TOEFL adds **6 new task slugs**, a new scale, one new exam code, and — uniquely — a generalized writing-slug helper and a generalized integrated-audio warm path.

The work is sized **Deep** and **phased (A–E)** so it is resumable across sessions, exactly like the IELTS R/L/S and DELE builds.

---

## Problem Frame

The engine is language-agnostic in spirit but was Cambridge-coupled in code; Phases 6.0–6.6 turned that into an exam registry with a pluggable scale and per-exam task slugs. TOEFL is the last consumer, and it stresses two axes the CEFR exams (DELE/DELF) and even IELTS did not:

- **CEFR exams** (KET…CPE, DELE, DELF) slot into the existing readiness bands unchanged.
- **IELTS** introduced the 9-band scale and proved the scale abstraction — but every IELTS section is still a single homogeneous task type, and IELTS has no multi-source task.
- **TOEFL** needs the 0–30 scale **and** the integrated read+listen+respond task, which is the first exercise to bundle a reading passage, synthesized audio, and a productive (writing/speaking) response into one graded unit.

A TOEFL that shipped *only* the integrated task (the breakdown doc's literal 6.7) would be an incomplete exam next to the others in the selector and diagnostics. The user chose full four-section coverage: Reading, Listening, Writing (Academic Discussion + Integrated), Speaking (Independent + Integrated).

**Non-goals / project rules carried in:** don't ship a format you can't make authentic (gold exemplar + key-check per new part); never invent Supabase columns (TOEFL adds no columns — feedback is JSONB, scores ride `history.score`/`max_score`); `tsc` is the completeness checker for `Record<Exam>`/`Record<PartId>`/exhaustive switches, but **NOT** for the string-prefix gates and `ReadonlySet` membership (the KTD8 silent-failure surface) — those are audited by grep.

---

## Requirements

- **R1 — Behavior preservation.** The 11 existing exams (KET, PET, FCE, CAE, CPE, IELTS_A, IELTS_GT, DELE_B1/B2, DELF_B1/B2) must generate identical output, show identical readiness numbers/labels, and route identically after the foundation refactor. The new axes default to the current English/CEFR/Cambridge values.
- **R2 — Pluggable 0–30 scale.** Add `toefl_30` to `ScoringScale`; readiness renders section scores out of 30 and an overall out of 120, via a transparent reproducible relabel (no AI, no "predicted official score").
- **R3 — Four sections.** TOEFL offers Reading (MCQ over an academic passage), Listening (MCQ over a lecture/conversation), Writing (Academic Discussion + Integrated), Speaking (Independent + Integrated). All four appear in the selector, persist to `history`, and aggregate in diagnostics.
- **R4 — The integrated task.** A `toefl_writing_integrated` and `toefl_speaking_integrated` exercise each bundle a reading passage + a synthesized audio lecture + a productive response. The passage and lecture are generated as an interrelated pair; the grader is fed both sources plus their known relationship.
- **R5 — American-English audio.** TOEFL listening/speaking synthesize with en-US voices; STT/pronunciation assess against en-US (the three Azure language seams generalized by the DELE code-review).
- **R6 — Authenticity rigor.** Each new part ships a gold exemplar injected into the generation prompt + a creation-time key-check (model examiner for the objective tasks; inline generator guards for the integrated tasks).
- **R7 — No exercise/AI content wrapped in `t()`.** TOEFL passages, questions, options, transcripts, prompts, and model answers stay verbatim English; only chrome (part names, headings, rubric labels, lab controls) is localized, with key-parity across en/ro/es/fr.
- **R8 — Migrations are additive and live-applied.** `history_exam_check` + `profiles_target_exam_check` admit `TOEFL`; `history_part_check` admits all 6 `toefl_*` slugs — applied via Supabase MCP and verified live (`pg_get_constraintdef`) before any TOEFL attempt persists, or every submit fails the INSERT after the AI grade (the documented IELTS-class bug).

---

## Key Technical Decisions

### KTD1 — `toefl_30` is a third scale member, mirroring `ielts_9band` exactly
Add `"toefl_30"` to `ScoringScale` in [src/lib/exams/registry.ts](src/lib/exams/registry.ts). Create [src/lib/exercises/toeflScores.ts](src/lib/exercises/toeflScores.ts) — the twin of [src/lib/exercises/ieltsBands.ts](src/lib/exercises/ieltsBands.ts): a stepped, monotonic `toeflSectionForPercent(pct) → 0..30` table (clamped), reproducible with no AI. In [src/lib/diagnostics/readiness.ts](src/lib/diagnostics/readiness.ts), `bandForAccuracy` gains a `toefl_30` branch (`"Strong · ~24/30"`); `skillBandLabel` (KTD9 from the IELTS plan) gains the same band-scored handling for writing/speaking — they store an absolute holistic band on their own small scale and must surface a section/30 estimate (`Math.round(accuracyPct/100 × 30)`), never a re-relabel. CEFR + IELTS labels are untouched (any scale that is neither `ielts_9band` nor `toefl_30` falls through unchanged).

### KTD2 — TOEFL Writing scores holistic 0–5; Speaking holistic 0–4; both reuse the rubric-spec seam
ETS rates each writing task 0–5 and each speaking task 0–4 (analytical sub-scores), then scales to the 30-point section. Model this on the existing per-exam rubric specs: add `TOEFL_WRITING` to [src/lib/exercises/writingRubric.ts](src/lib/exercises/writingRubric.ts) (criteria *Development / Organization / Language Use*, `scaleMax: 5`) and `TOEFL_SPEAKING` to [src/lib/exercises/speakingRubric.ts](src/lib/exercises/speakingRubric.ts) (criteria *Delivery / Language Use / Topic Development* + the `audio` Pronunciation criterion, `scaleMax: 4`). Both need a new `overall: "average"` mode (whole-number average) added to the `overall` union in both spec types — `average_half` would inject IELTS half-points TOEFL never uses. The stored `history.score` is the holistic average with `max_score` = `scaleMax`; KTD1's `skillBandLabel` maps that ratio to /30. Back-compat is automatic (the `bands` map + `z.preprocess` already lift old Cambridge/IELTS rows).

### KTD3 — Dedicated `toefl_writing_*` slugs + a new `isWritingSlug` helper (not reuse of `writing_part1/2`)
IELTS/DELE/DELF reused `writing_part1/part2` for their essays. TOEFL cannot: the **integrated** writing task carries a lecture (audio), so it must be its own slug regardless. Once one new writing slug exists, the writing path's `part.startsWith("writing_")` gates (in `diagnosticSkillForPart`, `isWritingPart`, `submitWritingAction`'s accepted types, and the `/dashboard/writing/[id]` review-route gate) silently misroute it — `toefl_writing_integrated` is neither `writing_` nor a reading/listening/speaking slug, so `diagnosticSkillForPart` would classify it as **reading** (the exact KTD8 silent-failure class). So add `isWritingSlug(slug)` to [src/lib/exams/slugs.ts](src/lib/exams/slugs.ts) (covering `writing_part*` + `toefl_writing_*`) and swap every `startsWith("writing_")` gate to it — behavior-preserving for the existing writing parts. Given that work is forced, the **Academic Discussion** task is *also* a dedicated slug (`toefl_writing_discussion`) for authentic TOEFL surface conventions, consistent with the dedicated-slug direction taken for DELE/DELF reading/listening/speaking. Net new writing slugs: `toefl_writing_discussion`, `toefl_writing_integrated`.

### KTD4 — The integrated task is writing/speaking-graded with a listening sub-component; it is NOT a listening slug
`toefl_writing_integrated`/`toefl_speaking_integrated` must **not** be classified by `isListeningSlug` — if they were, `diagnosticSkillForPart` would aggregate them as listening (wrong: they are writing/speaking). The lecture audio is a sub-component. Centralize lecture extraction by adding the two integrated cases to `listeningSegments` in [src/lib/listening/audioKeys.ts](src/lib/listening/audioKeys.ts) (it has a `default: []`, so this is additive), and warm the audio via a **generalized integrated-audio action** that calls `listeningSegments(exercise)` directly rather than being gated on `isListeningExercise`. The client reuses `SequencePlayer`. Define a shared **integrated source bundle** sub-schema (`passage: string` + lecture `speakers`/`lines`) reused by both the writing and speaking integrated slugs so the generation, audio, and grading logic is written once.

### KTD5 — The integrated passage + lecture are generated as one interrelated pair
The integrated task only works if the lecture genuinely relates to the reading (the canonical TOEFL relationship is *the lecture casts doubt on each of the reading's three points*). Generate them in **one** model call that emits the passage, the lecture transcript, and an explicit `relationship` per point (challenges/supports/extends) — the chart-spec precedent (KTD: generate structured data so ground truth is known). The grader is fed the passage, the lecture transcript, **and** the stated relationship, so it marks the synthesis on whether the candidate accurately reported how the lecture relates to the reading — not on a guess. This relationship metadata is internal grounding (not shown to the candidate).

### KTD6 — TOEFL Speaking is single-turn (prepared monologue), reusing the cue-card pacing pattern, not the conversation loop
Unlike Cambridge/IELTS/DELE/DELF speaking (which converse), **every** TOEFL speaking task is a single prepared response (~15s prep, ~45–60s answer). Reuse the deterministic single-long-turn `planTurn` pattern already used by `ielts_speaking_part2`/`dele_speaking_monologo` (no examiner back-and-forth; one response then close), with the VAD `maxTurnMs` raised for the long answer. The Independent task shows a prompt; the Integrated task shows the source bundle (passage + lecture) before recording. Both are graded by the speaking grader on the `TOEFL_SPEAKING` rubric.

### KTD7 — TOEFL is a single exam code `TOEFL`, en-US, its own selector family
One code (no Academic/GT variant). Registry entry: `scale: "toefl_30"`, `targetDescriptor: "Score 24"`, `language` omitted (⇒ `en`, so `LANGUAGE_PROFILES.en` keeps every English seam unchanged), `voiceLocale: "en-US"`, `family: "toefl"` (its own selector group, like DELE/DELF). en-US voice pools are added to `POOLS_BY_LOCALE` in [src/lib/listening/voices.ts](src/lib/listening/voices.ts) and the en-US roster path in [src/lib/azure/voiceCatalog.ts](src/lib/azure/voiceCatalog.ts) (the DELE/DELF locale-parameterization already supports this).

### KTD8 — Audit the prefix gates and `ReadonlySet`s by grep after adding slugs (tsc will NOT flag them)
After widening `partSchema`/`exerciseSchema`, grep every `startsWith("listening`/`startsWith("speaking`/`startsWith("writing`/`startsWith("reading` and every `ReadonlySet<Exercise["type"]>` (the `TEXT_EXPLAINABLE`/`LISTENING_EXPLAINABLE` Sets in `aiExplain`, the print/worksheet route, the mock `reviewHref`). The new `toefl_*` slugs fail all of these unless `slugs.ts` helpers are extended and the call sites use them. This is the durable Phase-6 lesson; it is the primary non-tsc audit list for every unit below.

### KTD9 — One migration, pre-admitting everything, applied + verified live
A single early migration widens `history_exam_check` + `profiles_target_exam_check` to admit `TOEFL` and `history_part_check` to admit all 6 `toefl_*` slugs at once (DELE precedent). Read the **live** constraint via Supabase MCP `execute_sql` on `pg_constraint` first (committed `.sql` files drift from the timestamp-versioned live migrations), apply via `apply_migration`, and confirm with `pg_get_constraintdef` before Phase B persists anything.

---

## High-Level Technical Design

### Scale plug (KTD1–KTD2)

| Scale | Section unit | Overall | Raw-scored skills relabel | Band-scored skills (writing/speaking) |
|---|---|---|---|---|
| `cefr` | CEFR letter | — | `bandForAccuracy` → "Strong B2" | same label |
| `ielts_9band` | 0–9 band | avg of sections | `ieltsBandForPercent` (stepped %→band) | stored band surfaced directly (KTD9 of IELTS plan) |
| `toefl_30` (new) | 0–30 section | sum → /120 | `toeflSectionForPercent` (stepped %→/30) | `Math.round(pct/100 × 30)` from stored holistic 0–5 / 0–4 |

### The integrated task (KTD4–KTD5) — the one genuinely new flow

```mermaid
flowchart TD
  G["generateExerciseAction(TOEFL, toefl_writing_integrated)"] --> P["one model call:\npassage + lecture transcript + per-point relationship"]
  P --> EX["Exercise JSONB\n{ passage, lecture:{speakers,lines}, relationship, prompt, wordRange }"]
  EX --> WARM["ensureIntegratedAudioAction\n(listeningSegments → audio cache → en-US TTS)"]
  WARM --> CDN["Supabase Storage CDN (content-hash)"]
  EX --> UI["IntegratedTask renderer:\npassage pane + SequencePlayer(lecture) + writing box"]
  CDN --> UI
  UI -->|submit| SUB["submitWritingAction (isWritingSlug)"]
  SUB --> GR["gradeWriting fed BOTH sources + relationship\n→ TOEFL_WRITING rubric (0-5)"]
  GR --> H["history row (score 0-5, max 5)"]
  H --> D["diagnostics: skillBandLabel → /30 (KTD1)"]
```

The **speaking** integrated task reuses the same source bundle + warm path, then routes through the single-turn speaking flow (KTD6) and `gradeSpeaking` on the `TOEFL_SPEAKING` rubric instead of the writing path.

### Phase dependency graph

```mermaid
flowchart LR
  A["Phase A\nU1 scale · U2 exam code + Record sweep + en-US + migration"] --> B["Phase B\nU3 reading · U4 listening"]
  A --> C["Phase C\nU5 writing rubric + isWritingSlug + discussion · U6 integrated writing"]
  A --> D["Phase D\nU7 speaking rubric + independent · U8 integrated speaking"]
  C --> D
  B --> E["Phase E\nU9 exemplars + key-check + i18n"]
  C --> E
  D --> E
```

---

## Output Structure (new files)

```
src/lib/exercises/toeflScores.ts          # 0-30 stepped relabel (twin of ieltsBands.ts)
src/lib/exercises/toeflExemplars.ts        # gold exemplar per new part (Phase E)
src/lib/exercises/integratedSource.ts      # shared passage+lecture bundle helpers (KTD4)
src/actions/integratedAudio.ts             # generalized integrated-audio warm action (or fold into listening.ts)
src/components/exercises/IntegratedWriting.tsx   # passage pane + lecture player + writing box
src/components/exercises/IntegratedSpeaking.tsx  # source bundle + single-response recorder
src/components/exercises/ToeflSpeakingIndependent.tsx  # prompt + single-response recorder (may reuse a shared recorder)
supabase/migrations/00NN_widen_checks_toefl.sql  # exam-check + part-check widen (KTD9)
```

Most new TOEFL reading/listening slices add **no** new component — they make the existing `ReadingMultipleChoice` / `IeltsListeningChoice` renderers `partIdByType`-aware (the U3a reading-renderer trick) so one component serves the English and the TOEFL slug.

---

## Implementation Units

> Per the vertical-slice rule: adding a slug to `partSchema`/`exerciseSchema` turns `tsc` red at every `Record<PartId>`/`Record<Exercise["type"]>` and exhaustive `switch` until that slug is fully wired. `tsc` is the per-unit completeness checker. There is **no test runner** in this repo — every "test scenario" below is a `tsc`/`npm run build`/`npm run i18n:check` gate, a characterization check, a live Supabase-MCP constraint check, or a throwaway OpenRouter/Azure probe (the established Phase-6 verification pattern).

### Phase A — Foundation & scale (ships nothing user-visible)

### U1. Add the `toefl_30` scoring scale + relabel module

**Goal.** Make the readiness layer able to express 0–30 section scores, with no exam using it yet.
**Requirements.** R2.
**Dependencies.** None.
**Files.**
- `src/lib/exercises/toeflScores.ts` (new)
- `src/lib/exams/registry.ts` (`ScoringScale` union += `"toefl_30"`)
- `src/lib/diagnostics/readiness.ts` (`bandForAccuracy` + `skillBandLabel` branches)
**Approach.** Mirror `ieltsBands.ts`: a descending `{ minPct, score }` table → `toeflSectionForPercent(pct): number` clamped to [0, 30]; a `roundToSection` if needed. `bandForAccuracy`: when `scale === "toefl_30"` return `` `${word} · ~${estimate}/30` ``. `skillBandLabel`: when `scale === "toefl_30"` and skill is writing/speaking, return the section/30 estimate from the stored band ratio (KTD1) — do not relabel the stored holistic band twice.
**Patterns to follow.** `ieltsBands.ts`; the existing `ielts_9band` branches in `readiness.ts`.
**Test scenarios.**
- `tsc` is red until the `bandForAccuracy`/`skillBandLabel` scale handling is exhaustive (or the default branch covers it); green after.
- Characterization: a throwaway script prints `bandForAccuracy` + `skillBandLabel` for FCE (cefr) and IELTS_A (ielts_9band) at 40/60/80% before and after — identical (Covers R1).
- `toeflSectionForPercent` is monotonic and clamps: 0%→low bound, 100%→30, midpoints step (spot 3 values).

### U2. Add the `TOEFL` exam code, registry entry, en-US voices, and the `Record<Exam>` sweep + migration

**Goal.** TOEFL exists as a selectable-but-empty exam; all per-exam tables carry a TOEFL entry; the DB admits TOEFL. The 11 existing exams are untouched.
**Requirements.** R1, R2, R3 (foundation), R5 (en-US pools), R8.
**Dependencies.** U1.
**Files.**
- `src/lib/exercises/types.ts` (`EXAM_CODES += "TOEFL"`)
- `src/lib/exams/registry.ts` (`EXAM_REGISTRY.TOEFL` — scale `toefl_30`, `targetDescriptor "Score 24"`, `voiceLocale "en-US"`, `family "toefl"`, `supportedParts: []` initially, `display`)
- `src/lib/diagnostics/readiness.ts` (`SKILL_WEIGHTS.TOEFL = EQUAL_WEIGHTS`)
- `src/lib/exercises/writing.ts` (`WRITING_EXAM_SPECS`, `WRITING_WORD_RANGE`, genre maps, `WRITING_LEVEL_RUBRIC` — TOEFL entries)
- `src/lib/gemini/prompts.ts` (the `switch (exam)` for difficulty/`calibration`/`readingWordTarget`/`keyWordLimit` — **inferred-return switches, NOT tsc-flagged; add TOEFL cases by hand**)
- `src/lib/exercises/aiExplain.ts` (`levelConfig` switch)
- `src/lib/mock/papers.ts` (TOEFL roster entry — may stay minimal until later phases; gate so an empty roster does not crash)
- `src/lib/listening/voices.ts` (`POOLS_BY_LOCALE` += en-US fallback pools)
- `src/lib/azure/voiceCatalog.ts` (en-US roster path — verify the live en-US voice list)
- `supabase/migrations/00NN_widen_checks_toefl.sql` (new — KTD9)
- i18n: `messages/<locale>/practice.json` (`exams.toefl.blurb`, family label `familyToefl`) in en/ro/es/fr
**Approach.** Widening `EXAM_CODES` turns `tsc` red at every `Record<Exam>` — fill each. Then hand-add the inferred-return-switch cases (the documented trap: a missing `calibration`/`readingWordTarget` case returns `undefined` → `"undefined"` in the prompt, silently). Pre-admit ALL 6 `toefl_*` part slugs in the migration even though `partSchema` doesn't list them yet (the DB constraint is independent of the TS enum; DELE did this). Verify the live constraints with Supabase MCP before writing the migration and after applying.
**Patterns to follow.** DELE U2 (`17cb2ef`) and DELF U2 (`48429cd`) — the exam-code + `Record<Exam>` sweep + exam-check migration.
**Test scenarios.**
- `tsc` red at every unfilled `Record<Exam>`; green after all are filled (Covers R3 foundation).
- `grep "switch (exam)"` across `src/lib/gemini/prompts.ts` confirms every inferred-return switch has a TOEFL case (the non-tsc trap).
- Live: `pg_get_constraintdef` shows `history_exam_check` + `profiles_target_exam_check` admit `TOEFL` and `history_part_check` admits all 6 `toefl_*` slugs (Covers R8).
- Characterization: generating an FCE/IELTS/DELE exercise produces byte-identical output to pre-change (a throwaway gen probe for 2–3 exams) (Covers R1).
- `npm run build` + `npm run i18n:check` green.

### Phase B — Reading + Listening (objective, raw-scored)

### U3. `toefl_reading_mcq` — academic passage + multiple-choice

**Goal.** A TOEFL Reading task: one academic passage + 8–10 MCQ (factual, inference, vocabulary-in-context, sentence-insertion). Exact-match scored.
**Requirements.** R3, R6 (exemplar deferred to U9; deterministic key-check inline).
**Dependencies.** U2.
**Files.**
- `src/lib/exercises/types.ts` (`toefl_reading_mcq` slug + `toeflReadingMcqZod` + `exerciseSchema` member + `partIdByType`)
- `src/lib/gemini/schemas.ts` (`schemaByPart`), `src/lib/gemini/prompts.ts` (`partInstructions` TOEFL case — inferred-return; + `exerciseTypeByPart`), `src/lib/exercises/generate.ts` (`normalizeGeneratedPayload` + `validatePartShape` + `exerciseTypeByPart`)
- `src/lib/exercises/validators.ts` (`scoreExercise` case — q-key)
- `src/lib/exercises/itemDetails.ts` (`itemKeysForExercise`, `describeExerciseItem`, `PART_NAMES`, `PART_RANGE`, `formatPartLabel`)
- `src/lib/exercises/questionNumbers.ts` (`PART_QUESTION_RANGE`, `PART_INSTRUCTIONS` — TOEFL rubric/heading)
- `src/lib/exercises/aiExplain.ts` (`TEXT_EXPLAINABLE` Set += slug)
- `src/lib/exams/slugs.ts` (`isReadingSlug` += `toefl_reading_`)
- `src/components/exercises/ReadingMultipleChoice.tsx` (make `partId = partIdByType[exercise.type]`-aware — the U3a trick)
- `src/components/ExerciseRenderer.tsx` (dispatch), `src/components/PracticeSelectorForm.tsx` (`PART_OPTIONS`)
- `src/lib/exams/registry.ts` (`TOEFL.supportedParts += "toefl_reading_mcq"`)
- i18n: `messages/<locale>/parts.json` (TOEFL reading heading/rubric — identical English TOEFL terminology across locales, like DELE/DELF rubrics) + `partNames`
**Approach.** Mirror `delf_reading_mcq`/`reading_part5` (MCQ over a passage). Schema = passage + `questions` (length 8–10, 4 options, correctAnswer). Reuse the `ReadingMultipleChoice` renderer made partId-aware. `validatePartShape`: each `correctAnswer ∈ its options`. KTD8 audit: `isReadingSlug` is the gate `generateExerciseAction` reads to route through the generic path (no `partMap` needed for reading).
**Patterns to follow.** `delfReadingMcqZod` + `delf_reading_mcq` slice (`6cf00a5`).
**Test scenarios.**
- `tsc` red until every `Record<PartId>`/exhaustive switch + `partIdByType` is filled; green after (Covers R3).
- Throwaway gen probe: TOEFL reading MCQ returns a passage + 8–10 well-formed MCQ in ~2–4s; `validatePartShape` accepts a valid item and rejects an answer not in options.
- Renderer shows the TOEFL reading heading/numbering (partId-aware) for a TOEFL slug and the English heading for the Cambridge slug (no regression) (Covers R1).
- Submit → `history` row persists; diagnostics aggregates it as **reading** (`diagnosticSkillForPart`); score/30 label renders (Covers R3).

### U4. `toefl_listening_mcq` — lecture/conversation + multiple-choice

**Goal.** A TOEFL Listening task: a lecture (monologue) or conversation (2 speakers) + 6 MCQ, synthesized with en-US voices.
**Requirements.** R3, R5, R6 (exemplar in U9).
**Dependencies.** U2.
**Files.** Same vertical-slice surface as U3, plus:
- `src/lib/listening/audioKeys.ts` (`listeningSegments` case → single `discussion`/`lecture` segment)
- `src/lib/listening/generate.ts` (DELE/DELF listening generator pattern — pass `{ locale: examVoiceLocale(exam) }` so synthesis uses en-US)
- `src/lib/exercises/aiExplain.ts` (`LISTENING_EXPLAINABLE` Set += slug)
- `src/lib/exams/slugs.ts` (`isListeningSlug` += `toefl_listening_`)
- `src/components/exercises/IeltsListeningChoice.tsx` (partId-aware — already serves IELTS/DELE/DELF MCQ)
- `src/components/print/PrintableTest.tsx` (uses `isListeningSlug` — confirm the worksheet renders the tapescript, the latent-bug class from DELF U4)
**Approach.** Mirror `delf_listening_mcq` (≈ `ielts_listening_mcq`). `generateExerciseAction` routes via `isListeningSlug`. en-US voices flow from `examVoiceLocale(exam)` into `assignBritishVoices(..., { locale })` (the function is locale-parameterized) + the `POOLS_BY_LOCALE` en-US entry from U2. KTD8: re-grep `startsWith("listening` across all of `src` after adding the slug — the print/worksheet route is the easy miss.
**Patterns to follow.** `delf_listening_mcq` slice (`34e5d5e`); `dele_listening_mcq`.
**Test scenarios.**
- `tsc` + build green; `listeningSegments` returns one segment for the slug.
- Live preview / throwaway Azure probe: en-US synthesis returns 200 audio for the lecture; the player plays it (runtime-unverified flag if no live key).
- KTD8 grep: every `startsWith("listening` and the `LISTENING_EXPLAINABLE` Set include the new slug (Covers R3, R5).
- Submit → diagnostics aggregates as **listening**; degrades to transcript on synth failure (Covers the audio fallback rule).

### Phase C — Writing (Academic Discussion + Integrated)

### U5. `isWritingSlug` helper + `toefl_writing_discussion` (Academic Discussion)

**Goal.** Generalize the writing-path gates, then add the independent "Writing for an Academic Discussion" task (professor question + two student posts → ~100-word contribution).
**Requirements.** R3, R7, KTD3.
**Dependencies.** U2.
**Files.**
- `src/lib/exams/slugs.ts` (`isWritingSlug(slug)` — `writing_part*` + `toefl_writing_*`)
- swap `part.startsWith("writing_")` → `isWritingSlug(part)` at: `src/lib/diagnostics/skills.ts` (`diagnosticSkillForPart`), the `isWritingPart` helper, `src/actions/writing.ts` (`submitWritingAction` accepted types), `src/app/(app)/dashboard/writing/[id]/page.tsx` (review-route gate), `src/lib/exercises/persistAttempt.ts` (explanation-language gating if it branches on writing)
- `src/lib/exercises/types.ts` (`toefl_writing_discussion` slug + Zod — reuses `writingCommon` shape with `sourceTexts` for the two student posts + `partIdByType` + `exerciseSchema`)
- `src/lib/exercises/writingRubric.ts` (`TOEFL_WRITING` spec — see U6; or land the spec here since both writing tasks need it)
- generation: `src/lib/gemini/prompts.ts` (writing branch already skips paper-framing; add the discussion task instruction), `src/lib/exercises/writing.ts` (genre/word-range)
- `src/components/exercises/WritingFeedbackPanel.tsx` / the writing renderer (reused; verify it renders `sourceTexts` for the discussion)
- `src/lib/exams/registry.ts` (`TOEFL.supportedParts += "toefl_writing_discussion"`)
- i18n: `parts.json` TOEFL writing headings + `partNames`
**Approach.** Mirror how IELTS/DELE writing reuse the writing path, but on a dedicated slug threaded through `isWritingSlug`. The discussion is graded by `gradeWriting` on the `TOEFL_WRITING` rubric (KTD2). **Behavior check:** after the gate swap, the existing `writing_part1/part2` for all 11 exams must route identically (the helper is a strict superset).
**Patterns to follow.** The `isReadingSlug`/`isListeningSlug`/`isSpeakingSlug` helpers in `slugs.ts`; DELE/DELF writing specs.
**Test scenarios.**
- Characterization: `diagnosticSkillForPart("writing_part2")` → "writing" before and after the swap; an FCE writing attempt routes to `/dashboard/writing/[id]` unchanged (Covers R1).
- `toefl_writing_discussion` generates a professor prompt + 2 student posts + grades on the 3-criterion 0–5 rubric; the section/30 label renders in diagnostics (Covers R3).
- `tsc` red until `isWritingSlug` covers all gates + the new slug is wired; green after.

### U6. `toefl_writing_integrated` — read + listen + synthesize (the new multi-modal type)

**Goal.** The flagship integrated writing task: a passage + an audio lecture (generated as an interrelated pair) + a 150–225 word synthesis, graded against both sources.
**Requirements.** R3, R4, R5, R6, KTD4–KTD5.
**Dependencies.** U2, U5 (rubric + isWritingSlug), U4 (audio pattern).
**Files.**
- `src/lib/exercises/integratedSource.ts` (new — shared `passage` + lecture `{speakers, lines}` + `relationship[]` bundle + helpers; reused by U8)
- `src/lib/exercises/types.ts` (`toefl_writing_integrated` slug + Zod embedding the source bundle + `sourceTexts`/prompt/wordRange + `partIdByType` + `exerciseSchema`)
- `src/lib/listening/audioKeys.ts` (`listeningSegments` case → lecture segment; KTD4)
- `src/actions/integratedAudio.ts` (new — or extend `src/actions/listening.ts`: warm the lecture audio via the cache without the `isListeningExercise` gate)
- generation: `src/lib/gemini/prompts.ts` (one call: passage + lecture + per-point relationship; KTD5), `src/lib/exercises/generate.ts` (`normalizeGeneratedPayload`/`validatePartShape` — assert each reading point has a lecture relationship)
- grading: `src/lib/exercises/aiWritingFeedback.ts` (feed passage + lecture transcript + relationship into the grader prompt for `toefl_writing_integrated`)
- `src/components/exercises/IntegratedWriting.tsx` (new — passage pane + `SequencePlayer` lecture + writing box) + `src/components/ExerciseRenderer.tsx`
- `src/lib/exams/slugs.ts` (`isWritingSlug` already covers `toefl_writing_*`; confirm it is **not** in `isListeningSlug`)
- `src/lib/exams/registry.ts` (`supportedParts += "toefl_writing_integrated"`)
**Approach.** KTD4–KTD5. The exercise is writing-graded (submits via `submitWritingAction`/`isWritingSlug`) and warms the lecture audio separately. The grader marks accuracy of the candidate's report of the lecture–reading relationship, fed the known `relationship`. **Execution note: split into U6a (schema + generation + grading, verified by a throwaway gen+grade probe) and U6b (renderer + audio warm) if scope balloons — the schema/generation is the risk, the UI is mechanical.**
**Patterns to follow.** The chart-spec "generate data → known ground truth" precedent (`writingPart1Zod.chartSpec` + `Chart.tsx`); the listening warm/cache pipeline; `SequencePlayer`.
**Test scenarios.**
- Throwaway gen probe: the model returns a passage + a lecture transcript whose points each carry a relationship to a reading point; `validatePartShape` rejects a lecture with no stated relationships (Covers R4).
- Throwaway grade probe: a synthesis that accurately reports the lecture's challenge scores higher than one that ignores the lecture (sanity that the grader uses both sources).
- Audio warm: `listeningSegments(toefl_writing_integrated)` returns the lecture; the warm action synthesizes it (en-US) and the player plays it; degrades to a visible transcript on synth failure.
- Submit → graded on the 0–5 rubric, persists as **writing**, diagnostics shows /30 (Covers R3).
- KTD8: `toefl_writing_integrated` ∈ `isWritingSlug`, ∉ `isListeningSlug` (so `diagnosticSkillForPart` → writing, not listening/reading).

### Phase D — Speaking (Independent + Integrated)

### U7. `TOEFL_SPEAKING` rubric + `toefl_speaking_independent` (single prepared monologue)

**Goal.** The TOEFL speaking rubric (Delivery / Language Use / Topic Development 0–4 + Pronunciation) and the Independent task (prompt → ~45s prepared response).
**Requirements.** R3, R5, KTD2, KTD6.
**Dependencies.** U2.
**Files.**
- `src/lib/exercises/speakingRubric.ts` (`TOEFL_SPEAKING` spec; `overall: "average"` mode added to the union)
- `src/lib/speaking/grade.ts` (`partLabel` case; the grader already reads the spec — confirm `average` mode in `speakingTotalBand`/`speakingMaxBand`)
- `src/lib/exercises/types.ts` (`toefl_speaking_independent` slug + Zod seed {prompt/persona} + `partIdByType` + `exerciseSchema` + `SpeakingExercise` union)
- `src/actions/speaking.ts` (`planTurn` — single-turn deterministic path like `ielts_speaking_part2`; en-US examiner voice via `examVoiceLocale`)
- `src/lib/speaking/voiceActivity.ts` consumer (`maxTurnMs` for the long answer; constructor option, no lib change)
- speaking generation in `src/lib/gemini/prompts.ts` (`isSpeakingSlug` gate already broadened — add the seed instruction)
- `src/components/exercises/Speaking.tsx` or a thin `ToeflSpeakingIndependent.tsx` (single-response recorder; reuse `useSingleRecording`); review route `src/app/(app)/dashboard/speaking/[id]/page.tsx` (`isSpeakingSlug` gate)
- `src/lib/exams/registry.ts` (`supportedParts += "toefl_speaking_independent"`)
- i18n: `parts.json` + `practice.lab` if surfaced as a lab drill
**Approach.** KTD6: no conversation — one prepared response then close (deterministic `planTurn`). The grader runs on `TOEFL_SPEAKING` (3 transcript criteria + audio Pronunciation). en-US STT/pronunciation flows from `examVoiceLocale` (the DELE-review generalized the three Azure language seams; English passes `undefined` ⇒ en-GB default — for TOEFL pass `en-US`).
**Patterns to follow.** `ielts_speaking_part2`/`dele_speaking_monologo` single-long-turn `planTurn`; `speakingRubric.ts` IELTS spec.
**Test scenarios.**
- `tsc` green across the `Record<PartId>`/switch surface + the `SpeakingExercise` union.
- `planTurn(toefl_speaking_independent)` produces exactly one candidate turn then close (no examiner follow-up) — unit-trace, not a runner.
- Review route renders the TOEFL speaking attempt (`isSpeakingSlug`, not 404).
- Runtime-unverified flag: live-mic en-US round-trip + Azure assessment on webm/opus (degrades to the Gemini band per Phase 4).

### U8. `toefl_speaking_integrated` — read/listen + speak a synthesis

**Goal.** The integrated speaking task: source bundle (passage + lecture, or lecture only) → ~60s prepared spoken synthesis, graded by the speaking grader.
**Requirements.** R3, R4, R5, KTD4–KTD6.
**Dependencies.** U6 (source bundle + integrated audio), U7 (rubric + single-turn speaking).
**Files.**
- `src/lib/exercises/types.ts` (`toefl_speaking_integrated` slug + Zod reusing `integratedSource.ts` bundle + `partIdByType` + `exerciseSchema` + `SpeakingExercise`)
- `src/lib/listening/audioKeys.ts` (`listeningSegments` case — lecture segment), the integrated-audio warm action (reuse U6's)
- `src/actions/speaking.ts` (`planTurn` single-turn; the source bundle is shown before recording)
- `src/components/exercises/IntegratedSpeaking.tsx` (source bundle + single-response recorder) + `ExerciseRenderer.tsx`
- `src/lib/speaking/grade.ts` (`partLabel` case; feed the lecture/passage as context to the transcript grader)
- `src/lib/exams/registry.ts` (`supportedParts += "toefl_speaking_integrated"`)
**Approach.** Compose U6's source bundle + warm path with U7's single-response speaking flow. The grader is told the sources so Topic Development is marked on accurate synthesis. KTD8: `toefl_speaking_integrated` ∈ `isSpeakingSlug`, ∉ `isListeningSlug`.
**Patterns to follow.** U6 + U7; the Phase-4 `Speaking.onSpeakingComplete` chaining if surfaced in a full mock.
**Test scenarios.**
- `tsc` + build green; source bundle audio warms (en-US) and plays.
- Submit → graded **speaking** on the 0–4 rubric; diagnostics /30; degrades to empty-transcript on STT failure (the documented fallback).
- KTD8 membership audit (speaking not listening).
- Runtime-unverified flag: live-mic integrated round-trip.

### Phase E — Authenticity

### U9. TOEFL gold exemplars + key-check + i18n parity

**Goal.** One real TOEFL gold exemplar per new part injected into the generation prompt; creation-time key-check for the objective tasks; full i18n key parity.
**Requirements.** R6, R7.
**Dependencies.** U3–U8.
**Files.**
- `src/lib/exercises/toeflExemplars.ts` (new — `Partial<Record<PartId, string>>` + `toeflExemplarBlock(part) → ""` default; one exemplar per new slug, sourced like the Cambridge/IELTS set, Firecrawl scrape of public TOEFL practice)
- `src/lib/gemini/prompts.ts` (`buildPrompt` wires the exemplar block by part-prefix — `toefl_speaking_`/`toefl_reading_`/`toefl_listening_`/`toefl_writing_` each checked before the generic branch)
- `src/lib/exercises/aiCheck.ts` (`collectKeyCheckItems` += `toefl_reading_mcq` single-best-answer check; `keyCheckSystem` already English via `LANGUAGE_PROFILES.en`)
- i18n: confirm `messages/<locale>/{parts,practice}.json` have every TOEFL key in en/ro/es/fr (`npm run i18n:check`)
**Approach.** Mirror the IELTS/DELE/DELF exemplar units. The integrated tasks rely on inline generator guards (U6/U8) rather than `collectKeyCheckItems`, consistent with how the IELTS/DELE/DELF listening MCQ deferred AI key-check.
**Patterns to follow.** `delf*Exemplars.ts` (`de39090`); `collectKeyCheckItems` IELTS/DELF cases.
**Test scenarios.**
- Each `toefl_*` part injects its exemplar (grep `buildPrompt` wiring); a gen probe shows the exemplar shapes the output format without copying its topic.
- `npm run i18n:check` green (all TOEFL keys present in 4 locales) (Covers R7).
- `collectKeyCheckItems(toefl_reading_mcq)` returns items; the key-check rejects an ambiguous-key reading item.

---

## Scope Boundaries

### In scope
- TOEFL exam code, `toefl_30` scale, en-US voices, full four-section coverage (6 new task slugs), per-task gold exemplars + key-check, i18n chrome localization, the one migration.

### Deferred to Follow-Up Work
- **Full TOEFL mock assembly with mid-mock audio.** Per-skill practice is the priority; a full 4-section timed TOEFL sitting (with the integrated tasks' audio inside the mock runner) is a follow-up once per-skill works. U2 leaves a minimal/guarded `papers.ts` roster.
- **The generator-factory refactor** of the now-large `generate.ts` and the per-slug listening-generator duplication (a documented cross-exam follow-up from the DELE/DELF code reviews) — TOEFL adds to it but does not own the cleanup.
- **AI key-check for the integrated tasks** beyond inline guards, and for `toefl_listening_mcq` (consistent with the IELTS/DELE/DELF listening-MCQ deferral).
- **Worked-example "prep timer" UX** for speaking (the 15s prep countdown) beyond a basic timer — polish, not core.
- **TOEFL Reading "insert a sentence" and "prose summary" question subtypes** if they balloon U3 — start with factual/inference/vocabulary MCQ; add the rarer subtypes as a follow-up.

### Out of scope (not TOEFL's identity here)
- A separate TOEFL Essentials or TOEFL ITP product; institutional score reporting; official ETS score conversion (the relabel is explicitly transparent-estimate, never "predicted official score").

---

## System-Wide Impact

- **Affected users.** Learners gain a fourth exam family (after Cambridge, IELTS, DELE/DELF) with American-English audio.
- **Diagnostics/readiness.** A third scale renders alongside the existing two; the source-agnostic `ScoreReport` needs no change. The overall TOEFL readiness aggregates four sections toward /120.
- **Audio cost/infra.** en-US synthesis uses the same Azure F0 path + content-hash cache; the integrated tasks add lecture clips (one synth per unique exercise, served from the CDN). No new provider, no CSP/Permissions-Policy change (audio is server-synthesized).
- **DB.** Additive constraint widening only; production (which never emits TOEFL) is unaffected.
- **The integrated task** is the first exercise to cross the listening-audio and writing/speaking-grading seams — the generalized integrated-audio warp path and `isWritingSlug` helper are reusable if a future exam adds a multi-source task.

---

## Risks & Dependencies

- **R-A (highest): the integrated task's passage↔lecture coherence (KTD5).** If the pair isn't genuinely interrelated, the grader can't judge the synthesis. Mitigation: one model call emitting explicit per-point relationships + a `validatePartShape` guard rejecting a lecture with no stated relationships; a throwaway gen+grade probe before building the UI (U6a/U6b split).
- **R-B: the writing-slug gate generalization (KTD3) regressing existing writing.** `isWritingSlug` must be a strict superset of `startsWith("writing_")`. Mitigation: characterization on the 11 existing exams' writing routing before/after (U5).
- **R-C: KTD8 silent misrouting.** New `toefl_*` slugs fail prefix gates + `ReadonlySet`s that `tsc` won't flag. Mitigation: the grep audit list in KTD8 is a per-unit checklist (especially the print/worksheet route — the latent DELF U4 bug).
- **R-D: runtime-unverified audio/mic paths.** en-US synth + live-mic TOEFL speaking + Azure assessment on webm/opus need a live preview key. Mitigation: documented graceful degradation (transcript/empty-transcript/Gemini-band fallback); flag as runtime-unverified, verify on the preview before the jury.
- **R-E: scale double-counting (KTD1/KTD9).** A stored holistic writing/speaking band must map to /30 via the accuracy ratio, never a second relabel. Mitigation: the `skillBandLabel` band-scored branch (the exact IELTS KTD9 fix) + a characterization print.
- **Dependency:** Supabase MCP access for the live migration (KTD9); a live Azure key with en-US voices for runtime verification; Firecrawl for the exemplar scrape (U9).

---

## Deferred Implementation Notes (resolve at execution time)

- Exact `toeflSectionForPercent` thresholds (tune the stepped table against the public TOEFL raw→section guides; first-cut from ETS section descriptors).
- The exact `overall: "average"` rounding for TOEFL writing/speaking holistic scores (whole vs nearest-0.5 — settle when the rubric lands).
- Whether `toefl_speaking_integrated` Task 3 is listen-only vs read+listen (TOEFL has both; start with the read+listen source bundle, reuse for listen-only by omitting the passage).
- Exact migration numbers (verify the latest `supabase/migrations/` filename + the live timestamp-versioned constraints before writing — files drift from live).
- Whether U6 splits into U6a/U6b (decide once the integrated schema is drafted).
