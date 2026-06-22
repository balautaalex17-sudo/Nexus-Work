---
title: "feat: Spanish DELE exam (Phase 6.5 — first non-English exam)"
type: feat
status: active
date: 2026-06-22
origin: docs/phase-6.md
---

# feat: Spanish DELE exam (Phase 6.5 — first non-English exam)

## Summary

Add **DELE** (Diplomas de Español como Lengua Extranjera) as the platform's first
**non-English** exam, proving the generation/scoring engine is genuinely
language-agnostic. DELE is **CEFR-native** (A1–C2), so it slots into the existing
readiness/scale path with **zero new scoring math** — the one genuinely new axis is
**generation language**: the model must write Spanish content, the listening/speaking
audio must use Spanish (es-ES) voices, and the explanation/grading prompts must treat
**Spanish** (not English) as the language being taught.

Per [docs/phase-6.md](../phase-6.md) §6.5, this is "config + locale, **no new task
types**": DELE reuses the existing Cambridge-shaped part slugs (reading multiple
choice, cloze, listening, writing, speaking) with Spanish content at DELE difficulty,
rather than modeling DELE's own paper anatomy. Authentic DELE-specific task formats
are an explicit later refinement (Scope Boundaries).

Ships **DELE B1 + DELE B2** (the two pillar levels) as exam codes that mirror the
existing one-code-per-level Cambridge pattern; A1/A2/C1/C2 are pure-config
fast-follows. The exam-family **foundation (registry + pluggable scale) already
shipped** with the IELTS work ([src/lib/exams/registry.ts](../../src/lib/exams/registry.ts)),
so this plan consumes it rather than building it.

**Honest headline scope.** "DELE practisable" here means all four DELE skills are
generatable, sittable, scored, and shown in diagnostics on the CEFR scale, **in
Spanish**, at B1/B2, using **authentic DELE task formats** (not Cambridge shapes), and
NOT a full timed DELE mock (deferred, as the IELTS mock is).

---

## Review-driven revisions (2026-06-22, after the 5-persona doc-review)

This plan was revised after a multi-persona doc-review (coherence / feasibility /
scope / adversarial / product) that read the actual code. The decisions:

- **DIRECTION (was KTD3): build REAL DELE task slugs, not reuse Cambridge slugs.**
  The review's load-bearing finding: reusing Cambridge slugs ships an FCE-paper-in-Spanish
  labeled "DELE" — `surfaceConventions()` injects the English FCE rubric into generation
  AND the renderer shows it (with Cambridge question numbers 31-36) above a Spanish
  passage. That contradicts the project value "don't ship a format you can't make
  authentic" and the **IELTS precedent** (IELTS built dedicated `ielts_*` slugs, it did
  NOT reuse Cambridge slugs). So DELE gets its own task-type slugs per the IELTS
  vertical-slice playbook (KTD3 below, rewritten).
- **IELTS persistence bug FIXED (was KTD4).** The review confirmed the live
  `history_exam_check`/`profiles_target_exam_check` rejected `IELTS_A`/`IELTS_GT` — every
  IELTS submit graded then failed the INSERT. **Migration `0021_widen_exam_check_ielts.sql`
  is applied live + committed (cf4ec6a).** DELE codes get their own widen in U2.
- **Six technical fixes folded into the units (the "tsc-green-but-broken" class the review
  found):** see KTD6.

---

## Problem Frame

The engine is **language-agnostic in spirit but English-coupled in code** at three
seams that IELTS (also English) never exercised:

1. **Generation is implicitly English.** `roleFor(exam)` in
   [src/lib/gemini/prompts.ts](../../src/lib/gemini/prompts.ts) returns an English
   "Cambridge/IELTS exam writer" role, and no prompt anywhere instructs an output
   language — every generated passage, question, and transcript comes out English by
   default. There is no `language` axis.

2. **Audio is en-GB-hardcoded.** [src/lib/azure/voiceCatalog.ts](../../src/lib/azure/voiceCatalog.ts)
   `fetchBritishVoicePools()` reads `AZURE_VOICE_LANG ?? "en-GB"` (a **global env**,
   not per-exam) and filters `v.Locale !== "en-GB"`; the speaking examiner/peer
   voices in [src/actions/speaking.ts](../../src/actions/speaking.ts) hardcode
   `en-GB-…` ShortNames. A learner who practises FCE (en-GB) and DELE (es-ES) in the
   same app needs the voice locale to be a property of the **exam**, not a global.

3. **The explanation/grading prompts assume English is the taught language.**
   [src/lib/exercises/aiExplain.ts](../../src/lib/exercises/aiExplain.ts) instructs
   "keep any English words shown in quotes in English — they are the language being
   taught"; for a Spanish exercise the quoted examples are Spanish and must stay
   Spanish. The writing/speaking graders and the key-check
   ([src/lib/exercises/aiCheck.ts](../../src/lib/exercises/aiCheck.ts)) self-identify
   as "Cambridge English examiner".

