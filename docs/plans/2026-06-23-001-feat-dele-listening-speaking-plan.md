---
title: "feat: Finish DELE — Spanish listening + speaking task slugs + authenticity (Phase 6.5 remainder)"
type: feat
status: completed
date: 2026-06-23
origin: docs/phase-6.md
---

# feat: Finish DELE — Spanish listening + speaking task slugs + authenticity (Phase 6.5 remainder)

## Summary

DELE (Diplomas de Español, Instituto Cervantes) is **partly shipped** on
`feat/roadmap`: the language axis (`language`/`voiceLocale`/`family` on the exam
registry), the `DELE_B1`/`DELE_B2` codes, Spanish **Writing** (carta/ensayo), and
the three Spanish **Reading** task slugs (`dele_reading_matching`, `dele_reading_gapped`,
`dele_reading_cloze`) all generate, score, and surface in Spanish today.

This plan finishes DELE: the two remaining skill families plus the deferred
authenticity layer.

- **Spanish Listening** — two real DELE task slugs (`dele_listening_mcq` — MC over a
  monologue/dialogue; `dele_listening_matching` — match speakers to statements),
  synthesized with **es-ES** Azure voices and served from the existing content-hash
  cache + seekable player, degrading to the transcript on any audio failure.
- **Spanish Speaking** — two real DELE task slugs (`dele_speaking_monologo` — present/
  argue a topic as an uninterrupted long turn; `dele_speaking_photo` — describe a photo
  then converse with the examiner) on the **existing live conversational simulator**
  with an **es-ES** examiner voice.
- **Authenticity** — one Spanish gold exemplar per DELE part (reading retrofit +
  listening + speaking + writing) injected into the generation prompt, plus a
  **language-aware** creation-time answer-key check.

This follows the **IELTS R/L/S vertical-slice playbook** exactly (one task slug =
one homogeneous exercise over a recording/seed, mirroring an existing Cambridge/IELTS
shape) rather than reusing Cambridge slugs — consistent with the project value *don't
ship a format you can't make authentic* and the DELE-reading precedent (`dele_reading_*`).
French (6.6) and TOEFL (6.7) remain **separate future plans** (per the user's locked
scope).

After this plan, all four DELE skills (reading, writing, listening, speaking) are
generatable, sittable, scored, explained, and shown in diagnostics on the CEFR scale,
in Spanish, at B1/B2.

---

## Problem Frame

The hard part of DELE — the **content-language axis** — already shipped (the IELTS
expansion forced the registry abstraction; the DELE foundation threaded `language`/
`voiceLocale` through generation, audio, explanations, and grading). What remains is
two **new task-type slugs per skill**, each a documented vertical slice. The engine's
two seam-types behave predictably:

1. **`tsc`-enforced completeness.** Adding a slug to `partSchema` turns `npx tsc --noEmit`
   red at every `Record<PartId>` map, every `Record<SpeakingPartId>` map, the
   `exerciseSchema` discriminated union, `partIdByType`, `schemaByPart`, and the two
   explicit-return `: string` switches (`openingText`, `partLabel`) until the slice is
   complete. This is the completeness checklist for those surfaces.

2. **Silent-failure surfaces `tsc` does NOT cover** (the durable Phase-6 lesson). String
   prefix gates, switches with no `default` + inferred return type, `ReadonlySet`
   membership, `Record<string>` (not `Record<PartId>`) maps, the runtime DB
   `history_part_check` constraint, and i18n key parity. A green build can ship with no
   DELE audio, an `"undefined"` injected into the prompt, a 0/0 score, or a 404 — none
   `tsc`-caught. These are audited explicitly here (see **KTD2** + the silent-surface
   table in High-Level Technical Design).

Two facts keep this small:

- **es-ES audio is already wired.** `assignBritishVoices(extracts, { locale })` accepts a
  locale and the es-ES fallback pools already exist in [src/lib/listening/voices.ts](src/lib/listening/voices.ts);
  the live es-ES roster is fetched per-locale by [src/lib/azure/voiceCatalog.ts](src/lib/azure/voiceCatalog.ts).
  The speaking examiner/peer voices ([src/actions/speaking.ts](src/actions/speaking.ts))
  and turn synthesis already resolve es-ES from `examVoiceLocale(exercise.exam)`. The
  listening *generators* simply do not pass a locale yet (they default en-GB because IELTS
  is English) — DELE generators must pass `examVoiceLocale(exam)`.

- **Spanish grading/explanations are already language-aware.** `gradeTranscript`
  ([src/lib/speaking/grade.ts](src/lib/speaking/grade.ts)) and the explainer
  ([src/lib/exercises/aiExplain.ts](src/lib/exercises/aiExplain.ts)) already branch on
  `examLanguage(exam) === "es"`; `speakingRubricSpec` routes DELE (cefr) → the Cambridge
  0-5 spec, which is a valid CEFR speaking rubric for Spanish.

One thing is genuinely new and runtime-sensitive: the **live speaking pacing** for the
DELE monólogo (an uninterrupted long turn, like the IELTS cue card) and the foto task
(describe one image, then converse).

---

## Requirements

- **R1. No regression.** Cambridge (KET/PET/FCE/CAE/CPE), IELTS, and the already-shipped
  DELE reading/writing produce byte-identical generated output, voices, scores,
  explanations, and readiness numbers after this plan.
