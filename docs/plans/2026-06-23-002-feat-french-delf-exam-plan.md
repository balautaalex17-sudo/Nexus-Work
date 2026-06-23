---
title: "feat: French DELF exam (Phase 6.6 — second non-English exam)"
type: feat
status: completed
date: 2026-06-23
origin: docs/phase-6.md
---

# feat: French DELF exam (Phase 6.6 — second non-English exam)

## Summary

Add **DELF** (Diplôme d'études en langue française) as the platform's **second**
non-English exam, at the two pillar levels **DELF B1 + DELF B2**. DELF is
**CEFR-native** (A1–C2), so — exactly like DELE — it slots into the existing
readiness/scale path with **zero new scoring math**. French is the cheapest exam
left because the **generation-language axis already shipped with DELE**: content
language, per-exam voice locale, and the speech seams (STT / TTS / pronunciation
locale, fixed in the DELE code review) are already parameterized.

The one genuinely-new piece of plumbing: the DELE build hardcoded several branches
to `examLanguage(exam) === "es"` (the examiner identity in the graders, the "write
all content in Spanish" directive, the explainer's taught-language, the key-check
identity, the similar-drill prompt). French forces these from a **binary es/en**
into a **language-parameterized** form (the `fr` axis). After that, French is the
DELE playbook re-run: per-skill **`delf_*` task slugs** (the IELTS/DELE
vertical-slice pattern — NOT slug reuse), fr-FR Azure voices, French prompts /
rubrics / exemplars, and the migration discipline.

Per [docs/phase-6.md](../phase-6.md) §6.6: "now cheap because it reuses every
Spanish seam from 6.5 … if French needs new code, 6.5 under-generalized." This plan
makes that real by generalizing the es-specific seams in one foundational unit, then
shipping French as config + the authentic DELF task slugs.

**Honest headline scope.** "DELF practisable" here = all four skills generatable,
sittable, scored, explained, and shown in diagnostics on the CEFR scale, **in
French**, at B1/B2, using **authentic DELF task formats** (dedicated slugs, not
DELE-in-French), and NOT a full timed DELF mock (deferred, as the DELE/IELTS mocks
are). **DALF (C1/C2)** and **DELF A1/A2** are pure-config follow-ups.

---

## Problem Frame

DELE (6.5) proved the engine is language-agnostic, but it proved it for **exactly
one** non-English language by branching on `examLanguage(exam) === "es"` in several
places. Those binary branches are the only thing standing between "Spanish works"
and "any language works":

1. **Generation role + language directive.** `roleFor(exam)` in
   [src/lib/gemini/prompts.ts](../../src/lib/gemini/prompts.ts) returns a Spanish
   DELE examiner role for `es` and an English role otherwise; `buildPrompt`'s
   `languageDirective` fires only for `examLanguage(exam) === "es"` ("write ALL
   content in Spanish"). A third language needs the role + directive
   language-parameterized, not a second `=== "es"` clause.

2. **Examiner identity in the graders + key-check.** `gradeTranscript`
   ([src/lib/speaking/grade.ts](../../src/lib/speaking/grade.ts)) hardcodes "DELE
   Spanish speaking examiner" for `es`; `keyCheckSystem`
   ([src/lib/exercises/aiCheck.ts](../../src/lib/exercises/aiCheck.ts)) hardcodes a
   "Spanish-exam examiner (DELE)" identity for `language === "es"`; the writing
   grader and `buildSimilarMistakePrompt`
   ([src/actions/practice.ts](../../src/actions/practice.ts)) branch the same way.

3. **Taught language in explanations.** `aiExplain`
   ([src/lib/exercises/aiExplain.ts](../../src/lib/exercises/aiExplain.ts)) computes
   `taughtLanguage` from `examLanguageName(exam)`, which returns "Spanish" for `es`
   and "English" otherwise — a binary. French needs "French".

4. **Voice pools + voice locale.** [src/lib/listening/voices.ts](../../src/lib/listening/voices.ts)
   `POOLS_BY_LOCALE` has `en-GB` + `es-ES` fallback pools; the speaking
   examiner/peer voices in [src/actions/speaking.ts](../../src/actions/speaking.ts)
   have an `es-ES` branch. French needs `fr-FR` pools + branch. (The live roster
   fetch `fetchVoicePools(locale)` in
   [src/lib/azure/voiceCatalog.ts](../../src/lib/azure/voiceCatalog.ts) is already
   locale-generic — Azure exposes the fr-FR roster like es-ES.)

5. **`genderBucket` gender words.** Already extended to Spanish in the DELE review;
   French roles ("une présentatrice", "un homme") need French gender words too or
   every French speaker buckets to "narrator".

Two facts keep French small, and one keeps it honest:

- **Smaller (a): the speech-locale seams are already generalized.** The DELE code
  review threaded `examVoiceLocale(exam)` through STT / TTS / pronunciation
  ([azure/stt.ts](../../src/lib/azure/stt.ts), [azure/tts.ts](../../src/lib/azure/tts.ts),
  [azure/pronunciation.ts](../../src/lib/azure/pronunciation.ts)) — those take any
  locale, so fr-FR flows through with **no change** once the registry declares it.
- **Smaller (b): CEFR-native + writing reuses the path.** No new scale; DELF writing
  reuses `writing_part1`/`writing_part2` with French specs (the `letter` + `essay`
  genres already exist) — no new writing slug.
- **Larger: authentic DELF task formats need their own slugs.** DELF's reading/
  listening/speaking task shapes are NOT the Cambridge or DELE shapes, and the
  project rule (proven by the DELE doc-review: reusing another exam's slugs ships a
  "format-in-the-wrong-language") means French gets dedicated `delf_*` slugs. That is
  the bulk of the work — the same per-slug vertical slice DELE and IELTS did.

`tsc` is the completeness checker for the `Record<Exam>` / `Record<PartId>` maps and
exhaustive switches; the **silent-failure surfaces it does NOT cover** (string prefix
gates in [src/lib/exams/slugs.ts](../../src/lib/exams/slugs.ts), `scoreExercise`,
`listeningSegments`, the `aiExplain` explainable Sets, `PART_NAMES`/`PART_RANGE`/
`formatPartLabel`, `ExerciseRenderer`, `PART_OPTIONS`, the DB constraints, i18n) are
audited per unit — the durable Phase-6 lesson.

---

## Requirements

- **R1. No regression.** Every existing exam (Cambridge KET/PET/FCE/CAE/CPE, IELTS,
  DELE) produces byte-identical generated output, voices, scores, explanations, and
  readiness numbers after this plan. The es→language generalization (U1) is
  behaviour-preserving for `es` and `en`.
- **R2. DELF practisable.** A learner can generate, sit, submit, review, and
  re-drill DELF B1 + B2 across reading, listening, speaking, and writing, with **all
  content in French** at the correct CEFR difficulty.
- **R3. French audio.** DELF listening + speaking audio is synthesized with
  **fr-FR** Azure voices and **recognized/assessed in fr-FR** (STT + pronunciation),
  served from the existing content-hash cache, degrading to transcript / text-only
  grade on any failure (never Web Speech).
- **R4. Diagnostics.** DELF attempts surface in diagnostics on the **CEFR scale**
  ("Solid B2" etc.) with zero new scoring code.
- **R5. Explanations.** Answer explanations for a DELF exercise treat **French** as
  the language being taught (French examples stay French) while translating the
  surrounding explanation into the learner's native language (L1) when the toggle is on.
- **R6. Migrations.** Additive migrations widen `history_exam_check` +
  `profiles_target_exam_check` for the DELF codes and `history_part_check` for the
  new `delf_*` slugs; applied **and verified live** (the documented constraint-drift
  trap) before any DELF attempt persists.
- **R7. Authenticity.** One French DELF gold exemplar per supported part injected
  into the prompt (copy-format, new-topic), plus a **language-aware** creation-time
  key-check (the generalization from U1 extends to the DELF parts).
- **R8. i18n.** No generated French content is wrapped in `t()`; only chrome
  (selector entry/part names, rubric headings/instructions) is localized across all
  four UI locale catalogs, with the French rubric strings authored in French (the
  exam's real language), and `npm run i18n:check` passes.
- **R9. Generalization, not a second special-case.** U1 replaces `examLanguage(exam)
  === "es"` branches with a language-parameterized form keyed off the registry, so
  adding a future language (or DALF) is config — not another `=== "fr"` clause.

---

## Key Technical Decisions

### KTD1 — Generalize the es-specific branches into a language-parameterized axis (U1), don't add a second `=== "es"` twin

The single most important decision. The DELE build, under time pressure, expressed
"is this exam Spanish?" as `examLanguage(exam) === "es"` in ~6 places. Adding French
by copy-pasting `=== "fr"` next to each would double the debt and guarantee the
mistake recurs for the next language. Instead, U1 introduces a small per-language
descriptor (driven by the registry's `language` field) supplying: the **examiner
role/identity prose**, the **content-language name** (`examLanguageName` already does
this — extend to `fr`), and the **"write all content in {language}" directive**. Each
consuming seam (`roleFor`, `buildPrompt` directive, `gradeTranscript`,
`keyCheckSystem`, `aiWritingFeedback`, `buildSimilarMistakePrompt`, `aiExplain`) reads
the descriptor instead of branching on `=== "es"`. `es` and `en` resolve to exactly
their current strings (R1). Rationale: this is the "if French needs new code, 6.5
under-generalized" fix the roadmap names — pay it once, and DALF/future languages are
pure config.

### KTD2 — Build dedicated `delf_*` task slugs (the IELTS/DELE vertical-slice playbook), NOT DELE-slug reuse

DELF reading/listening/speaking task formats are DELF's own (compréhension via QCM
over documents; production orale = monologue suivi + exercice en interaction) — not
the Cambridge or DELE shapes. The DELE doc-review's load-bearing finding was that
reusing another exam's slugs ships a wrongly-framed paper (FCE-in-Spanish); reusing
the `dele_*` slugs for French would render **Spanish rubric headings on French
content** (the rubric is keyed by slug, and the DELE slugs carry Spanish
`PART_INSTRUCTIONS` + `parts.json`). So French gets its own slugs, each a documented
vertical slice. Curated highest-signal set for B1/B2 (rarer/visual tasks deferred):

| Skill | New slug | Models on (renderer reuse) | Score key |
|---|---|---|---|
| Reading | `delf_reading_mcq` | `reading_part5` (text + 6 MC questions) | `q1..q6` by option string |
| Reading | `delf_reading_matching` | `reading_part7` / `dele_reading_matching` (texts ↔ statements) | `prompt1..promptN` by text id |
| Listening | `delf_listening_mcq` | `ielts_listening_mcq` (recording + 6 MCQ) | `q1..q6` by option string |
| Listening | `delf_listening_matching` | `listening_part3` (5 monologues → 8 options A-H) | `prompt1..promptN` by letter |
| Speaking | `delf_speaking_monologue` | `ielts_speaking_part2` cue-card long turn (a "monologue suivi") | holistic |
| Speaking | `delf_speaking_interaction` | examiner-led (`speaking_part1`/`speaking_part4` seed shape) — an "exercice en interaction" | holistic |
| Writing | (reuse `writing_part1`/`writing_part2`) | DELE writing path with French specs | writing grader |

Rationale: matches the project's authenticity rule + the IELTS/DELE precedent;
renderers are reused **partId-aware** (the U3a/DELE pattern — `partIdByType[exercise.type]`),
so no new components. Each slug touches the known set (Zod + `schemaByPart` + prompts
+ normalize + scorer + `itemDetails`/`questionNumbers` + renderer registration +
registry `supportedParts` + the prefix-gate helpers + a `history_part_check`
migration + i18n). The cheaper "reuse DELE slugs + localize the rubric per exam" path
was rejected: it asserts DELF==DELE task shapes (false) and leaves `delf` exercises
carrying `dele_*` type strings (a semantic wart).

### KTD3 — Model DELF as per-level exam codes (DELF_B1, DELF_B2); ship two levels first

Mirror DELE_B1/DELE_B2 (and the engine's one-code-per-level assumption baked into
`EXAM_TARGET_LEVEL`, the difficulty descriptors, and the writing specs). Ship
**DELF_B1 + DELF_B2**; **DELF A1/A2** and **DALF C1/C2** are pure-config follow-ups
(a registry entry + the `Record<Exam>` rows + a constraint widen each). Bounds the
`tsc` sweep to two new codes and proves the language axis for a second language
end-to-end.

### KTD4 — fr-FR voices reuse the locale-parameterized voice layer; only the pools + speaking branch are new

`assignBritishVoices(extracts, { locale })`, `fetchVoicePools(locale)`, and the
review-fixed STT/TTS/pronunciation seams all already take a locale. French needs:
(a) `fr-FR` fallback pools in `POOLS_BY_LOCALE` ([voices.ts](../../src/lib/listening/voices.ts)),
(b) an `fr-FR` branch in `examinerVoiceId`/`peerVoiceId` ([speaking.ts](../../src/actions/speaking.ts)),
(c) French gender words in `genderBucket`. The DELF listening generators pass
`{ locale: examVoiceLocale(exam) }` (= `fr-FR`) exactly as the DELE ones do. Verify
the fr-FR roster with one live `fetchVoicePools("fr-FR")` probe; pick natural-tier
voices (Multilingual/standard neural — NOT DragonHD, per the F0-slowness lesson).

### KTD5 — Two additive migrations, applied + verified live (the constraint-drift trap)

Like DELE: one migration widens `history_exam_check` + `profiles_target_exam_check`
for `DELF_B1`/`DELF_B2` (mirrors `0022`); a second widens `history_part_check` for
the six new `delf_*` slugs (mirrors `0023`/`0024`, covering all six at once so later
phases need no DB step). Read the **live** constraint via the Supabase MCP
(`pg_get_constraintdef`) before writing each migration — the committed `.sql` files
are timestamp-versioned live and drift from the repo numbering. Apply via
`apply_migration` (project `sixsfvbsfkokukszmoyt`) and verify with a probe before any
DELF attempt persists.

### KTD6 — KTD8 prefix-gate audit: add `delf_` to every slug helper + the explainable Sets

After adding the slugs to `partSchema`, the silent-failure surfaces `tsc` will NOT
flag must be hand-updated: `isReadingSlug`/`isListeningSlug`/`isSpeakingSlug`
([slugs.ts](../../src/lib/exams/slugs.ts)) gain `dele_`-style `delf_` prefixes (this
single edit routes generation, submit, the speaking review route, worksheets,
`diagnosticSkillForPart`, `mistakeGrouping`, `isListeningExercise`); the
`TEXT_EXPLAINABLE`/`LISTENING_EXPLAINABLE` Sets ([aiExplain.ts](../../src/lib/exercises/aiExplain.ts))
gain the DELF reading/listening slugs; `scoreExercise`, `listeningSegments`,
`PART_NAMES`/`PART_RANGE`/`formatPartLabel`, `ExerciseRenderer`, `PART_OPTIONS`, and
the `partInstructions` inferred-return switch get their cases. The mock guard (already
`examScale !== "cefr" || examLanguage !== "en"` after the DELE review) correctly
excludes DELF with no change.

---

## High-Level Technical Design

The es→language generalization (U1) is the new spine; everything else is the DELE
vertical-slice re-run with `fr`/`fr-FR` values. English + Spanish exams resolve to
their existing strings, so their path is unchanged.

```mermaid
flowchart TD
  REG["exam registry: DELF_B1/B2\n{ scale:cefr, language:'fr', voiceLocale:'fr-FR', family:'delf', supportedParts:[delf_*] }"] --> DESC
  DESC["language descriptor (U1)\nname='French', examinerRole, 'write in French' directive"] --> GEN & GRADE & EXPLAIN & KEYCHK
  REG --> VOICE
  GEN["generation (prompts.ts)\nroleFor + directive read the descriptor"] --> CONTENT["French exercise JSON\n(delf_* slugs)"]
  CONTENT --> SCORE["scoreExercise (delf_* cases)"]
  CONTENT --> VOICE["voice layer (fr-FR pools)\n+ STT/TTS/pron locale (already generalized)"]
  SCORE --> HIST["history insert (exam=DELF_B2, part=delf_*)\n⚠ needs widened exam-check + part-check (KTD5)"]
  HIST --> DIAG["diagnostics → CEFR 'Solid B2' (reused)"]
  GRADE["graders: examiner identity = descriptor"] -.-> CONTENT
  EXPLAIN["aiExplain: taught language = descriptor"] -.-> CONTENT
  KEYCHK["key-check: identity = descriptor"] -.-> CONTENT
```

Build order (phased): **A** foundation + writing (French demoable) → **B** reading →
**C** listening → **D** speaking → **E** exemplars + key-check.

---

## Output Structure

New files (modified files listed per unit):

```
supabase/migrations/
  00NN_exam_check_delf.sql            # widen exam-check for DELF_B1/B2 (U2)
  00NN_delf_part_slugs.sql            # widen history_part_check for the 6 delf_* slugs (U3)
src/lib/exams/
  language.ts                          # the per-language descriptor (U1) — OR fold into registry.ts
src/lib/reading/
  delfReadingExemplars.ts              # French DELF reading exemplars (U6)
src/lib/listening/
  delfListeningExemplars.ts            # French DELF listening exemplars (U6)
src/lib/speaking/
  delfSpeakingExemplars.ts             # French DELF speaking exemplars (U6)
src/lib/writing/
  delfWritingExemplars.ts              # French DELF writing exemplars (U6)
```

No new exercise components — DELF reading/listening reuse the existing renderers made
`partId`-aware; speaking reuses `Speaking.tsx`.

---

## Implementation Units

> Phased: **A** (U1–U2) ships French Writing on a generalized language axis; **B/C/D**
> (U3–U5) add the reading/listening/speaking `delf_*` slugs; **E** (U6) is the French
> authenticity pass. Land U1 green (es/en unchanged) before U2 turns the build red.
> `npx tsc --noEmit` is the per-unit completeness checker for the enforced surfaces;
> the silent surfaces (KTD6) are hand-edited. NO test runner — "tests" are
> tsc/build/`i18n:check` + throwaway node/Azure probes + a manual preview round-trip.

### U1. Language-parameterized axis (generalize es → language; English/Spanish unchanged)

**Goal.** Replace the `examLanguage(exam) === "es"` branches with a per-language
descriptor read from the registry, and add the **French** entry — with **zero
behaviour change for English and Spanish exams**.
**Requirements.** R1, R9 (foundation for R2/R3/R5/R7).
**Dependencies.** None.
**Files.**
- `src/lib/exams/registry.ts` — add `"fr"` to the `ExamLanguage` type; `examLanguageName`
  gains `fr → "French"`; add a per-language descriptor accessor (examiner role/identity
  + content-language name) keyed off `language`, or a small `src/lib/exams/language.ts`.
- `src/lib/gemini/prompts.ts` — `roleFor(exam)` and `buildPrompt`'s `languageDirective`
  read the descriptor (the directive fires for any `language !== "en"` with the right
  language name; English prompt byte-identical, Spanish prompt byte-identical).
- `src/lib/speaking/grade.ts` — `gradeTranscript` + `gradePronunciation` examiner
  identity from the descriptor (es resolves to the current "DELE Spanish…" string).
- `src/lib/exercises/aiCheck.ts` — `keyCheckSystem(language)` generalized to the
  descriptor (es identity unchanged).
- `src/lib/exercises/aiWritingFeedback.ts` — writing-grader examiner identity from the
  descriptor.
- `src/actions/practice.ts` — `buildSimilarMistakePrompt` language branch from the
  descriptor.
- `src/lib/exercises/aiExplain.ts` — `taughtLanguage` already from `examLanguageName`;
  confirm `fr → "French"` flows and the Spanish-specific prompt note generalizes.
- `src/lib/listening/voices.ts` — `genderBucket` gains French gender words (femme,
  dame, présentatrice, …; homme, monsieur, présentateur, …), female-first preserved.
**Approach.** Pure seam-generalization: introduce the descriptor, route each consumer
through it, assert es/en output is identical. No French exam exists yet, so this unit
ships nothing user-visible — it's the refactor that makes U2+ config.
**Execution note.** Characterization-first on the es + en paths: before refactoring,
snapshot (a) a fixed-seed FCE generation prompt, (b) a fixed-seed DELE_B2 prompt +
the DELE examiner-grade identity string, (c) an English + a Spanish answer-explanation;
after, assert all identical (throwaway node probe — no test runner).
**Patterns to follow.** The DELE U1 language-axis work (commit `937f00c`…`882c182`);
the review-fix that generalized the speech locale via `examVoiceLocale`.
**Test scenarios.**
- Covers R1/R9. Fixed-seed FCE + DELE_B2 generation prompts are byte-identical
  before/after. `tsc` + build green.
- Covers R1. DELE_B2 speaking-grade examiner identity string is unchanged ("DELE
  Spanish speaking examiner"); an English exam's grader identity unchanged.
- Covers R9. A throwaway call with a hypothetical `language: "fr"` descriptor yields
  "French" name + a French examiner role (proves parameterization, not a probe of a
  real exam yet).
- Edge: `examLanguageName` returns "French" for fr, "Spanish" for es, "English" for en.
**Verification.** `tsc` + build green; the three characterization snapshots match; no
`=== "es"` language branch remains in the threaded seams (grep).

### U2. DELF_B1/B2 exam codes + Record<Exam> sweep + French Writing + exam-check migration

**Goal.** Add `DELF_B1`/`DELF_B2`, fill every `Record<Exam>` table + exhaustive
`switch (exam)`, ship DELF Writing (French, via the reused writing path), and widen
the exam-check constraints.
**Requirements.** R2, R4, R6, R8, R1.
**Dependencies.** U1.
**Files.**
- `src/lib/exercises/types.ts` — add `DELF_B1`, `DELF_B2` to `EXAM_CODES` (turns `tsc`
  red across the maps below).
- `src/lib/exams/registry.ts` — DELF_B1/B2 entries: `scale:"cefr"`,
  `targetDescriptor:"B1"/"B2"`, `language:"fr"`, `voiceLocale:"fr-FR"`, `family:"delf"`,
  `supportedParts` = the `delf_*` set + `writing_part1`/`writing_part2`, `display`.
- `src/lib/diagnostics/readiness.ts` — `SKILL_WEIGHTS` gains DELF_B1/B2 (`EQUAL_WEIGHTS`);
  CEFR path reused, no scale code.
- `src/lib/mock/timing.ts` — `PAPER_TIME_MIN` DELF_B1/B2 rows (fill the `Record<Exam>`;
  DELF isn't in the mock — the guard excludes it).
- `src/lib/exercises/writing.ts` — DELF_B1/B2 rows in all five tables
  (`WRITING_PART1_GENRE_BY_LEVEL` = `letter`, `WRITING_PART2_GENRES_BY_LEVEL` = `essay`,
  `WRITING_WORD_RANGE`, `WRITING_EXAM_SPECS` with **French** `promptInstruction`/labels,
  `WRITING_LEVEL_RUBRIC` French-CEFR).
- `src/lib/gemini/prompts.ts` — `calibration(exam)` gains genuine **French** B1/B2
  prose (the inferred-return-switch trap — a missing case injects literal "undefined";
  also re-grep `readingWordTarget`/`keyWordLimit` for defensive DELF cases).
- Any other `Record<Exam>` / `switch (exam)` flagged by `tsc`.
- `supabase/migrations/00NN_exam_check_delf.sql` (new) — widen `history_exam_check` +
  `profiles_target_exam_check` to include DELF_B1/B2; apply + verify live (KTD5).
- Settings target-exam enum/list includes the DELF codes (see U7-equivalent surfacing
  folded here — registry-driven).
**Approach.** Mechanical enum-widening driven by `tsc`; French writing is config in
the writing tables (reuses `letter`/`essay`). The migration is the one non-`tsc` step.
**Patterns to follow.** The DELE U2 (`17cb2ef`) — same `Record<Exam>` sweep + the
Spanish writing specs; `0022_exam_check_dele.sql` for the constraint widen.
**Test scenarios.**
- Covers R2/R8. `examSupportsPart("DELF_B2","writing_part1")` true; the registry
  resolves `language:"fr"`, `voiceLocale:"fr-FR"`, `family:"delf"`.
- Covers R6. After the migration, inserting a `history` row with `exam='DELF_B2'`
  succeeds; saving `profiles.target_exam='DELF_B1'` succeeds; an unknown exam fails.
- Covers R2. `generateExerciseAction("DELF_B2","writing_part1")` returns a French
  `letter` brief; `gradeWriting` returns CEFR-band feedback marking a French response.
- Covers R4/R1. A DELF attempt renders "Solid B2" on the CEFR path; Cambridge/IELTS/
  DELE readiness + generation unchanged.
**Verification.** `tsc` + build + `i18n:check` green; exam-check migration applied +
verified live; DELF Writing round-trips on the preview on the CEFR scale.

### U3. DELF Reading task slugs (`delf_reading_mcq` + `delf_reading_matching`) + part-check migration

**Goal.** Two French DELF reading tasks, end-to-end, plus the single part-check
migration covering all six new `delf_*` slugs.
**Requirements.** R2, R5, R6, R8.
**Dependencies.** U1, U2.
**Files.**
- `src/lib/exercises/types.ts` — add the two slugs to `partSchema`; two Zod schemas
  (`delf_reading_mcq` ≈ `part5Zod`; `delf_reading_matching` ≈ `deleReadingMatchingZod`/
  `part7Zod`); add to `exerciseSchema` + `partIdByType`.
- `src/lib/exams/slugs.ts` — `isReadingSlug` += `startsWith("delf_reading_")` (KTD6).
- `src/lib/gemini/schemas.ts` — two JSON contracts + `schemaByPart`.
- `src/lib/gemini/prompts.ts` — `exerciseTypeByPart` += 2; `partInstructions` += 2
  **French** cases (inferred-return — by hand).
- `src/lib/exercises/questionNumbers.ts` — `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS`
  += 2 (French rubric: "COMPRÉHENSION DES ÉCRITS …").
- `src/lib/exercises/generate.ts` — `exerciseTypeByPart` += 2; `normalizeGeneratedPayload`
  branches (reuse the part5/part7 normalize shapes); `validatePartShape` guards.
- `src/lib/exercises/validators.ts` — `scoreExercise` += 2 cases.
- `src/lib/exercises/itemDetails.ts` — `itemKeysForExercise` + `describeExerciseItem`
  += 2; `PART_NAMES`/`PART_RANGE`/`formatPartLabel` += 2.
- `src/lib/exercises/aiExplain.ts` — `TEXT_EXPLAINABLE` += 2.
- `src/components/exercises/ReadingMultipleChoice.tsx` + `MultipleMatching.tsx` —
  confirm `partId`-aware (`partIdByType[exercise.type]`); they already are from U3a, so
  this is just registering the DELF types.
- `src/components/ExerciseRenderer.tsx` — 2 cases.
- `src/lib/exams/registry.ts` — DELF supportedParts already include these (U2).
- `src/components/PracticeSelectorForm.tsx` — `PART_OPTIONS` += 2 (group "reading").
- `supabase/migrations/00NN_delf_part_slugs.sql` (new) — widen `history_part_check`
  for ALL six `delf_*` slugs (reading + listening + speaking, pre-admitting B/C/D);
  apply + verify live (KTD5).
- `messages/{en,ro,es,fr}/practice.json` + `parts.json` — partNames + French rubric
  headings/instructions (identical French across the four catalogs, per R8).
**Approach.** The DELE-reading vertical slice (commit `27c6de0`) with French content
and French rubrics; renderers reused partId-aware.
**Patterns to follow.** DELE reading slugs; `reading_part5`/`reading_part7` shapes.
**Test scenarios.**
- Covers R2. `generateExerciseAction("DELF_B2","delf_reading_mcq")` returns a French
  passage + 6 French MCQs with `correctAnswer` ∈ options; `delf_reading_matching`
  returns French texts + statements mapping to real ids.
- Covers R2 (scoring). All-correct → full marks; a wrong option → that item false
  (assert non-zero `maxScore` — a missed `scoreExercise` case silently scores 0/0).
- Covers R5. A DELF reading explanation keeps the French quoted example French and
  translates the prose to L1 when the toggle is on.
- Covers R6. Probe insert with `part='delf_reading_mcq'` succeeds post-migration.
- Covers R8. `i18n:check` passes; the selector shows DELF reading under the DELF family.
**Verification.** `tsc` + build + `i18n:check` green; migration applied + verified
live; full generate → sit → submit → review → diagnostics for both slugs on the preview.

### U4. DELF Listening task slugs (`delf_listening_mcq` + `delf_listening_matching`) — fr-FR audio

**Goal.** Two French DELF listening tasks with fr-FR synthesized audio.
**Requirements.** R2, R3, R5, R8.
**Dependencies.** U1, U2, U3 (migration).
**Files.**
- `src/lib/exercises/types.ts` — two slugs in `partSchema`; two Zod (`delf_listening_mcq`
  ≈ `deleListeningMcqZod`/`ieltsListeningMcqZod`; `delf_listening_matching` ≈
  `deleListeningMatchingZod`/`listeningPart3Zod`); union + `partIdByType`.
- `src/lib/exams/slugs.ts` — `isListeningSlug` += `startsWith("delf_listening_")` (KTD6).
- `src/lib/listening/voices.ts` — add `fr-FR` fallback pools to `POOLS_BY_LOCALE`
  (natural tier, not DragonHD); `genderBucket` French words landed in U1.
- `src/actions/speaking.ts` — (no listening change; voice locale flows via the generator).
- `src/lib/listening/generate.ts` — two raw Zod + normalize + generate fns mirroring
  the DELE listening generators; dispatcher cases; **pass `{ locale: examVoiceLocale(exam) }`**
  (= fr-FR) to `assignBritishVoices`.
- `src/lib/listening/audioKeys.ts` — `listeningSegments` += 2 cases.
- `src/lib/gemini/{schemas,prompts}.ts`, `src/lib/exercises/{generate,validators,itemDetails,
  questionNumbers,aiExplain}.ts`, `ExerciseRenderer.tsx`, `PracticeSelectorForm.tsx` —
  the same per-slug surfaces as U3 (French rubrics; `IeltsListeningChoice`/
  `ListeningMultipleMatching` reused partId-aware; `LISTENING_EXPLAINABLE` += 2).
- `messages/{en,ro,es,fr}/{practice,parts}.json` — partNames + French rubrics.
**Approach.** The DELE listening slice (commit `0d291b3`) with fr-FR voices.
**Patterns to follow.** DELE listening generators + the partId-aware listening renderers.
**Test scenarios.**
- Covers R2/R3. `generateExerciseAction("DELF_B2","delf_listening_mcq")` returns a
  French recording + 6 French MCQs; on the preview it warms fr-FR audio (French voice
  plays) or degrades to the French transcript.
- Covers R3. `fetchVoicePools("fr-FR")` returns a non-empty fr-FR roster (live Azure
  probe); a baked listening voice is an fr-FR ShortName.
- Covers R2 (scoring). mcq scored by string q1..q6; matching by letter prompt1..promptN
  (assert non-zero maxScore).
- Covers R5. A DELF listening explanation treats French as taught, points to the
  transcript.
**Verification.** `tsc` + build + `i18n:check` green; both slugs round-trip with
fr-FR audio (or transcript fallback) on the preview.

### U5. DELF Speaking task slugs (`delf_speaking_monologue` + `delf_speaking_interaction`) — fr-FR examiner

**Goal.** Two French DELF speaking tasks on the live simulator with an fr-FR examiner
voice and CEFR-band grading.
**Requirements.** R2, R3, R8.
**Dependencies.** U1, U2, U3 (migration).
**Files.**
- `src/lib/exercises/types.ts` — two slugs in `partSchema`; two Zod (`delf_speaking_monologue`
  ≈ `ieltsSpeakingPart2Zod` cue-card / or the examiner-led seed; `delf_speaking_interaction`
  ≈ `speakingPart1Zod`/`speakingPart4Zod` examiner-led seed); union + `partIdByType` +
  the `SpeakingExercise` union.
- `src/lib/exams/slugs.ts` — `isSpeakingSlug` += `startsWith("delf_speaking_")` (KTD6).
- `src/lib/gemini/schemas.ts` — two JSON contracts + `schemaByPart`.
- `src/lib/gemini/prompts.ts` — `exerciseTypeByPart` += 2; `partInstructions` += 2 French cases.
- `src/lib/exercises/questionNumbers.ts` — `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS`
  += 2 ("PRODUCTION ORALE …", AI feedback).
- `src/lib/exercises/generate.ts` — `exerciseTypeByPart` += 2.
- `src/lib/speaking/generate.ts` — two seed generators + dispatcher cases (monologue
  ≈ the DELE monólogo / IELTS cue card; interaction ≈ the examiner-led seed).
- `src/actions/speaking.ts` — `planTurn` cases (monologue = deterministic round-off
  pacing; interaction = examiner-led); `buildSpeakerPrompt` seedContext branches;
  `openingText` cases (tsc-enforced `: string`); `examinerVoiceId`/`peerVoiceId` add
  an `fr-FR` branch (KTD4).
- `src/lib/speaking/persona.ts` — `SPEAKING_FRAMES` (Record<SpeakingPartId>, tsc-enforced)
  += 2 French examiner frames.
- `src/lib/speaking/grade.ts` — `partLabel` cases (tsc-enforced); `gradeTranscript`
  examiner identity already from the U1 descriptor (French).
- `src/components/exercises/Speaking.tsx` — render the monologue cue-card panel + the
  interaction prompt; VAD `maxTurnMs` for the long monologue (like the IELTS/DELE long turn).
- `src/lib/exercises/validators.ts` — `scoreExercise` no-op speaking cases.
- `src/lib/exercises/itemDetails.ts` — `itemKeysForExercise` []/`describeExerciseItem`
  null + `PART_NAMES`/`PART_RANGE`/`formatPartLabel` += 2.
- `ExerciseRenderer.tsx` (→ `<Speaking>`); `PracticeSelectorForm.tsx` `PART_OPTIONS` += 2.
- `messages/{en,ro,es,fr}/{practice,parts}.json` — partNames + French rubrics.
**Approach.** The DELE speaking slice (commit `8d82012`) with fr-FR voices + French frames.
**Patterns to follow.** DELE speaking (`dele_speaking_monologo`/`_photo`); the
`ielts_speaking_part2` deterministic `planTurn` + VAD cap.
**Test scenarios.**
- Covers R2/R3. `generateExerciseAction("DELF_B2","delf_speaking_monologue")` returns
  a French topic card + bullets + round-off; the examiner speaks fr-FR on the preview.
- Covers R3. STT recognizes the French answer as French (the U1/review locale fix:
  `examVoiceLocale(DELF_B2)="fr-FR"` threads into `transcribeSpeech`); grading returns
  CEFR bands with a French examiner identity.
- Covers R3 (pacing). The monologue long turn isn't truncated (raised VAD cap); the
  interaction is examiner-led and converses.
- Covers R8. The speaking review route renders DELF (it uses `isSpeakingSlug` — covered
  by the slugs.ts edit); worksheet correctly excludes DELF speaking.
**Verification.** `tsc` + build + `i18n:check` green; a **live mic** round-trip for both
slugs on the preview (the runtime-sensitive part — French STT + fr-FR voice + grading);
degrades cleanly on Azure rejection.

### U6. French gold exemplars + language-aware key-check (all DELF parts) — ship

**Goal.** DELF generation is authentic per format (R7); full round-trip verified; ship.
**Requirements.** R7, R2, R1.
**Dependencies.** U2, U3, U4, U5.
**Files.**
- `src/lib/reading/delfReadingExemplars.ts`, `src/lib/listening/delfListeningExemplars.ts`,
  `src/lib/speaking/delfSpeakingExemplars.ts`, `src/lib/writing/delfWritingExemplars.ts`
  (new) — one French DELF-format gold exemplar per supported part (`Partial<Record<PartId,string>>`
  + a `delf…ExemplarBlock(part)` returning `""`), mirroring the DELE exemplar modules.
- `src/lib/gemini/prompts.ts` — extend the `buildPrompt` exemplar selection with the
  `delf_*` prefixes + a `language==="fr"` writing-exemplar branch (mirrors the DELE wiring).
- `src/lib/exercises/aiCheck.ts` — add DELF reading-MCQ/cloze cases to
  `collectKeyCheckItems` where a single-answer check applies; the key-check identity is
  French via the U1 descriptor (no further change).
**Approach.** Author exemplars in-app (format-only, copyright-clean), as DELE/IELTS did.
The key-check language-awareness is already done in U1 — this unit just adds the DELF
parts to `collectKeyCheckItems` and wires the exemplars.
**Test scenarios.**
- Covers R7. Each DELF part's built prompt contains its French exemplar block + the
  new-topic instruction (inspect via a probe).
- Covers R7. A `delf_reading_mcq` whose keyed option isn't defensible is rejected by the
  key-check → regenerates.
- Covers R1. English/Spanish exams' prompts are byte-identical (the `fr` branch is gated).
**Verification.** `tsc` + build + `i18n:check` green; spot-checked DELF tasks are
authentic, level-appropriate French; full DELF B1/B2 round-trip on the preview deploy
(test login `test@nexuswork.app` / `NexusDemo2026!`); **ship**.

---

## Scope Boundaries

### In scope
- DELF **B1 + B2** as exam codes, CEFR-scored, all four skills practisable in French.
- The es→language generalization (U1) so the axis is n-language, not es-special-cased.
- Dedicated `delf_*` reading/listening/speaking task slugs; DELF Writing via the reused
  path; fr-FR voices + French STT/assessment (reusing the review-fixed locale seams).
- French gold exemplars + a language-aware key-check; selector/settings/i18n chrome;
  two additive migrations (exam-check + part-check), applied + verified live.

### Deferred to follow-up work
- **DALF (C1/C2)** and **DELF A1/A2** — pure-config follow-ups (registry entry +
  `Record<Exam>` rows + a constraint widen each).
- **A full timed DELF mock** — as the DELE/IELTS mocks are deferred (the mock guard
  already excludes non-English exams after the DELE review).
- **Rarer/visual DELF task types** beyond the curated B1/B2 set.
- **TOEFL (6.7)** — its own plan (new scale + integrated task type), per the scope choice.

### Out of scope (non-goals)
- No new scoring scale (DELF is CEFR-native — reuses the existing path).
- No new exercise components/renderers (reused partId-aware).
- No change to any English/Spanish exam's output, voices, grades, or readiness (R1).
- No BYO-content / word-list / from-text support for DELF (English-gated, like DELE).

---

## Risks & Mitigations

- **🔴 The es→language generalization regresses Spanish (U1).** Six seams move from
  `=== "es"` to a descriptor. Mitigation: characterization-first — snapshot the es + en
  prompt/identity/explanation strings before, assert identical after; the descriptor's
  es/en entries reproduce the current strings exactly.
- **🔴 Silent-failure surfaces ship green (KTD6).** A missed `scoreExercise`/`listeningSegments`/
  `partInstructions`/explainable-Set case compiles clean. Mitigation: the HTD/KTD6 audit
  list is the per-unit checklist; each unit's test scenarios assert the behavioural
  outcome, not just a green build.
- **🔴 Live speaking pacing + French STT (runtime-sensitive).** The monologue long turn
  and French recognition can only be confirmed live. Mitigation: reuse the proven DELE/
  IELTS deterministic `planTurn` + VAD cap; the review-fixed `examVoiceLocale`-driven STT
  threads fr-FR; degrade to transcript/empty-transcript on failure.
- **fr-FR voice availability + tier.** Azure must expose fr-FR neural voices to the key.
  Mitigation: one live `fetchVoicePools("fr-FR")` probe in U4; pick Multilingual/standard
  neural (never DragonHD — the F0-slowness lesson); degrade to transcript on failure.
- **Constraint drift (KTD5).** Committed migration files drift from the timestamp-versioned
  live constraints. Mitigation: read the live `pg_get_constraintdef` before writing each
  migration; verify with a probe insert after applying.
- **DELF format authenticity.** The exact DELF B1/B2 task structures (item counts, task
  types) need confirming against the real exam. Mitigation: U6 gold exemplars anchor the
  format; the curated slug set models the closest existing renderer; exact counts are
  execution-time (mirrors how IELTS/DELE shipped).

---

## System-Wide Impact

- **Second non-English exam** — U1 pays down the es-special-casing so DALF and any future
  language are config. The language descriptor is the reusable artifact.
- **Diagnostics/readiness/mistakes/explanations** gain DELF on the CEFR scale with zero
  new scoring code (CEFR path + the slug-helper-routed `diagnosticSkillForPart`/`mistakeGrouping`/
  `aiExplain` all extend via the `slugs.ts` + Set edits).
- **Audio** fetches fr-FR rosters; the content-hash cache key includes the voiceId, so
  fr-FR clips are a clean partition (no collision with en-GB/es-ES).
- **Two additive migrations** on the shared Supabase DB; existing rows untouched;
  production (no DELF yet) unaffected.
- **i18n**: DELF chrome only; generated French content stays French (R8).

---

## Assumptions (proceeding without further questions)

1. **DELF, not TCF/TEF** — DELF is CEFR-leveled and matches the per-level-code model.
2. **B1 + B2 first** — the two pillar levels; A1/A2 + DALF C1/C2 are config follow-ups.
3. **Dedicated `delf_*` slugs** (KTD2) — authentic DELF formats, not DELE-slug reuse;
   matches what was framed at scope-time ("French task slugs") and the IELTS/DELE precedent.
4. **fr-FR** (metropolitan French) voices for v1; fr-CA is a later config option.
5. **U1 generalizes es→language** rather than adding an `=== "fr"` twin (R9).
6. Phases ship incrementally: A (writing demoable) → B → C → D → E (ship), one commit
   per unit, preview deploy at the phase boundaries.

---

## Open Questions (execution-time)

- Exact DELF B1/B2 task structures per skill (item counts, the compréhension task mix —
  QCM vs vrai/faux-with-justification) — resolve from the DELF spec during U3/U4; the
  curated slugs model the closest renderer.
- Whether `delf_speaking_interaction` is best modeled as a pure examiner-led seed or
  needs a light role-play frame (the DELF "exercice en interaction") — decide in U5 from
  the DELF oral spec; the examiner-led seed is the cheapest authentic fit.
- Which fr-FR voices to curate for the listening "best" pair + the speaking examiner/peer
  (distinct genders) — pick from the live `fetchVoicePools("fr-FR")` roster in U4/U5.