Two facts make DELE much smaller than it first appears, and one fact makes it
larger:

- **Smaller (a): CEFR-native.** DELE is graded on CEFR levels, exactly like Cambridge.
  `bandForAccuracy` ([readiness.ts](../../src/lib/diagnostics/readiness.ts)) already
  returns "Strong B2" for any `scale: "cefr"` exam — **no new scale, no new readiness
  math, no new diagnostics code.**
- **Smaller (b): reuse the part slugs.** Per the doc's MVP framing, DELE reuses the
  Cambridge reading/cloze/listening/writing/speaking slugs with Spanish content at
  DELE difficulty — **no new `partSchema` slugs, no new Zod schemas, no
  `history_part_check` migration.**
- **Larger: a DB exam-check constraint blocks new exam codes (and already silently
  blocks IELTS).** The live `history_exam_check` and `profiles_target_exam_check`
  constraints permit **only** `('KET','PET','FCE','CAE','CPE')` — verified live, they
  do **not** include `IELTS_A`/`IELTS_GT`. So adding DELE codes requires a migration,
  and the same migration fixes a **latent shipped IELTS persistence bug** (see KTD4).

Adding an exam value to `EXAM_CODES` turns `tsc` red at every `Record<Exam>` table
and exhaustive `switch (exam)` until DELE is fully wired — the documented
compiler-completeness checklist. But (as the IELTS expansion proved) `tsc` does **not**
cover string-prefix gates, runtime DB constraints, or English-assuming prompt copy —
those are audited explicitly here.

---

## Requirements

- **R1.** Cambridge (KET/PET/FCE/CAE/CPE) and IELTS produce byte-identical generated
  output, voices, explanations, grades, and readiness numbers after this plan. No
  regression to any existing exam.
- **R2.** A learner can generate, sit, submit, and review DELE B1 and B2 papers in
  reading, cloze/use-of-language, listening, writing, and speaking, with **all
  exercise content in Spanish** at the correct CEFR difficulty.
- **R3.** DELE listening and speaking audio is synthesized with **Spanish (es-ES)**
  Azure voices, served from the existing content-hash cache and seekable player,
  degrading to the transcript / text-only grade on any audio failure (the documented
  fallback — never Web Speech).
- **R4.** DELE attempts surface in diagnostics on the **CEFR scale** ("Solid B2"
  etc.) with zero new scoring code — reusing the existing readiness path.
- **R5.** Answer explanations (Phase 1) for a DELE exercise treat **Spanish** as the
  language being taught (Spanish examples stay Spanish), while still translating the
  surrounding explanation into the learner's native language (L1) when that toggle is on.
- **R6.** A migration widens `history_exam_check` and `profiles_target_exam_check` to
  admit the IELTS **and** DELE codes; it is additive (every existing row keeps
  validating) and **fixes the latent IELTS persistence bug** (IELTS attempts can
  currently not be inserted).
- **R7.** DELE generation is authentic per format: one Spanish gold exemplar per
  supported part injected into the prompt (copy-format, new-topic), plus a
  creation-time key-check tuned for Spanish.
- **R8.** No generated Spanish content (passages, questions, options, transcripts,
  model answers, AI feedback) is wrapped in i18n `t()`; only chrome/labels (the DELE
  selector entry + blurb) are localized across all four UI locale catalogs, and
  `npm run i18n:check` passes.
- **R9.** The English-preserving refactor (language axis + voice-locale param) leaves
  every English exam's generation, voice assignment, and explanations unchanged —
  verified by characterization snapshots before/after.

---

## Key Technical Decisions

### KTD1 — Generation language is a registry property threaded through the pipeline, not a global

Add `language` (BCP-47-ish, `"en"` | `"es"`) and `voiceLocale` (`"en-GB"` | `"es-ES"`)
to `ExamRegistryEntry` ([registry.ts](../../src/lib/exams/registry.ts)). Every English
exam declares `language: "en"`, `voiceLocale: "en-GB"` (behaviour-preserving). The
language flows to exactly four consumers, each currently English-assuming:

- **Generation** ([prompts.ts](../../src/lib/gemini/prompts.ts)): `roleFor(exam)`
  becomes registry-driven (a Spanish DELE examiner role for `language: "es"`), and
  `buildPrompt` appends an explicit "**write ALL content in Spanish**" instruction
  for non-English exams. English exams get no such line (identical prompt).
- **Audio** ([voiceCatalog.ts](../../src/lib/azure/voiceCatalog.ts) +
  [src/lib/listening/voices.ts](../../src/lib/listening/voices.ts) +
  [speaking.ts](../../src/actions/speaking.ts)): the voice roster fetch takes a
  `locale` param (default `"en-GB"`), and listening/speaking pass
  `examEntry(exam).voiceLocale`.