- **R2. DELE listening.** A learner can generate, sit, submit, review, and re-drill DELE
  B1/B2 `dele_listening_mcq` and `dele_listening_matching`, with all content in Spanish,
  synthesized with es-ES voices, scored exactly (string for MCQ, letter for matching),
  and aggregated on the CEFR scale in diagnostics.
- **R3. DELE speaking.** A learner can run a live DELE B1/B2 `dele_speaking_monologo`
  (uninterrupted long turn + round-off) and `dele_speaking_photo` (describe a photo +
  examiner conversation) on the existing simulator with an es-ES examiner voice, and
  receive a holistic CEFR-band grade.
- **R4. Audio degradation.** DELE listening/speaking audio degrades to the transcript /
  text-only grade on any synthesis or STT failure — never the browser Web Speech API.
- **R5. Explanations.** DELE listening answer explanations treat **Spanish** as the
  language being taught (Spanish examples stay Spanish) and translate the surrounding
  explanation into the learner's L1 when that toggle is on.
- **R6. Migration.** A single additive migration widens `history_part_check` to admit the
  four new slugs; it is applied **and verified live** before any DELE listening/speaking
  attempt is persisted. (The exam-check constraint already admits `DELE_B1`/`DELE_B2` from
  migration 0022 — no exam-check change.)
- **R7. Authenticity.** One Spanish gold exemplar per DELE part (reading×3, listening×2,
  speaking×2, writing×2) is injected into the generation prompt (copy-format, new-topic),
  and the creation-time answer-key check is **language-aware** and covers the DELE
  exact-match reading/listening keys.