- **Explanations** ([aiExplain.ts](../../src/lib/exercises/aiExplain.ts)): the
  "language being taught" becomes the exam's `language`, not a hardcoded "English".
- **Grading** ([aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts),
  [src/lib/speaking/grade.ts](../../src/lib/speaking/grade.ts),
  [aiCheck.ts](../../src/lib/exercises/aiCheck.ts)): the examiner self-identity and
  "mark this Spanish answer" framing become language-aware.

Rationale: the language axis is the whole point of the first non-English exam and
will be reused verbatim by French (6.6) and any future language. Putting it on the
registry (already the single source of per-exam facts) keeps it from scattering into
`exam === "…"` branches. **The riskiest seam is the voice layer** — it is the only
one where English behaviour could silently change, so it carries the characterization
guard (R9).

### KTD2 — Model DELE as per-level exam codes (DELE_B1, DELE_B2), mirroring Cambridge; ship two levels first

The engine ties one `exam` code to one CEFR level (`EXAM_TARGET_LEVEL`, the difficulty
descriptors, the writing specs are all per-exam) — KET=A2 … CPE=C2 ARE Cambridge's
per-level codes. DELE's six levels are genuinely different papers, so they map onto
the **same** per-level-code pattern: `DELE_B1` (targetDescriptor "B1") and `DELE_B2`
("B2"). Ship **B1 + B2** (the two highest-demand DELE levels) in this plan; A1/A2/C1/C2
are pure-config follow-ups (a registry entry + the Record<Exam> rows + one constraint
widen each). Rationale: bounds the `tsc` sweep to two new codes, mirrors the existing
mental model (an exam = a level), and B1/B2 prove the language axis end-to-end. A
single-`DELE`-code-with-a-`level`-field alternative was rejected: it breaks the
exam→level assumption baked into `EXAM_TARGET_LEVEL`, the difficulty table, and the
writing specs, forcing a larger refactor than two extra enum values.

### KTD3 — Build DELE-specific task slugs (the IELTS vertical-slice playbook), not Cambridge-slug reuse

DELE gets its **own** `partSchema` slugs for the signature DELE task formats, each a
documented vertical slice (one slug → fill every `Record<PartId>` / exhaustive switch →
`tsc` green), exactly as IELTS did. A curated, highest-signal set for B1/B2 (rarer
tasks deferred):

- **Reading** (`Comprensión de lectura`): `dele_reading_matching` (DELE Tarea de
  *relacionar* — match N short texts/people to statements), `dele_reading_gapped`
  (insert removed fragments into a text), `dele_reading_cloze` (MC grammar/vocab cloze).
- **Writing** (`Expresión escrita`): `dele_writing_carta` (Tarea 1 — a letter/email
  responding to an input), `dele_writing_ensayo` (Tarea 2 — an opinion/argument text).
  These reuse the writing grade path (CEFR rubric) with Spanish specs + a Spanish genre.
- **Listening** (`Comprensión auditiva`): `dele_listening_mcq` (MC over a monologue/
  dialogue), `dele_listening_matching` (match speakers to statements). Reuse the audio
  pipeline (es-ES voices, KTD1) + a `listeningSegments` case each.
- **Speaking** (`Expresión oral`): `dele_speaking_monologo` (present/argue a topic) and
  `dele_speaking_photo` (describe a photo + examiner conversation) on the live simulator.

Each new slug touches the known set (Zod + `schemaByPart` + prompts + `normalize` +
scorer + `itemDetails`/`questionNumbers` + renderer + registry `supportedParts` + the
`partSchema`/`history_part_check` migration + i18n). Rationale: matches the project's
authenticity rule and the IELTS precedent; `tsc` is the per-slug completeness checker.
This is more work than slug-reuse but the language axis (KTD1) — the reusable,
jury-impressive part — is identical, and it avoids shipping an FCE-paper-in-Spanish.
**KTD8 audit applies:** every new slug must be added to the prefix-gate helpers
([src/lib/exams/slugs.ts](../../src/lib/exams/slugs.ts) `isReadingSlug`/`isListeningSlug`/
`isSpeakingSlug`), the `aiExplain` explainable Sets, and the worksheet/print routes — the
silent-failure surface `tsc` does NOT cover (the durable Phase-6 lesson).

### KTD4 — One migration widens the exam-check constraints for BOTH DELE and IELTS (fixes a latent shipped bug)

The live `history_exam_check` and `profiles_target_exam_check` constraints permit only
the 5 Cambridge codes (**verified live** via the Supabase MCP — they do NOT include
`IELTS_A`/`IELTS_GT`). So:

- Adding DELE codes **requires** a migration (unlike the doc's "config only" framing).
- The shipped IELTS feature has a **latent persistence bug**: an `INSERT` into
  `history` with `exam = 'IELTS_A'` (any IELTS attempt) or saving IELTS as
  `profiles.target_exam` is **rejected by the DB check** at runtime. It never
  surfaced because the IELTS save-paths were runtime-unverified, but it is real and
  `tsc`/build cannot catch it (runtime DB rejection).

**Decision:** migration `0021` drops + re-adds both constraints with the full set
`(5 Cambridge + IELTS_A + IELTS_GT + DELE_B1 + DELE_B2)`. Additive (no existing row
fails). Apply live via Supabase MCP `apply_migration` (project `sixsfvbsfkokukszmoyt`)
and **verify with a probe insert** before any DELE/IELTS attempt is persisted (the
documented "local migration file existing ≠ applied" + "verify the live constraint"
traps). This unit also retro-fixes IELTS, so it is worth landing early regardless of
DELE.

### KTD5 — Authenticity rigor in Spanish: gold exemplars + key-check, exemplars authored in-app

Mirror the IELTS exemplar approach: one Spanish DELE-format gold exemplar per
supported part, authored in-app (format-only, "copy the format, write a new item on a
new topic"), injected via the existing exemplar-selection in `buildPrompt`. The
key-check ([aiCheck.ts](../../src/lib/exercises/aiCheck.ts)) is generalized so its
examiner identity and "mark this answer" framing are language-aware (it already judges
answers against provided text, which is largely language-agnostic; only the English
self-identity copy changes). The generalized multi-exam bake-off harness
(`active/cambridge-bakeoff/`) is **deferred** — inline exemplars + key-check are the
shippable authenticity layer, consistent with how IELTS shipped.

### KTD6 — Six "tsc-green-but-broken" seams the doc-review found, folded into U1/U2

The first draft said the language "flows to exactly four consumers." The review proved
that undercounts. All six are server-side defaults that compile green but emit English
content/voices into a Spanish exam — none `tsc`-caught:

1. **Three more English-hardcoded generation prompts:** `buildContextualDrillPrompt`
   ([practice.ts](../../src/actions/practice.ts) ~:489, word-list drill),
   `buildSimilarMistakePrompt` (~:715, the whole Phase-3 drilling/review system), and
   `buildFromTextPrompt` ([generateFromText.ts](../../src/lib/exercises/generateFromText.ts)
   :27, which **bypasses `buildPrompt`**); plus `aiClassify.ts` self-IDs "Cambridge English
   examiner". **Decision: gate BYO-content / from-text / word-list to `language: "en"` for
   v1** (they already have Cambridge-only `EXAMS` arrays); thread `examLanguage` into the
   similar-mistake drill + classifier so DELE drilling stays Spanish.
2. **Grader identity selected by `scale`, not `language`:** `writingRubricSpec`/
   `speakingRubricSpec` dispatch on `examScale === "ielts_9band"`, so DELE (cefr) →
   `CAMBRIDGE_RUBRIC` → "Cambridge English examiner" marking Spanish. **Fix: a
   `language`/`examinerLabel`/feedback-language axis on the rubric spec (a Spanish-CEFR
   spec); `aiCheck.ts` `SYSTEM_PROMPT` (English-specific "British vs American spelling")
   becomes language-aware.**
3. **`calibration(exam)` is per-Cambridge-code English prose with an inferred return type**
   — a missing DELE case returns `undefined` (NOT `tsc`-caught) → injects literal
   `"undefined"`. **Fix: author Spanish B1/B2 calibration prose (U2); grep every
   `switch (exam)` inferred-return switch (`calibration`, `keyWordLimit`, `readingWordTarget`).**
4. **Voice fallback pools are en-GB-only** ([voices.ts](../../src/lib/listening/voices.ts)
   :18-42) + `AZURE_VOICE_NARRATOR` global env → a transient Azure failure bakes British
   voices into a Spanish exercise. **Fix: locale-parametrize the fallback pools + env
   overrides; plumb exam→locale through the six `assignBritishVoices` callers and
   `examinerVoiceId`/`peerVoiceId`/`synthesizeText` (speaking has no baking → a same-text
   examiner line cache-collides and serves the English clip).**
5. **The selector groups families by `scale`** ([PracticeSelectorForm.tsx](../../src/components/PracticeSelectorForm.tsx)
   :73-77) → DELE (cefr) lands in the **Cambridge tab**. **Fix: regroup by `language` (or a
   new registry `family` field).**
6. **Per-part rubric/numbering is English+Cambridge** — handled by KTD3's new DELE slugs
   (each gets its own Spanish headings/instructions/numbering), not slug-reuse.

---

## High-Level Technical Design

Where the new `language` / `voiceLocale` registry properties plug into the existing
pipeline (English exams resolve to `en` / `en-GB`, so their path is unchanged):

```mermaid
flowchart TD
  REG["exam registry entry\n{ scale, language, voiceLocale, supportedParts }"] --> GEN
  REG --> VOICE
  REG --> EXPLAIN
  REG --> GRADE
  GEN["generation (prompts.ts)\nroleFor + 'write in {language}'"] --> CONTENT["Spanish exercise JSON\n(reused Cambridge slugs)"]
  CONTENT --> SCORE["scoreExercise + verifyAlternativeAnswers\n(language-agnostic, reused)"]
  CONTENT --> VOICE["voice roster fetch(locale)\nlistening + speaking → es-ES voices"]
  SCORE --> HIST["history insert (exam = DELE_B2)\n⚠ needs widened history_exam_check (KTD4)"]
  HIST --> DIAG["diagnostics\nCEFR scale → 'Solid B2' (reused, no new math)"]
  EXPLAIN["aiExplain\ntaught language = {language}"] -.-> CONTENT
  GRADE["writing/speaking graders + key-check\nexaminer identity = {language}"] -.-> CONTENT
```

---

## Output Structure

New files introduced (modified files listed per unit):

```
supabase/migrations/
  0021_exam_check_dele_ielts.sql        # widen history_exam_check + profiles_target_exam_check (U2/KTD4)
src/lib/reading/
  deleReadingExemplars.ts                # Spanish DELE reading/cloze exemplars (U4)
src/lib/listening/
  deleListeningExemplars.ts              # Spanish DELE listening exemplars (U4)
src/lib/writing/
  deleWritingExemplars.ts                # Spanish DELE writing exemplars (U4)
```

DELE reuses every existing exercise component, renderer, scorer, and the speaking
runtime unchanged (KTD3) — no new components.

---

## Implementation Units

> U1 is the behaviour-preserving English refactor (the shared language axis). U2
> lights up DELE via the enum + migration. U3–U4 are the Spanish content + authenticity.
> U5 surfaces and ships. Land U1 green (English unchanged) before U2 turns the build red.

### U1. Generation-language axis + voice-locale generalization (English-preserving)

**Goal.** Introduce `language` + `voiceLocale` on the exam registry and thread them
through generation, audio, explanation, and grading — with **zero behaviour change for
English exams**.
**Requirements.** R1, R9 (foundation for R2/R3/R5).
**Dependencies.** None.
**Files.**
- `src/lib/exams/registry.ts` — add `language: "en" | "es"` and `voiceLocale: string`
  to `ExamRegistryEntry`; all 7 existing exams declare `"en"` / `"en-GB"`. Add
  `examLanguage(exam)` + `examVoiceLocale(exam)` accessors.
- `src/lib/gemini/prompts.ts` — `roleFor(exam)` reads the registry (English role
  unchanged for `en`); `buildPrompt` appends an explicit target-language instruction
  only when `language !== "en"` (English prompt byte-identical).
- `src/lib/azure/voiceCatalog.ts` — `fetchBritishVoicePools()` → a locale-parametrized
  `fetchVoicePools(locale = "en-GB")` (keep a thin `fetchBritishVoicePools` wrapper or
  update call sites); the `Locale` filter and cache key become locale-aware (cache per
  locale).
- `src/lib/listening/voices.ts` — `assignBritishVoices` takes the locale (from the
  exam) so listening voices match the exam; default path stays en-GB.
- `src/actions/speaking.ts` — `examinerVoiceId()`/`peerVoiceId()` become locale-aware
  (English ShortNames unchanged for en-GB exams).
- `src/lib/exercises/aiExplain.ts` — the "language being taught" string is derived
  from the exam's `language` (English exams keep the exact current copy).
**Approach.** Pure seam-widening: add an optional parameter / registry lookup that
**defaults to the current English value** everywhere, so no English call path changes.
The voice layer is the one place behaviour could drift — treat it characterization-first.
**Execution note.** Characterization-first on the English path: before refactoring,
snapshot (a) a generated FCE reading exercise JSON, (b) the en-GB voice pool + a
listening voice assignment for a fixed seed, (c) an English answer-explanation for a
fixed item; after refactoring, assert all three are identical (throwaway node probe —
no test runner; CLAUDE.md).
**Patterns to follow.** The IELTS registry generalization (the `scale` field added the
same way); the `surfaceConventions`/`roleFor` exam branching already in prompts.ts.
**Test scenarios.**
- Covers R1/R9. A fixed-seed FCE generation prompt string is byte-identical before/after.
- Covers R1/R9. `fetchVoicePools("en-GB")` returns the same roster the old
  `fetchBritishVoicePools()` did; a listening voice assignment for a fixed exercise is
  unchanged.
- Covers R1/R9. An English answer-explanation prompt is byte-identical before/after.
- Edge: `fetchVoicePools("es-ES")` returns a non-empty es-ES roster (proves the param
  works) — a live Azure probe, not a unit test.
**Verification.** `tsc` + build green; the three characterization snapshots match;
no `exam === "…"` language branch leaks into a hot path.

### U2. DELE exam codes + fill every Record<Exam> + constraint migration

**Goal.** Add `DELE_B1`/`DELE_B2` to the exam enum, fill every `Record<Exam>` table
and exhaustive `switch`, and widen the DB exam-check constraints (fixing IELTS too).
**Requirements.** R2, R4, R6 (KTD4), R1.
**Dependencies.** U1.
**Files.**
- `src/lib/exercises/types.ts` — add `DELE_B1`, `DELE_B2` to `EXAM_CODES` (turns `tsc`
  red across the maps below).
- `src/lib/exams/registry.ts` — DELE_B1/B2 entries: `scale: "cefr"`,
  `targetDescriptor: "B1"/"B2"`, `language: "es"`, `voiceLocale: "es-ES"`,
  `supportedParts` = the Cambridge-slug subset (KTD3), `display` (title "DELE B1/B2").
- `src/lib/diagnostics/readiness.ts` — `SKILL_WEIGHTS` gains DELE_B1/B2 (`EQUAL_WEIGHTS`);
  no scale/band code changes (CEFR path reused).
- `src/lib/mock/timing.ts` — `PAPER_TIME_MIN` gains DELE_B1/B2 rows (reuse the
  PET/FCE timings; DELE is not in the mock yet, but the `Record<Exam>` must be filled).
- `src/lib/exercises/writing.ts` — DELE_B1/B2 rows in `WRITING_PART1_GENRE_BY_LEVEL`,
  `WRITING_PART2_GENRES_BY_LEVEL`, `WRITING_WORD_RANGE`, `WRITING_EXAM_SPECS`,
  `WRITING_LEVEL_RUBRIC` (Spanish DELE writing specs; see U3 for the rubric content).
- Any other `Record<Exam>` / exhaustive `switch (exam)` flagged by `tsc` (grep
  `switch (exam)` — KTD-style audit; the IELTS expansion found inferred-return
  switches that compile as `undefined` rather than erroring — confirm each is handled).
- `supabase/migrations/0021_exam_check_dele_ielts.sql` (new) — drop + re-add
  `history_exam_check` and `profiles_target_exam_check` with
  `(KET,PET,FCE,CAE,CPE,IELTS_A,IELTS_GT,DELE_B1,DELE_B2)`. Apply live via Supabase MCP
  + verify with a probe insert/rollback.
- Settings target-exam: the `target_exam` zod/enum and the Settings exam list include
  the DELE codes (so a learner can set DELE as their goal) — see U5 for the UI.
**Approach.** Mechanical enum-widening driven by `tsc`. The migration is the one
non-`tsc` step — it must be applied AND verified live before any DELE attempt persists.
**Patterns to follow.** The IELTS `EXAM_CODES` widening (same `Record<Exam>` sweep);
`0006_add_lower_cambridge_exams.sql` (the exact drop/re-add constraint pattern);
`0020_ielts_parts.sql` (live-apply + verify discipline).
**Test scenarios.**
- Covers R2. `examSupportsPart("DELE_B2","part5")` is true; the registry resolves
  `language: "es"`, `voiceLocale: "es-ES"`.
- Covers R6/KTD4. After the migration, inserting a `history` row with
  `exam = 'DELE_B2'` AND one with `exam = 'IELTS_A'` both succeed; an unknown exam
  still fails the check; an existing Cambridge row still validates.
- Covers R4. A DELE attempt's readiness label renders "Solid B2" via the existing
  CEFR path (no new code).
- Covers R1. Cambridge/IELTS readiness + generation unchanged.
**Verification.** `tsc` + build green; migration applied + verified live (DELE and
IELTS inserts succeed); diagnostics shows a DELE attempt on the CEFR scale.

### U3. Spanish generation content — prompts, difficulty, writing rubric, language-aware grading

**Goal.** Make DELE generation produce authentic Spanish content at B1/B2, and make
the graders/explanations mark Spanish correctly.
**Requirements.** R2, R5.
**Dependencies.** U1, U2.
**Files.**
- `src/lib/gemini/prompts.ts` — the DELE examiner role (a "DELE examiner / Instituto
  Cervantes-style" Spanish writer); the difficulty descriptor for DELE_B1/B2 (reuse
  the CEFR B1/B2 calibration — it describes the level, which is language-agnostic); the
  per-part instructions are reused (Cambridge slugs) but now carry the U1 "write in
  Spanish" instruction.
- `src/lib/exercises/writing.ts` — `WRITING_LEVEL_RUBRIC` DELE entries: CEFR-anchored
  Spanish writing marking (the existing 0–5 Cambridge-style criteria are CEFR-shaped
  and reusable; phrase them for DELE). DELE writing task shapes reuse email/letter/essay
  genres with Spanish briefs.
- `src/lib/exercises/aiExplain.ts` — taught-language = Spanish for DELE (from U1);
  confirm the L1-translation path still translates the *surrounding* explanation into
  the learner's native language while keeping the Spanish examples Spanish.
- `src/lib/speaking/grade.ts` / `src/lib/exercises/aiWritingFeedback.ts` /
  `src/lib/exercises/aiCheck.ts` — examiner self-identity becomes language-aware
  (a Spanish examiner marking Spanish), driven by the exam's `language`.
**Approach.** Almost all of this is prompt copy now parameterized by `language`
(U1). The DELE difficulty is the existing CEFR B1/B2 descriptor; the only genuinely
new prose is the Spanish examiner role + the DELE writing rubric wording.
**Patterns to follow.** `roleFor` IELTS branch; the IELTS writing rubric
generalization (`writingRubric.ts` / `WRITING_LEVEL_RUBRIC`); the aiExplain L1 layer.
**Test scenarios.**
- Covers R2. `generateExerciseAction("DELE_B2","part5")` returns a reading exercise
  whose passage + questions are in Spanish at ~B2.
- Covers R2. A DELE writing task brief is Spanish; `gradeWriting` returns CEFR-band
  feedback marking a Spanish response.
- Covers R5. An answer explanation for a DELE item keeps the Spanish quoted example in
  Spanish and translates the explanation into the learner's L1 when the toggle is on.
- Edge: an English-exam explanation/grade is unchanged (R1).
**Verification.** `tsc` + build green; spot-checked DELE reading/writing are Spanish,
level-appropriate, and correctly marked; English unchanged.

### U4. Spanish gold exemplars + key-check tuning

**Goal.** DELE generation is authentic per format (R7).
**Requirements.** R7.
**Dependencies.** U3.
**Files.**
- `src/lib/reading/deleReadingExemplars.ts`,
  `src/lib/listening/deleListeningExemplars.ts`,
  `src/lib/writing/deleWritingExemplars.ts` (new) — one Spanish DELE-format gold
  exemplar per supported part, "copy the format, write a new item".
- `src/lib/gemini/prompts.ts` — extend the exemplar-selection in `buildPrompt` to pick
  the DELE exemplar for `language: "es"` exams (mirrors the `ielts_reading_`/
  `ielts_listening_` prefix selection already there).
- `src/lib/exercises/aiCheck.ts` — confirm the key-check's deterministic guards
  (verbatim-in-passage for cloze/completion) work for Spanish (they are
  string-comparison, language-agnostic); the model-based audit identity is Spanish
  (from U3).
**Approach.** Author the exemplars in-app (as the IELTS speaking/reading/listening
exemplars were), not Firecrawl-scraped — faster and copyright-clean.
**Test scenarios.**
- Covers R7. Each DELE part's prompt injects its Spanish exemplar and instructs a
  new-topic Spanish generation.
- Covers R7. The cloze/completion verbatim guard rejects a Spanish answer not present
  in the Spanish passage.
**Verification.** Spot-checked DELE tasks look authentic and are level-appropriate
Spanish; key-check catches malformed Spanish keys.

### U5. Surfacing — selector, settings, i18n — and ship

**Goal.** DELE is visible and selectable; chrome is localized; full round-trip verified.
**Requirements.** R2, R8.
**Dependencies.** U2, U3, U4.
**Files.**
- `src/components/PracticeSelectorForm.tsx` — DELE appears in the exam-first selector
  under a Spanish/DELE family (the part list is already registry-filtered via
  `supportedParts`; add the family grouping for the two DELE codes).
- `src/lib/exams/registry.ts` — DELE `display.blurbKey` (e.g. `dele`) for the selector
  blurb; confirm `EXAM_ORDER` surfaces DELE.
- Settings ([src/components/SettingsForm.tsx] + the `target_exam` schema) — the
  target-exam picker lists DELE B1/B2.
- `messages/{en,ro,es,fr}/practice.json` — the DELE exam blurb(s) + family label
  ("DELE" / Spanish) chrome keys (R8). No generated Spanish content is translated.
- `scripts/check-i18n-parity.mjs` is the guard (run, don't edit).
**Approach.** Registry-driven surfacing, exactly like the IELTS selector entries.
**Test scenarios.**
- Covers R2. Selecting DELE B2 shows the reading/cloze/listening/writing/speaking
  parts; a full generate → sit → submit → review → diagnostics round-trip works and
  the attempt aggregates on the CEFR scale.
- Covers R8. `npm run i18n:check` passes; the selector shows a localized DELE entry.
- Covers R3. A DELE listening exercise synthesizes es-ES audio (or degrades to the
  transcript); a DELE speaking session uses an es-ES examiner voice.
**Verification.** Full DELE round-trip on the preview deploy (test login
`test@nexuswork.app` / `NexusDemo2026!`); `tsc` + build + `i18n:check` green; **ship**.

---

## Scope Boundaries

### In scope
- DELE **B1 + B2** as exam codes, CEFR-scored, all four skills practisable in Spanish.
- The generation-language axis (registry `language`/`voiceLocale`) threaded through
  generation, audio (es-ES voices), explanations, and grading — English-preserving.
- The exam-check constraint migration (DELE + IELTS), fixing the latent IELTS bug.
- Spanish gold exemplars + key-check per supported part; selector/settings/i18n chrome.

### Deferred to follow-up work
- **DELE A1/A2/C1/C2** — pure-config follow-ups (registry entry + Record<Exam> rows +
  one constraint widen each).
- **Authentic DELE-specific task formats** (DELE's own reading-matching, cloze, and
  speaking structures) — would add `partSchema` slugs the way IELTS did. v1 reuses
  Cambridge slugs with Spanish content (KTD3).
- **A full timed DELE mock** (multi-paper sitting) — as the IELTS mock is deferred.
- **SIELE** (the single multilevel Spanish test) — a different scoring model.
- **The generalized multi-exam bake-off harness** — inline exemplars + key-check ship now.
- **French DELF (6.6)** and **TOEFL (6.7)** — separate plans (per the scope choice).

### Out of scope (non-goals)
- No new scoring scale (DELE is CEFR-native — reuses the existing path).
- No new exercise components or renderers (Cambridge slugs reused).
- No change to any English exam's generated output, voices, or grades (R1).

---

## Risks & Mitigations

- **🔴 Latent IELTS persistence bug (KTD4).** The live exam-check constraints reject
  IELTS already; DELE inserts would fail the same way. Mitigation: U2's migration
  widens both constraints for IELTS **and** DELE; verify live with probe inserts before
  persisting any attempt. Land U2 early — it retro-fixes IELTS.
- **🔴 Voice-layer regression (R9).** The voice catalog is en-GB-hardcoded; the
  locale-param refactor could change English voice assignment. Mitigation: U1 is
  characterization-first — snapshot the en-GB roster + a fixed listening assignment
  before/after and assert identical; the locale defaults to en-GB everywhere.
- **Spanish CEFR-fit drift.** The model may write Spanish that is off-level (too
  formal/informal for B1 vs B2). Mitigation: the CEFR difficulty descriptor + the
  Spanish gold exemplar per part anchor the level; spot-check before shipping.
- **es-ES voice availability.** Azure must expose es-ES neural voices to the key.
  Mitigation: confirm with a live `fetchVoicePools("es-ES")` probe in U1 (Azure exposes
  the full es-ES roster like en-GB); degrade to transcript on any failure (R3).
- **`tsc`-green-but-broken prefix gates.** As the IELTS expansion proved, string
  gates and DB constraints are not `tsc`-checked. Mitigation: KTD4 (constraint) + the
  U2 audit of every `switch (exam)`; DELE adds no new slug so the `startsWith`
  slug-gates are not re-exercised.
- **Migration file vs live drift.** Committed migrations (0012+) are timestamp-versioned
  live and may not match the files. Mitigation: read the live constraint via Supabase
  MCP before writing the migration (already done for this plan); verify after applying.

---

## System-Wide Impact

- **First non-English exam** — the language axis (U1) is reused verbatim by French
  (6.6) and any future language; this plan is the foundation that makes 6.6 "almost
  free".
- **Diagnostics/readiness** gain DELE on the CEFR scale with zero new code (CEFR path
  reused); a mixed-exam learner (FCE + DELE) renders each on its own level naturally.
- **Audio** now fetches per-locale voice rosters; the content-hash cache key already
  includes the voiceId, so es-ES clips are a natural cache partition (no collision with
  en-GB clips).
- **One additive migration** (0021) on the shared Supabase DB; it also fixes IELTS, so
  production benefits even before DELE ships. Cambridge rows untouched.
- **i18n**: DELE selector/settings chrome only; all generated Spanish content stays
  Spanish (R8). Run `npm run i18n:check` at ship.

---

## Assumptions (proceeding without further questions)

1. **DELE, not SIELE** — DELE is CEFR-leveled and matches the existing per-level-code
   model; SIELE (single multilevel) is deferred.
2. **B1 + B2 first** — the two pillar DELE levels; A1/A2/C1/C2 are config follow-ups.
   (Could start with B2 only to minimize the first slice — implementer's call at U2.)
3. **Reuse Cambridge slugs with Spanish content** (KTD3) — authentic DELE formats are
   a later refinement, not this plan.
4. **es-ES voices** (peninsular Spanish) for v1; es-MX/Latin-American voices are a
   later config option (the voice locale is already a registry property).
5. **Phases ship as one slice** (U1→U5), one commit per unit, preview deploy at U5.

---

## Open Questions (execution-time)

- Exact DELE writing task briefs (carta formal/informal vs ensayo de opinión) per
  level — resolve from the DELE B1/B2 spec during U3; the genres reuse the existing
  email/letter/essay shapes.
- Whether the DELE use-of-language paper should map to `part1` (MC cloze) only or also
  `part2` (open cloze) — decide in U2 from the DELE B1/B2 grammar-task structure.
- Which es-ES voices to curate for the speaking examiner/peer (distinct genders) —
  pick from the live `fetchVoicePools("es-ES")` roster in U4.