- **R8. i18n.** No generated Spanish content is wrapped in `t()`; only chrome (selector
  part names, rubric headings/instructions) is localized across all four UI locale
  catalogs, and `npm run i18n:check` passes. DELE rubric copy is authored in Spanish
  (it is the exam's real language, not per-UI-locale text).
- **R9. KTD8 prefix-gate hygiene.** Every string `startsWith` gate that routes by
  modality recognizes the DELE listening/speaking slugs (via the shared slug helpers),
  including the print/worksheet renderer.

---

## Key Technical Decisions

### KTD1 — Build real DELE listening/speaking task slugs (IELTS vertical-slice playbook), not Cambridge-slug reuse

Each new slug is its own `partSchema` literal + Zod schema + JSON contract + generator +
scorer + renderer registration + registry `supportedParts` entry, exactly as IELTS and
DELE-reading did. Curated, highest-signal task set for B1/B2 (rarer DELE tasks deferred):

| Skill | New slug | Models on (existing precedent) | Score key |
|---|---|---|---|
| Listening | `dele_listening_mcq` | `ielts_listening_mcq` (1-3 speakers + 6 MCQ) | `q1..q6` by option string |
| Listening | `dele_listening_matching` | `listening_part3` (5 monologues → 8 options A-H) | `prompt1..promptN` by letter |
| Speaking | `dele_speaking_monologo` | `ielts_speaking_part2` (cue-card uninterrupted long turn + round-off) | holistic (no per-item) |
| Speaking | `dele_speaking_photo` | `speaking_part2` (photo long turn + follow-up) | holistic (no per-item) |

Rationale: the structural shapes are near-identical to existing precedents, so each slug
reuses the existing **generator scaffold** (raw Zod + normalize + retry loop), **renderer
component** (made `partId`-aware), and **scoring/itemDetails** with only content + the
slug literal changing. The reusable, jury-impressive part (the Spanish language axis) is
already built; this lights it up across two more skills without shipping an
FCE-/IELTS-shaped paper labelled DELE.

**Modeling notes (resolve content at build):**
- `dele_listening_matching`: mirror `listening_part3` (5 short monologues, 8 statement
  options A-H, exactly 5 correct). DELE's matching task is structurally this.
- `dele_speaking_photo`: DELE describes **one** photo (not two contrasting photos like
  Cambridge Part 2). Use a one-image seed (`images.length === 1`) generated via the same
  `generateExamPhotos` path; the renderer shows one image + the describe-and-converse
  instruction. Degrades to the text scene description on image-gen failure.
- `dele_speaking_monologo`: the candidate gets a topic + guiding points and speaks
  uninterrupted (a prepared monologue), then the examiner asks a round-off question — the
  same deterministic pacing as `ielts_speaking_part2` (no model call for the round-off;
  `roundOffQuestion` read verbatim). The VAD long-turn cap is raised for this slug as for
  the IELTS cue card.

### KTD2 — Audit every non-`tsc`-enforced surface explicitly; one slug-helper edit is the leverage point

`tsc` enforces the `Record<PartId>`/`Record<SpeakingPartId>` maps, the discriminated
union, `partIdByType`, `schemaByPart`, and the explicit-return `: string` switches
(`openingText`, `partLabel`). It does **not** enforce the surfaces in the table below.
The single highest-leverage edit is [src/lib/exams/slugs.ts](src/lib/exams/slugs.ts):
adding `|| slug.startsWith("dele_listening_")` to `isListeningSlug` and
`|| slug.startsWith("dele_speaking_")` to `isSpeakingSlug` correctly routes **nine**
consumers at once (generation routing + submit rejection in [practice.ts](src/actions/practice.ts),
the speaking action `isSpeaking`, the prompt `speaking` flag, `diagnosticSkillForPart`,
`mistakeGrouping`, `isListeningExercise`, the speaking review route, and worksheet
generation). The remaining silent surfaces (`partInstructions`, `scoreExercise`,
`listeningSegments`, the explainable Sets, `PART_NAMES`/`PART_RANGE`/`formatPartLabel`,
`ExerciseRenderer`, `PrintableTest`, `PART_OPTIONS`, `registry.supportedParts`, the
migration, i18n) are addressed per-unit. See the High-Level Technical Design table.

### KTD3 — Reuse the listening renderers, made `partId`-aware (mirror the DELE-reading fix)

`ListeningMultipleMatching` and `IeltsListeningChoice` hardcode their part
(`ExerciseHeader partId="listening_part3"`, `PART_QUESTION_RANGE.listening_part3`). U3a
solved the identical problem for the reading renderers by deriving
`const partId = partIdByType[exercise.type]`. Do the same here so a DELE listening
exercise renders the **DELE Spanish** heading/rubric/numbering and a Cambridge/IELTS one
renders its own — behaviour-preserving (`partIdByType[listening_part3] === "listening_part3"`).
No new listening components.

### KTD4 — One migration (0024) widens `history_part_check` for all four new slugs; apply + verify live

The live `history_part_check` (the `part` column) admits only the currently-shipped
slugs. Adding four new slugs requires widening it. **Decision:** a single migration
`0024_dele_listening_speaking_parts.sql` drops + re-adds the check including all four new
slugs (both listening, applied in U1, AND both speaking, pre-admitted so U2 needs no DB
step). Additive — every existing row keeps validating. Apply live via the Supabase MCP
`apply_migration` (project `sixsfvbsfkokukszmoyt`) and **verify with a probe insert** of
a `dele_listening_mcq` and a `dele_speaking_monologo` row before any attempt persists.
Read the live constraint definition (`pg_get_constraintdef` via `execute_sql`) **before**
writing the migration — committed migration files have drifted from the timestamp-versioned
live constraints (the documented trap). No exam-check change (0022 already admits DELE codes).

### KTD5 — DELE listening uses es-ES voices by threading `examVoiceLocale` into the listening generators

The listening generators call `assignBritishVoices(...)` with no locale (defaulting
en-GB). The DELE listening generators must pass `{ locale: examVoiceLocale(exam) }`
(`"es-ES"` for DELE) so the baked `voiceId`s are Spanish. The es-ES pools and the
per-locale live roster fetch already exist; the content-hash audio cache key includes the
`voiceId`, so es-ES clips are a clean cache partition (no collision with en-GB clips) and
old exercises are unaffected. Degrade to transcript on synthesis failure (R4).

### KTD6 — Authenticity (exemplars + key-check) is one unit covering ALL DELE parts, deferred behind the slices (mirrors U3a)

DELE reading shipped (U3a) **without** exemplars or an AI key-check — they were
explicitly deferred. This plan's authenticity unit (U3) retrofits reading exemplars +
key-check **and** adds them for the new listening/speaking parts **and** the
already-shipped writing parts, in one pass. New exemplar modules mirror
[src/lib/listening/ieltsListeningExemplars.ts](src/lib/listening/ieltsListeningExemplars.ts)
(a `Partial<Record<PartId,string>>` + a `…ExemplarBlock(part)` returning `""` for misses);
`buildPrompt` gains an `examLanguage(exam) === "es"` branch in its exemplar selection.
`collectKeyCheckItems` ([src/lib/exercises/aiCheck.ts](src/lib/exercises/aiCheck.ts)) gains
DELE-reading cases (cloze ≈ part1, matching, gapped) that run on the generic generator
path; the `KEY_CHECK_SYSTEM` examiner identity becomes language-aware. DELE listening/
speaking key validity stays as **inline generator guards** (word-band / verbatim, exactly
as IELTS listening does) because those parts bypass the generic key-check path. Exemplars
are authored in-app (format-only, copyright-clean), as the IELTS exemplars were.

---

## High-Level Technical Design

A new slug fans out to two surface classes. `tsc` red-flags the left column until the
slice is complete; the right column ships broken on a green build unless edited by hand.
This table **is** the per-unit checklist.

```mermaid
flowchart TD
  SLUG["New slug added to partSchema\n(dele_listening_*, dele_speaking_*)"] --> TSC
  SLUG --> SILENT

  subgraph TSC["tsc-ENFORCED (build goes red until done)"]
    A["exerciseSchema union + partIdByType"]
    B["schemaByPart (JSON contract)"]
    C["exerciseTypeByPart ×2 (prompts.ts + generate.ts)"]
    D["PART_QUESTION_RANGE + PART_INSTRUCTIONS"]
    E["SPEAKING_FRAMES (Record SpeakingPartId)"]
    F["openingText + partLabel (explicit : string)"]
  end

  subgraph SILENT["SILENT-FAILURE (green build, broken feature)"]
    G["slugs.ts isListeningSlug / isSpeakingSlug — string prefix"]
    H["partInstructions switch — inferred return → 'undefined' in prompt"]
    I["scoreExercise — no default → silent 0/0"]
    J["listeningSegments — default → no audio"]
    K["LISTENING_EXPLAINABLE / TEXT_EXPLAINABLE Sets — omission → no explanations"]
    L["PART_NAMES / PART_RANGE / formatPartLabel — Record string / if-chain"]
    M["ExerciseRenderer — default → 'Unsupported'"]
    N["PrintableTest startsWith gates (KTD8)"]
    O["PART_OPTIONS + registry.supportedParts — omission → not selectable"]
    P["history_part_check migration — runtime DB reject"]
    Q["i18n parts/practice catalogs — parity fail / fallback"]
  end

  G -. "one edit → 9 consumers route correctly\n(routing, submit, review, worksheet, diagnostics, …)" .-> SILENT
```

**Generation/scoring data flow (unchanged spine; DELE plugs in like any slug):**

```mermaid
flowchart LR
  SEL["selector → /practice/DELE_B2/dele_listening_mcq"] --> ACT["generateExerciseAction"]
  ACT -->|isListeningSlug| GENL["generateListening (es-ES voices via examVoiceLocale)"]
  ACT -->|isSpeakingSlug| GENS["generateSpeaking (es-ES examiner)"]
  GENL --> EX["Spanish Exercise JSON"]
  EX --> AUDIO["listeningSegments → audio jobs → Azure es-ES → CDN cache"]
  EX --> SUB["submit → scoreExercise (exact) + generateExplanations (Spanish-taught)"]
  SUB --> HIST["history insert (part = dele_listening_mcq)\n⚠ needs widened history_part_check (KTD4)"]
  HIST --> DIAG["diagnostics → CEFR 'Solid B2' (reused)"]
```

---

## Output Structure

New files (modified files listed per unit):

```
supabase/migrations/
  0024_dele_listening_speaking_parts.sql   # widen history_part_check for the 4 new slugs (U1/KTD4)
src/lib/reading/
  deleReadingExemplars.ts                  # Spanish DELE reading exemplars (U3, retrofit)
src/lib/listening/
  deleListeningExemplars.ts                # Spanish DELE listening exemplars (U3)
src/lib/speaking/
  deleSpeakingExemplars.ts                 # Spanish DELE speaking exemplars (U3)
src/lib/writing/
  deleWritingExemplars.ts                  # Spanish DELE writing exemplars (U3, retrofit)
```

No new exercise components or renderers — DELE listening reuses `ListeningMultipleMatching`
+ `IeltsListeningChoice` (made `partId`-aware), DELE speaking reuses `Speaking` (KTD3).

---

## Implementation Units

> Land each unit as its own green commit. U1 carries the single migration (covering both
> listening and speaking slugs) so U2 needs no DB step. U3 is the authenticity layer for
> all DELE parts and ships last. `npx tsc --noEmit` is the per-unit completeness checker
> for the enforced surfaces; the silent surfaces in each unit's file list must be done by
> hand. There is **no test runner** — "test scenarios" are `tsc`/build/`i18n:check`,
> throwaway node probes against OpenRouter/Azure, and a manual preview round-trip.

### U1. DELE Listening task slugs (`dele_listening_mcq` + `dele_listening_matching`)

**Goal.** Two Spanish DELE listening tasks, end-to-end: generate (es-ES audio) → sit →
score → explain → review → diagnostics, with the migration and the print-renderer fix.
**Requirements.** R2, R4, R5, R6, R9, R1.
**Dependencies.** None (builds on shipped DELE foundation).
**Files.**
- `src/lib/exercises/types.ts` — add `dele_listening_mcq`, `dele_listening_matching` to
  `partSchema`; two Zod schemas (`deleListeningMcqZod` ≈ `ieltsListeningMcqZod`;
  `deleListeningMatchingZod` ≈ `listeningPart3Zod`); add both to `exerciseSchema` and
  `partIdByType`.
- `src/lib/exams/slugs.ts` — `isListeningSlug` += `|| slug.startsWith("dele_listening_")` (KTD2).
- `src/lib/gemini/schemas.ts` — two JSON-contract schemas + add to `schemaByPart`.
- `src/lib/gemini/prompts.ts` — `exerciseTypeByPart` (Record<PartId>) += 2; `partInstructions`
  switch += 2 **Spanish** cases (inferred-return — add by hand or `tsc` ships `"undefined"`).
- `src/lib/exercises/questionNumbers.ts` — `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS`
  (Record<PartId>) += 2 each, Spanish rubric (`COMPRENSIÓN AUDITIVA …`).
- `src/lib/exercises/generate.ts` — `exerciseTypeByPart` (Record<PartId>) += 2 (bypassed at
  runtime but `tsc`-enforced).
- `src/lib/listening/generate.ts` — two raw Zod + normalize + `generate*` fns mirroring
  `generateIeltsListeningMcq` / `generateListeningPart3`; add dispatcher cases; **pass
  `{ locale: examVoiceLocale(exam) }`** to `assignBritishVoices` (import `examVoiceLocale`)
  so voices are es-ES (KTD5). Keep the word-band + (mcq) option-shuffle / (matching)
  distinct-letter guards.
- `src/lib/listening/audioKeys.ts` — `listeningSegments` switch += 2 cases (mcq → single
  `discussion` segment; matching → one segment per extract).
- `src/lib/exercises/validators.ts` — `scoreExercise` += 2 cases (mcq: `q1..q6` by option
  string; matching: `prompt1..promptN` by `correctOption` letter). No `default` exists →
  a missing case scores 0/0 silently.
- `src/lib/exercises/itemDetails.ts` — `itemKeysForExercise` + `describeExerciseItem` += 2
  cases; `PART_NAMES` + `PART_RANGE` + `formatPartLabel` += 2 (Record<string> / if-chain —
  add by hand).
- `src/lib/exercises/aiExplain.ts` — add both slugs to `LISTENING_EXPLAINABLE`
  (Spanish-taught explanations already handled via `examLanguageName`).
- `src/components/exercises/ListeningMultipleMatching.tsx` + `src/components/exercises/IeltsListeningChoice.tsx`
  — make `partId`-aware: `const partId = partIdByType[exercise.type]` for `ExerciseHeader`
  and `PART_QUESTION_RANGE[partId]` (KTD3).
- `src/components/ExerciseRenderer.tsx` — `dele_listening_matching → ListeningMultipleMatching`,
  `dele_listening_mcq → IeltsListeningChoice`.
- `src/components/print/PrintableTest.tsx` — KTD8: replace `part.startsWith("listening_")`
  with `isListeningSlug(part)` and the speaking gate with `isSpeakingSlug(part)` in both
  `PrintableExercise` and `PrintableAnswerKey` (import from `@/lib/exams/slugs`).
- `src/lib/exams/registry.ts` — `DELE_B1` + `DELE_B2` `supportedParts` += both listening slugs.
- `src/components/PracticeSelectorForm.tsx` — `PART_OPTIONS` += 2 (`group: "listening"`).
- `supabase/migrations/0024_dele_listening_speaking_parts.sql` (new) — widen `history_part_check`
  for all four new slugs (both listening + both speaking). Apply live + verify (KTD4).
- `messages/{en,ro,es,fr}/practice.json` — `partNames.dele_listening_mcq`, `partNames.dele_listening_matching`.
- `messages/{en,ro,es,fr}/parts.json` — heading/instruction for both slugs (identical Spanish
  across the four catalogs, per R8).

**Approach.** Pure vertical-slice replication of the IELTS listening pattern. The only
genuinely new line vs IELTS is the `examVoiceLocale(exam)` locale arg. Run a throwaway
`fetchVoicePools("es-ES")` probe (or reuse the confirmed es-ES roster) before relying on
es-ES voices; degrade to transcript on any failure.
**Patterns to follow.** `generateIeltsListeningMcq` / `generateListeningPart3` in
[src/lib/listening/generate.ts](src/lib/listening/generate.ts); the DELE-reading slice
(commit `27c6de0`) for the `partId`-aware renderer + Spanish-rubric pattern.
**Test scenarios.**
- Covers R2/R1. `npx tsc --noEmit` green (proves all `Record<PartId>` maps + the union +
  `schemaByPart` were filled). `npm run build` green.
- Covers R2. A throwaway node probe calling `generateExerciseAction("DELE_B2","dele_listening_mcq")`
  returns a Spanish recording (`lines` in Spanish) + 6 Spanish MCQs with `correctAnswer`
  among the options; `dele_listening_matching` returns 5 monologues + 8 Spanish options with
  5 distinct correct letters.
- Covers R2 (scoring). `scoreExercise` on a DELE mcq with all correct answers → 6/6; with
  a wrong option string → that item false. Matching with the right letters → N/N. (A missing
  scoreExercise case would silently return 0/0 — assert non-zero `maxScore`.)
- Covers R4 (es-ES audio). On the preview, a DELE listening exercise warms es-ES audio (Spanish
  voice plays) OR shows the "audio unavailable — read the transcript" fallback; the transcript
  is Spanish.
- Covers R5. A submitted DELE listening attempt stores `explanations` whose Spanish quoted
  examples stay Spanish; with the L1 toggle on, the surrounding prose is in the learner's L1.
- Covers R6. After migration 0024, a probe insert of a `history` row with `part = 'dele_listening_mcq'`
  succeeds; an unknown part still fails; existing rows still validate.
- Covers R9. A DELE listening worksheet (`/print/worksheet/DELE_B2/dele_listening_mcq`)
  renders the tapescript (not a mis-routed text-item list) — proves `PrintableTest` uses
  the slug helper.
- Covers R8. `npm run i18n:check` passes; the selector shows the DELE Listening parts under
  the DELE family.
**Verification.** `tsc` + build + `i18n:check` green; migration applied + verified live; a
full generate → sit → submit → review → diagnostics round-trip for both slugs on the
preview deploy (test login `test@nexuswork.app` / `NexusDemo2026!`), aggregating on the CEFR
scale.

### U2. DELE Speaking task slugs (`dele_speaking_monologo` + `dele_speaking_photo`)

**Goal.** Two Spanish DELE speaking tasks on the live simulator: an uninterrupted long-turn
monologue + round-off, and a one-photo description + examiner conversation, with an es-ES
examiner voice and a holistic CEFR-band grade.
**Requirements.** R3, R4, R9, R1.
**Dependencies.** U1 (its migration 0024 pre-admits both speaking slugs).
**Files.**
- `src/lib/exercises/types.ts` — add `dele_speaking_monologo`, `dele_speaking_photo` to
  `partSchema`; two Zod schemas (`deleSpeakingMonologoZod` ≈ `ieltsSpeakingPart2Zod`:
  `topicCard`/`bulletPrompts`/`roundOffQuestion`; `deleSpeakingPhotoZod` ≈ `speakingPart2Zod`
  with a **single** image: `theme`/`longTurnInstruction`/`followUpQuestion`/`images.length === 1`);
  add to `exerciseSchema`, `partIdByType`, and the `SpeakingExercise` union.
- `src/lib/exams/slugs.ts` — `isSpeakingSlug` += `|| slug.startsWith("dele_speaking_")` (KTD2).
- `src/lib/gemini/schemas.ts` — two JSON-contract schemas (monólogo emits the cue-card
  fields; foto emits `imagePrompts` length-1) + add to `schemaByPart`.
- `src/lib/gemini/prompts.ts` — `exerciseTypeByPart` += 2; `partInstructions` switch += 2
  Spanish cases. (The `speaking`/`skipPaperFraming` flag already reads `isSpeakingSlug`, so
  once slugs.ts is updated these skip paper-framing correctly.)
- `src/lib/exercises/questionNumbers.ts` — `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS` += 2
  (`marks: "AI feedback"`, Spanish `EXPRESIÓN ORAL …` rubric).
- `src/lib/exercises/generate.ts` — `exerciseTypeByPart` += 2.
- `src/lib/speaking/generate.ts` — two raw Zod + normalize + `generate*` fns (monólogo mirrors
  `generateIeltsSpeakingPart2`; foto mirrors `generateSpeakingPart2` but generates **one**
  photo via `generateExamPhotos`); add dispatcher cases.
- `src/actions/speaking.ts` — `planTurn` cases (monólogo = deterministic cue-card pacing like
  `ielts_speaking_part2`: long turn → verbatim `roundOffQuestion` → close; foto = examiner-led
  like `speaking_part2`); `buildSpeakerPrompt` `seedContext` branches for both slugs;
  `openingText` cases (explicit `: string` return — **`tsc`-enforced**). Voices already es-ES
  via `examVoiceLocale`.
- `src/lib/speaking/persona.ts` — `SPEAKING_FRAMES` (Record<SpeakingPartId> — **`tsc`-enforced**)
  += 2 entries (DELE Spanish examiner frames; `maxCandidateTurns`: monólogo 2, foto 2).
- `src/lib/speaking/grade.ts` — `partLabel` cases (explicit `: string` — **`tsc`-enforced**).
  `gradeTranscript` is already Spanish-aware (`examLanguage === "es"`); optionally make
  `gradePronunciation`'s examiner label Spanish-aware too (one line; low-risk polish).
- `src/components/exercises/Speaking.tsx` — render the monólogo cue-card panel (`topicCard` +
  `bulletPrompts`) and the foto panel (one `images[0]`), dispatching by slug; raise the VAD
  `maxTurnMs` for `dele_speaking_monologo` (as for the IELTS cue card) so a ~2-min long turn
  is not truncated.
- `src/lib/exercises/validators.ts` — `scoreExercise` no-op speaking cases (consistency; speaking
  is excluded upstream via `isSpeakingSlug`).
- `src/lib/exercises/itemDetails.ts` — `itemKeysForExercise` (`[]`) + `describeExerciseItem`
  (`null`) cases; `PART_NAMES`/`PART_RANGE`/`formatPartLabel` += 2.
- `src/components/ExerciseRenderer.tsx` — both slugs → `<Speaking {...props} />`.
- `src/lib/exams/registry.ts` — `DELE_B1` + `DELE_B2` `supportedParts` += both speaking slugs.
- `src/components/PracticeSelectorForm.tsx` — `PART_OPTIONS` += 2 (`group: "speaking"`).
- `messages/{en,ro,es,fr}/practice.json` — `partNames.*`; `messages/{en,ro,es,fr}/parts.json`
  — heading/instruction (Spanish).

**Approach.** Seed-driven slice; the live runtime (`speakingTurnAction`/VAD/`Speaking.tsx`)
is reused. The only genuinely new shapes are the monólogo cue-card seed (copy
`ielts_speaking_part2`) and the one-photo foto seed. The speaking review route
([dashboard/speaking/[id]/page.tsx](<src/app/(app)/dashboard/speaking/[id]/page.tsx>)) and
worksheet route already gate on `isSpeakingSlug`, so they cover DELE speaking once slugs.ts
is updated — **no route change needed.**
**Patterns to follow.** `generateIeltsSpeakingPart2` (cue card) and `generateSpeakingPart2`
(photo) in [src/lib/speaking/generate.ts](src/lib/speaking/generate.ts); the
`ielts_speaking_part2` `planTurn` branch + VAD cap in
[src/components/exercises/Speaking.tsx](src/components/exercises/Speaking.tsx) (per the
Phase-6.4 lesson).
**Test scenarios.**
- Covers R3/R1. `tsc` green (proves `SPEAKING_FRAMES`, `openingText`, `partLabel`,
  `partIdByType`, the union, and `schemaByPart` were all filled). `npm run build` green.
- Covers R3. A node probe `generateExerciseAction("DELE_B2","dele_speaking_monologo")` returns
  a Spanish `topicCard` + bullets + `roundOffQuestion`; `dele_speaking_photo` returns a Spanish
  instruction + exactly one image (url or degraded `""`).
- Covers R3 (pacing). On the preview, the monólogo gives one uninterrupted long turn (VAD does
  not cut a ~90s answer short) then the examiner asks the verbatim round-off; the foto opens with
  the describe instruction then converses.
- Covers R3 (voice). The examiner speaks with an es-ES voice (`examinerVoiceId("es-ES")`).
- Covers R3 (grading). `gradeSpeakingAction` stores a `speaking_feedback` row with CEFR 0-5
  bands; the review page renders it; the examiner identity in the transcript prompt is "DELE
  Spanish speaking examiner".
- Covers R9. A DELE speaking worksheet returns the spoken-task note (not an empty item list /
  404) — proves `PrintableTest` + the worksheet route use `isSpeakingSlug`.
- Covers R4. On STT/TTS failure the turn loop still advances (empty transcript / text fallback).
**Verification.** `tsc` + build + `i18n:check` green; a **live mic** round-trip for both slugs on
the preview (the runtime-sensitive part) — monólogo long turn untruncated, foto converses, both
graded on the CEFR scale; degrades cleanly if Azure STT rejects webm/opus (the documented Phase-4
fallback).

### U3. Spanish gold exemplars + language-aware answer-key check (all DELE parts)

**Goal.** DELE generation is authentic per format (R7): one Spanish exemplar per DELE part
injected into the prompt, and a language-aware creation-time key check covering the DELE
exact-match keys.
**Requirements.** R7, R1.
**Dependencies.** U1, U2.
**Files.**
- `src/lib/reading/deleReadingExemplars.ts` (new) — exemplars for `dele_reading_matching` /
  `_gapped` / `_cloze` (retrofit — reading shipped without them).
- `src/lib/listening/deleListeningExemplars.ts` (new) — `dele_listening_mcq` / `_matching`.
- `src/lib/speaking/deleSpeakingExemplars.ts` (new) — `dele_speaking_monologo` / `_photo`.
- `src/lib/writing/deleWritingExemplars.ts` (new) — `writing_part1` / `writing_part2` for DELE
  (Spanish carta / ensayo — retrofit; DELE writing shipped without them). Each module mirrors
  [src/lib/listening/ieltsListeningExemplars.ts](src/lib/listening/ieltsListeningExemplars.ts):
  a `Partial<Record<PartId,string>>` + a `dele…ExemplarBlock(part)` returning `""` for misses.
- `src/lib/gemini/prompts.ts` — extend the `buildPrompt` exemplar selection with an
  `examLanguage(exam) === "es"` branch that picks the DELE exemplar by part family
  (reading/listening/speaking/writing), mirroring the existing IELTS prefix selection.
- `src/lib/exercises/aiCheck.ts` — `collectKeyCheckItems` += DELE-reading cases (`dele_reading_cloze`
  ≈ `use_of_english_part1` per-gap; `dele_reading_matching` statement→text; `dele_reading_gapped`
  paragraph fit) so the generic generator's key check runs for DELE reading; make
  `KEY_CHECK_SYSTEM` (and the examiner identity) **language-aware** (a Spanish examiner auditing
  Spanish keys when the items are Spanish). DELE listening/speaking key validity stays as the
  inline generator guards added in U1/U2 (they bypass the generic key-check path).
**Approach.** Author exemplars in-app (format-only "copy the format, write a NEW item on a NEW
topic"), copyright-clean, exactly as the IELTS exemplars were. The key-check change is the only
logic edit: thread a language signal into `verifyGeneratedKey` (or build the system prompt per
call from the items' language) so the audit self-identifies in/for Spanish.
**Patterns to follow.** [src/lib/listening/ieltsListeningExemplars.ts](src/lib/listening/ieltsListeningExemplars.ts),
[src/lib/speaking/ieltsSpeakingExemplars.ts](src/lib/speaking/ieltsSpeakingExemplars.ts); the
`collectKeyCheckItems` / `verifyGeneratedKey` pattern in [src/lib/exercises/aiCheck.ts](src/lib/exercises/aiCheck.ts).
**Test scenarios.**
- Covers R7. For each DELE part, the built prompt (inspect `buildPrompt(...)` output in a probe)
  contains the part's Spanish exemplar block and the "write a new item" instruction.
- Covers R7. A `dele_reading_cloze` whose marked answer is not among its gap options is rejected by
  the (now-running) key check → the retry regenerates (deterministic `validatePartShape` guard
  already exists; the AI check is additive).
- Covers R1. An English exam's built prompt is byte-identical (no DELE exemplar leaks; the `es`
  branch is gated on `examLanguage`). `npx tsc --noEmit` + `npm run build` green.
- Covers R7 (spot-check). Generated DELE reading/listening/speaking/writing look authentic and
  level-appropriate Spanish on the preview.
**Verification.** `tsc` + build green; prompt-inspection probe confirms exemplar injection per
part and no English-exam regression; spot-checked DELE generations look authentic.

---

## Scope Boundaries

### In scope
- Two DELE Listening task slugs (`dele_listening_mcq`, `dele_listening_matching`) with es-ES audio.
- Two DELE Speaking task slugs (`dele_speaking_monologo`, `dele_speaking_photo`) on the live simulator.
- The `history_part_check` migration (0024) for the four new slugs.
- Spanish gold exemplars for every DELE part + a language-aware creation-time key check.
- The KTD8 print-renderer fix so DELE worksheets render correctly.

### Deferred to follow-up work
- **French DELF/DALF (6.6)** and **TOEFL iBT (6.7)** — separate plans (the user's locked scope).
- **DELE A1/A2/C1/C2** — pure-config follow-ups (registry entries + `Record<Exam>` rows; the
  exam-check already supports adding codes via one widen each).
- **Rarer DELE task types** (e.g. additional listening/speaking task variants per level) beyond
  the curated B1/B2 set.
- **A full timed DELE mock** (multi-paper sitting) — as the IELTS mock is deferred. DELE parts are
  not added to `papers.ts`, so the mock-only raw `startsWith` gates in
  [src/actions/mock.ts](src/actions/mock.ts) and the mock results page never see DELE slugs (noted,
  not exercised).
- **The generalized multi-exam bake-off harness** — inline exemplars + key-check ship now.

### Out of scope (non-goals)
- No new scoring scale (DELE is CEFR-native — reuses the existing readiness path).
- No new exercise components/renderers (listening reuses `ListeningMultipleMatching` +
  `IeltsListeningChoice` made `partId`-aware; speaking reuses `Speaking`).
- No change to any English exam's or shipped DELE reading/writing output, voices, or grades (R1).
- No BYO-content / word-list / from-text support for DELE (those stay English-gated per the
  shipped DELE foundation).

---

## Risks & Mitigations

- **🔴 Silent-failure surfaces ship a green build.** A missed `scoreExercise` case (0/0), a
  missed `listeningSegments` case (no audio), a missed `partInstructions` case (`"undefined"` in
  the prompt), or a missed `LISTENING_EXPLAINABLE` entry (no explanations) all compile clean.
  **Mitigation:** the High-Level Technical Design silent-surface table is the per-unit checklist;
  each unit's test scenarios assert the behavioural outcome (non-zero score, audio warms, prompt
  has no literal `undefined`, explanations present), not just a green build.
- **🔴 Live speaking pacing (the runtime-sensitive part).** The monólogo long turn could be cut
  short by the VAD, or the foto/round-off flow could stall. **Mitigation:** copy the proven
  `ielts_speaking_part2` deterministic `planTurn` + raised VAD `maxTurnMs`; verify on the preview
  with a real mic (U2 verification); the "Done speaking"/"End conversation" controls are the
  existing safety net.
- **es-ES audio availability.** Azure must expose es-ES voices to the key and synthesize within the
  timeout. **Mitigation:** the es-ES roster was confirmed working in prior DELE work; thread
  `examVoiceLocale` and degrade to transcript on failure (R4). Avoid the DragonHD tier (the
  documented F0 slowness trap — the fast Multilingual/standard tiers are already the es-ES pool).
- **`history_part_check` live drift.** Committed migration files differ from the timestamp-versioned
  live constraint. **Mitigation:** read the live `pg_get_constraintdef` via the Supabase MCP before
  writing 0024; verify with a probe insert after applying (KTD4).
- **Renderer `partId` regression.** Making `ListeningMultipleMatching`/`IeltsListeningChoice`
  `partId`-aware could change the Cambridge/IELTS heading. **Mitigation:** `partIdByType[listening_part3]
  === "listening_part3"`, so the existing path is byte-identical; spot-check an IELTS/Cambridge
  listening render after the change.
- **Webm/opus STT rejection for DELE speaking.** As with all speaking, Azure STT may reject the
  browser codec. **Mitigation:** the documented degrade-to-empty-transcript path keeps the loop
  advancing; grading falls back to fewer criteria.

---

## System-Wide Impact

- **DELE becomes fully practisable** across all four skills on the CEFR scale — the last slice of
  the first non-English exam.
- **Audio** now bakes es-ES voices into DELE listening exercises (a clean content-hash cache
  partition; en-GB clips untouched). The speaking examiner already speaks es-ES.
- **Diagnostics/readiness/mistakes/explanations** gain DELE listening with zero new scoring code
  (the CEFR path + the existing `diagnosticSkillForPart`/`mistakeGrouping`/`aiExplain` seams all
  route correctly once `slugs.ts` recognizes the new prefixes).
- **One additive migration** (0024) on the shared Supabase DB; Cambridge/IELTS/DELE-reading rows
  untouched; production (no DELE listening/speaking yet) unaffected.
- **The KTD8 print fix** also corrects DELE worksheet rendering and is a small hardening of the
  print path for any future modality slug.

---

## Open Questions (execution-time)

- Exact DELE listening task counts per level (B1 vs B2 monologue length, number of matching
  speakers) — resolve from the DELE B1/B2 audio spec during U1; default to the `listening_part3`
  (5 speakers / 8 options) and `ielts_listening_mcq` (6 questions) counts.
- Whether `dele_speaking_monologo` should expose its guiding points as a cue-card panel identical
  to the IELTS Part 2 card or a DELE "lámina"-style prompt — decide in U2 from the DELE oral spec;
  the cue-card shape is the cheapest authentic fit.
- Which es-ES voices to curate for the listening "best" pair vs the full roster — pick from the live
  `fetchVoicePools("es-ES")` roster (the pools already exist in voices.ts).
