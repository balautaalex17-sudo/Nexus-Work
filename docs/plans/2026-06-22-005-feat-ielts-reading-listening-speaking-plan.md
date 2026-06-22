---
title: "feat: IELTS Reading, Listening & Speaking (Phase 6.3 + 6.4)"
type: feat
status: completed
date: 2026-06-22
origin: docs/phase-6.md
---

# feat: IELTS Reading, Listening & Speaking (Phase 6.3 + 6.4)

## Summary

Make IELTS practisable across all four skills by adding the three remaining ones on
top of the exam engine the IELTS Writing slice already generalized (registry + pluggable
`ielts_9band` scale, in [src/lib/exams/registry.ts](../../src/lib/exams/registry.ts)).
Delivered as three independently-shippable phases of [docs/phase-6.md](../phase-6.md):

- **Phase A (6.3a) — IELTS Reading.** Three new IELTS reading task-type slugs —
  True/False/Not Given, Matching Headings, and Sentence/Note/Summary Completion —
  each a documented vertical slice (one slug → fill every `Record<PartId>` →
  `tsc` green). Objective parts, scored on a transparent raw-%-to-9-band relabel.
- **Phase B (6.3b) — IELTS Listening.** Two new IELTS listening task-type slugs —
  form/note/sentence Completion and Multiple Choice — reusing the entire Azure
  TTS + content-hash cache + seekable player pipeline.
- **Phase C (6.4) — IELTS Speaking.** Generalize the speaking grader to a per-exam
  rubric spec (Cambridge 4×0-5 → /20 unchanged; IELTS 4 criteria on 0-9 averaged
  to the nearest half-band), generalize the FCE-only speaking gate, and add the
  IELTS 3-part speaking structure (interview, cue-card long turn, two-way
  discussion) on the existing live conversational simulator.

Scope chosen with the user: plan **6.3 and 6.4 together** (one document, three
shippable phases). A curated set of the highest-value IELTS task types ships now;
the rarer/visual ones (matching-information, matching-features, diagram/flow-chart,
map/plan labelling) are deferred (see Scope Boundaries).

**Honest headline scope.** "Complete IELTS as a sittable exam" here means **all four
skills are practisable per task type**, NOT that a full timed multi-section IELTS
paper exists — the full timed IELTS mock (3-passage Reading, 4-section Listening,
single paper-level score) is deferred to its own sub-phase (Cambridge already has
this via the Phase-5 mock; IELTS reaches parity later). The summary's "complete"
is per-skill task practice. This is surfaced to the learner (a per-task band is an
estimate, not an official section/40-question band — see KTD3/Assumptions) so the
jury reads the IELTS claim accurately.

---

## Problem Frame

After Phase 6.0–6.2, IELTS exists as an exam family but offers **Writing only**:
`IELTS_A` / `IELTS_GT` declare `supportedParts: ["writing_part1","writing_part2"]`
in the registry, and the readiness layer already understands the `ielts_9band`
scale ([src/lib/diagnostics/readiness.ts](../../src/lib/diagnostics/readiness.ts)
`bandForAccuracy` → `estimateIeltsBand`, with a comment "Tunable when IELTS
Reading/Listening/Speaking land"). The remaining work is the three other skills.

Three structural facts shape the work:

1. **IELTS Reading/Listening have a different paper anatomy than Cambridge.**
   `partSchema` is a fixed 17-slug Cambridge enum
   ([src/lib/exercises/types.ts](../../src/lib/exercises/types.ts)). IELTS task
   types (True/False/Not Given, Matching Headings, completion, section MCQ) have
   no Cambridge analog, so they need **new part slugs**, each following the
   documented "add one slug → fill every `Record<PartId>` map and exhaustive
   `switch` → `npx tsc --noEmit` green" vertical-slice pattern (CLAUDE.md; the
   listening/speaking part additions are the precedent). `tsc` is the checklist.

2. **Objective scoring is already raw-%-based; only the band label is new.**
   `scoreExercise` ([src/lib/exercises/validators.ts](../../src/lib/exercises/validators.ts))
   produces `score/maxScore` per item; readiness turns Σscore/Σmax into a band via
   `estimateIeltsBand`. So IELTS Reading/Listening reuse the exact-match +
   `verifyAlternativeAnswers` scoring machinery; the only genuinely new scoring
   piece is a **transparent raw-%-to-band relabel** (refining the current linear
   estimate into a stepped table closer to official boundaries — never claimed to
   be the official 40-question conversion).

3. **The speaking grader is Cambridge-coupled exactly like the writing grader
   was.** [src/lib/speaking/grade.ts](../../src/lib/speaking/grade.ts) hardcodes
   `band = 0-5`, "certified Cambridge examiner", four fixed criteria
   (grammarVocabulary / discourseManagement / pronunciation / interactiveCommunication),
   and `/20` totals; `speakingSupported(exam) === "FCE"` in
   [src/lib/mock/papers.ts](../../src/lib/mock/papers.ts). Generalizing it is the
   direct parallel of the Phase 6.1 `WritingRubricSpec` work (KTD3 of the IELTS
   Writing plan) — a `SpeakingRubricSpec` per scale, with the same back-compat
   approach for stored feedback rows.

IELTS Writing reused the `writing_part1/2` slugs (only `exam` differed), so it
needed no new slug and no migration. Reading/Listening/Speaking are the opposite:
they add slugs, so this plan **does** add a migration (widen `history_part_check`)
and does touch every `Record<PartId>` map and exhaustive `switch (exercise.type)`.

---

## Requirements

- **R1.** Cambridge exams (KET/PET/FCE/CAE/CPE) and IELTS Writing produce
  byte-identical generated output, scores, readiness numbers, and grades after
  this plan. No regression to any existing skill.
- **R2.** Learners can generate, sit, and submit IELTS Reading in three task
  types — True/False/Not Given, Matching Headings, and completion — with correct
  per-item scoring (exact-match for T/F/NG + headings; fuzzy-accept for completion).
- **R3.** Learners can generate, sit, and submit IELTS Listening in two task
  types — completion and multiple choice — with synthesized Azure audio served
  from the content-hash cache and the existing seekable player, degrading to the
  transcript on any audio failure.
- **R4.** IELTS Reading/Listening attempts surface in diagnostics on the
  `ielts_9band` scale via a **transparent** raw-%-to-band relabel (shown with its
  formula, never presented as an official conversion).
- **R5.** Learners can sit IELTS Speaking in its 3-part structure (interview,
  cue-card long turn, two-way discussion) on the existing live simulator, graded
  on the four IELTS speaking criteria at 0-9 with an overall band to the nearest
  half-band; the FCE-only speaking gate is generalized via the registry.
- **R6.** Old persisted `speaking_feedback` (Cambridge 4×0-5) and every existing
  attempt still parse and render after the speaking-grader generalization — no
  data loss, no "marker unavailable" banner.
- **R7.** IELTS gold exemplars + a creation-time key-check pass keep every new
  generated IELTS task authentic (the project "don't ship a format you can't make
  authentic" rule). The True/False/Not Given generator must produce items whose
  distinction is genuinely determinable from the passage.
- **R8.** No generated exercise content (passages, statements, options,
  transcripts, model answers, AI feedback) is wrapped in i18n `t()`; only
  chrome/labels/headings are localized. New part headings/instructions land in the
  `parts` namespace and new selector labels in `practice`, across all four locale
  catalogs, and `npm run i18n:check` passes.
- **R9.** A migration widens `history.history_part_check` to admit the new IELTS
  part slugs; it is additive and leaves Cambridge/IELTS-Writing rows untouched.
- **R10.** Every string-prefix gate that routes by part/type (`generateExerciseAction`
  generation routing, `isListeningExercise`, `diagnosticSkillForPart`, the speaking
  review-route gate, the `aiExplain` explainable `Set`s) admits the new `ielts_*`
  slugs — none falls through to the wrong path. These are NOT `tsc`-enforced (KTD8),
  so each call site is audited explicitly.
- **R11.** Diagnostics shows band-scored skills (speaking; writing under
  `ielts_9band`) using the **stored band**, not a re-derived `%→band` value (KTD9);
  the relabel applies only to raw-scored reading/listening. The shipped IELTS
  Writing diagnostics band is corrected, not regressed.

---

## Key Technical Decisions

### KTD1 — One slug per IELTS task type (mirror the Cambridge reading precedent), not one mixed-question passage

The real IELTS Reading paper bundles ~13 mixed-type questions under one passage.
Modeling that faithfully would require a heterogeneous per-question renderer and a
mixed-key scorer — a large departure from the engine, whose entire spine
(`scoreExercise`, mistake log, `describeExerciseItem`, `ExerciseRenderer`,
history) assumes a **homogeneous** exercise. Cambridge already models reading as
one-task-type-per-part (`reading_part5/6/7`). So each IELTS task type becomes its
own slug/exercise over a passage, preserving the whole infrastructure and the
vertical-slice pattern. The "full IELTS reading paper" (3 passages, 40 mixed Q) is
then a **mock-assembly** concern (the Phase 5 `sessions`/mock system), explicitly
deferred. Rationale: smallest correct change against the existing pattern; one
task type at a time is also pedagogically sound for a practice tool.

### KTD2 — Curated task-type set now; rarer/visual types deferred

Build the task types that carry the signature IELTS skills and are text-only
(renderable + gradeable without an image modality):

- **Reading:** True/False/Not Given (`ielts_reading_tfng`), Matching Headings
  (`ielts_reading_headings`), Completion (`ielts_reading_completion`).
- **Listening:** Completion (`ielts_listening_completion`, IELTS Sections 1 & 4 —
  form/note/sentence), Multiple Choice (`ielts_listening_mcq`, Sections 2 & 3).

Deferred (Scope Boundaries): matching-information, matching-features/sentence-endings,
diagram/flow-chart completion, and map/plan labelling — all rarer or requiring a
visual answer surface. Rationale: 5 new slugs is a large-but-bounded slice; the
deferred types are fast-follows that reuse the same plumbing. The Yes/No/Not Given
variant is a content/prompt switch on the T/F/NG slug, not a new slug — **but the
T/F/NG scorer keys on the literal verdict strings `"True"/"False"/"Not Given"`, so
the generator must NOT emit `"Yes"/"No"` verdicts under this slug** (U2 pins the
verdict vocabulary). **Academic vs General Training share these slugs but differ by
passage genre** (Academic = academic/scientific passages; GT = workplace/everyday
notices and articles) via a prompt-framing switch on `exam`, not separate slugs — so
GT is not a relabeled Academic exam (see U2/U5/U6).

### KTD3 — IELTS objective scoring is a transparent raw-%-to-band relabel, not an official 40-Q conversion

`estimateIeltsBand` already relabels a mark percentage as a band. Refine it into a
**stepped** %-to-band table whose boundaries approximate the official Academic
Reading/Listening band boundaries, but keep it a clearly-labeled estimate of "your
share of marks, expressed in band units" — never a predicted official IELTS score
(consistent with `readiness.ts`'s standing "transparent, no AI, reproducible from
the formula" principle). One shared relabel serves Reading and Listening ONLY — the
genuinely raw-scored objective skills. **Speaking and Writing carry a stored absolute
band and are surfaced directly (KTD9), never run through the %→band relabel** —
re-relabeling a stored band double-counts and inflates it. Academic vs General Training Reading have
slightly different official boundaries; a single boundary set is used in v1 with a
code comment, since the app scores single-task exercises, not full 40-Q papers.

### KTD4 — Speaking grader generalized via a per-exam `SpeakingRubricSpec` (direct parallel of the writing `WritingRubricSpec`)

A spec defines the four criteria (id, label, descriptor), the band scale
(Cambridge 0-5 / IELTS 0-9), and the overall rule (Cambridge sum→/20; IELTS
average of 4 → nearest 0.5). The **three transcript criteria + their labels and
band range become spec-driven**; the **fourth (Pronunciation) stays the
audio-derived Azure/Gemini criterion** unchanged. Cambridge's spec reproduces the
current prompt and `/20` math verbatim. IELTS criteria are Fluency & Coherence,
Lexical Resource, Grammatical Range & Accuracy, Pronunciation. Rationale: the
IELTS criteria do not map onto Cambridge's four (no Discourse Management /
Interactive Communication; IELTS splits language into Lexical + Grammatical), so
forced reuse would mislabel — unacceptable for an explainable jury project. This
is exactly the reasoning of the IELTS Writing KTD3.

### KTD5 — `speaking_feedback` band representation: additive generic `bands` map + back-compat preprocess (mirrors writing KTD4)

Generalize `speakingFeedbackSchema` to carry `bands: Record<criterionId, number>`
alongside the existing fields. New attempts populate `bands` from the rubric spec.
A `z.preprocess` synthesizes `bands` from the legacy top-level keys
(`grammarVocabulary`/`discourseManagement`/`pronunciation`/`interactiveCommunication`)
when an old row lacks it, so persisted Cambridge speaking rows parse and render
unchanged (R6). `turnFeedback`, `pronunciationDetail`, and `fluency` are orthogonal
and untouched. Rationale: one representation that scales to any rubric, no
migration, no backfill — the documented schema-extension pattern.

### KTD6 — IELTS Speaking adds 3 slugs; the live runtime is reused unchanged

The cue-card long turn (`ielts_speaking_part2`) is a genuinely new seed shape
(topic card + bullet prompts + a rounding-off question — **no photos**, unlike
Cambridge `speaking_part2`). The interview (`ielts_speaking_part1`) and two-way
discussion (`ielts_speaking_part3`) reuse the existing examiner-led seed shape
(persona + opening + themes) under new slugs for clean part identity and to keep
the FCE labels off IELTS. The whole client runtime — `Speaking.tsx`, the VAD
turn-taking, `speakingTurnAction`/`planTurn`, the recorder, the audio cache — is
seed-driven and reused as-is; only the per-part turn-pacing config and the
examiner framing differ. Rationale: matches the "new slug per task shape"
precedent while reusing the heaviest machinery; the one structurally-new shape is
isolated to one slug. **Two reuse caveats the runtime forces (U10):** (a) the new
slugs need entries in the exhaustive `SPEAKING_FRAMES` / `openingText` /
`persona` maps (`tsc` flags these); (b) the cue-card "1-2 min uninterrupted long
turn" depends on the client VAD hard-cap (CLAUDE.md notes a ~45s cap) — the existing
`maxCandidateTurns` model supports a single uninterrupted turn, but the **45s cap
would truncate a real 2-minute answer**, so U10 must raise/override the cap for
`ielts_speaking_part2` and verify it on a live mic before claiming authentic timing.
The cue-card itself is also a **new on-screen surface** (topic + bullet prompts) the
reused `Speaking.tsx` does not render today — U10/U11 specify it.

### KTD7 — IELTS Listening reuses the audio pipeline by adding `listeningSegments` cases only

Audio round-trips through the client-safe `listeningSegments`/`audioLineKey` in
[src/lib/listening/audioKeys.ts](../../src/lib/listening/audioKeys.ts), shared by
the server warm action and the player. Per CLAUDE.md, "adding a listening part
means adding one `listeningSegments` case." The two IELTS listening slugs add one
case each; the same-speaker line-merge, content-hash cache, voice assignment, and
`SequencePlayer` are untouched.

### KTD8 — Slug classification moves from string prefixes to registry/exhaustive helpers (the gap `tsc` does NOT cover)

**This is the load-bearing correction from the round-1 review.** The plan's "`tsc`
is the completeness checklist" guarantee only holds for `Record<PartId>` maps and
exhaustive `switch (exercise.type)`. It does **not** cover the many **string-prefix
gates** scattered across the codebase, which silently misroute the new `ielts_*`
slugs while the build stays green:

- `generateExerciseAction` ([src/actions/practice.ts](../../src/actions/practice.ts))
  routes generation on `part.startsWith("listening_part")` / `"speaking_part")` —
  `ielts_listening_*`/`ielts_speaking_*` fail both and fall through to the generic
  item generator (no audio for listening; wrong path for speaking).
- `isListeningExercise` ([src/lib/listening/audioKeys.ts](../../src/lib/listening/audioKeys.ts))
  = `type.startsWith("listening_")` — gates `ensureListeningAudioAction` **before**
  `listeningSegments` runs, so IELTS listening never synthesizes.
- `diagnosticSkillForPart` ([src/lib/diagnostics/skills.ts](../../src/lib/diagnostics/skills.ts))
  is prefix-based with a `reading` fallthrough — IELTS listening/speaking attempts
  silently aggregate as **reading**.
- The speaking review route gates `startsWith("speaking_part")` — IELTS speaking
  attempts 404.

**Decision:** introduce one client-safe `src/lib/exams/slugs.ts` with
registry/`startsWith`-aware predicates — `isListeningSlug`, `isSpeakingSlug`,
`isReadingSlug` (and reuse them in `diagnosticSkillForPart`) — and, in **U1**,
audit and replace **every** `startsWith("listening_"/"speaking_"/"speaking_part")`
call site to use them. Grep `startsWith("listening` and `startsWith("speaking` is
the authoritative call-site list. Rationale: the same prefix-mismatch class will
recur for DELE/DELF/TOEFL (6.5-6.7); fixing it as shared helpers now pays forward.
Pulled into U1 (the shared foundation) so no Phase A/B/C attempt is ever persisted
under the wrong skill or with no audio.

### KTD9 — Diagnostics surfaces the stored band for band-scored skills (no %→band re-derivation)

Speaking (and IELTS Writing) store an **absolute band** in `history.score` with a
band-scaled `max_score` (e.g. 6.5 / 9). The diagnostics aggregator computes
`accuracyPct = score/max*100` and then `bandForAccuracy` **re-applies**
`estimateIeltsBand` to that percentage — so a band-6.5 speaking attempt is shown as
`~Band 7.6` (`4 + 0.72*5`), a number that is neither the grade nor the formula's
claimed meaning. This is a live latent bug the shipped IELTS Writing slice already
has, and it breaks R4's "reproducible from the formula" promise and R1's
"no regression" for IELTS Writing. **Decision:** for band-scored skills
(speaking always; writing under `ielts_9band`), diagnostics surfaces the **stored
band directly** rather than re-deriving it from the percentage; the %→band relabel
(KTD3) applies only to the genuinely raw-scored objective skills (reading,
listening). Add the fix in U1 and verify IELTS Writing's diagnostics band is
unchanged-or-corrected, not regressed.

---

## High-Level Technical Design

### Where each new slug plugs in (the vertical-slice checklist)

Each new IELTS slug touches the same known set (CLAUDE.md "Adding a new exercise
type", 11 steps). `tsc` flags every one until complete:

```
partSchema (types.ts)                 → add the slug + the *Zod schema + union member
schemaByPart (schemas.ts)             → JSON-mode contract for the model
exerciseTypeByPart ×2                  → prompts.ts AND generate.ts (both Record<PartId>)
partInstructions / surfaceConventions  → prompts.ts (per-part generation framing)
normalizeGeneratedPayload (generate.ts)→ tolerant reshape branch
partMap (actions/practice.ts)          → action mapping
scoreExercise (validators.ts)          → scoring case (exact-match or fuzzy)
collectVerifyItems (aiCheck.ts)        → fuzzy parts only (completion)
itemKeysForExercise + describeExerciseItem + PART_NAMES + PART_RANGE + formatPartLabel (itemDetails.ts)
PART_QUESTION_RANGE + PART_INSTRUCTIONS (questionNumbers.ts)  [English source, also feeds the prompt]
diagnosticSkillForPart (diagnostics/skills.ts) → map slug → reading|listening|speaking
ExerciseRenderer switch                 → register the component
component (components/exercises/*.tsx)  → ExerciseProps (active + review)
PracticeSelectorForm                    → appears via registry.supportedParts (no array edit)
registry.supportedParts                 → IELTS_A/IELTS_GT gain the new slugs
migration                               → history_part_check widened (R9)
parts namespace + practice namespace     → i18n chrome (R8)
```

**`tsc`-enforced vs NOT (KTD8).** The `Record<PartId>` maps and exhaustive
`switch (exercise.type)` above DO go red until filled. But these are **string-prefix
gates `tsc` cannot catch** — they compile green while misrouting the new slugs, so
they must be fixed deliberately in U1 via the `src/lib/exams/slugs.ts` helpers, not
trusted to the build: `generateExerciseAction` generation routing (practice.ts),
`isListeningExercise` (audioKeys.ts), `diagnosticSkillForPart` (skills.ts), the
speaking review-route gate, and the `aiExplain` `TEXT_EXPLAINABLE`/`LISTENING_EXPLAINABLE`
`Set`s (Set membership is also not exhaustiveness-checked — omitting a slug silently
disables answer explanations for it). Grep `startsWith("listening`, `startsWith("speaking`,
and the explainable Sets is the audit list.

### IELTS objective scoring → band (Reading & Listening)

```mermaid
flowchart LR
  GEN["generate IELTS reading/listening\n(text-anchored, key-checked)"] --> SUB["submitAttemptAction"]
  SUB --> SCORE["scoreExercise\nexact-match (tfng/headings/mcq)\nfuzzy + verifyAlternativeAnswers (completion)"]
  SCORE --> HIST["history row (score/maxScore)"]
  HIST --> DIAG["diagnostics: Σscore/Σmax %"]
  DIAG --> BAND["estimateIeltsBand (stepped %→band)\nshown with formula"]
```

### IELTS Speaking grade (rubric-driven, audio pronunciation unchanged)

```mermaid
sequenceDiagram
  participant U as Candidate
  participant Sim as Speaking.tsx (live, reused)
  participant Grade as gradeSpeaking
  participant Spec as SpeakingRubricSpec(exam)
  U->>Sim: pick IELTS_A / ielts_speaking_part2 (cue card)
  Sim->>Sim: examiner TTS + cue-card panel + VAD long-turn (raised cap)
  U->>Grade: submit transcript + audio clips
  Grade->>Spec: 3 transcript criteria + labels + band range
  Spec-->>Grade: IELTS FC / LR / GRA (0-9)
  Grade->>Grade: Pronunciation from Azure/Gemini audio (unchanged)
  Grade-->>U: bands{} + overall band (avg of 4 → 0.5) + notes + heatmap
```

---

## Output Structure

New files introduced (modified files listed per unit):

```
supabase/migrations/
  0020_ielts_parts.sql                  # widen history_part_check (U1)
src/lib/exams/
  slugs.ts                               # registry-driven isListeningSlug/isSpeakingSlug/isReadingSlug (U1, KTD8)
src/lib/exercises/
  ieltsBands.ts                          # stepped raw-%→band table (U1)
  speakingRubric.ts                      # SpeakingRubricSpec per exam (U9)
src/lib/reading/
  ieltsReadingExemplars.ts               # one gold exemplar per reading task (U5)
src/lib/listening/
  ieltsListeningExemplars.ts             # one gold exemplar per listening task (U8)
src/lib/speaking/
  ieltsSpeakingExemplars.ts              # one gold exemplar per speaking part (U10)
src/components/exercises/
  IeltsReadingTrueFalse.tsx              # T/F/NG (U2)
  IeltsReadingHeadings.tsx               # matching headings (U3)
  IeltsReadingCompletion.tsx             # completion (U4)
  IeltsListeningCompletion.tsx           # listening completion (U6)
  IeltsListeningChoice.tsx               # listening MCQ (U7)
```

IELTS Speaking reuses `src/components/exercises/Speaking.tsx` and the
`InterviewSession` wrapper unchanged (KTD6); no new speaking component.

---

## Implementation Units

> Phases A, B, and C are independently shippable. Ship (commit + preview deploy)
> at each phase boundary. U1 is the shared foundation for A and B and lands first.

### Shared foundation

### U1. IELTS objective-scoring foundation + slug helpers + migration

**Goal.** Land the shared base every phase depends on: the stepped raw-%-to-band
relabel, the **registry-driven slug helpers (KTD8)** that replace the prefix gates,
the **band-display correctness fix (KTD9)**, and the `history_part_check` migration.
**Requirements.** R4, R9, R10 (KTD8), R11 (KTD9), R1 (no Cambridge regression).
**Dependencies.** None.
**Files.**
- `src/lib/exams/slugs.ts` (new, KTD8) — client-safe `isListeningSlug`/`isSpeakingSlug`/`isReadingSlug` predicates that match BOTH the Cambridge prefixes and the new `ielts_*` prefixes. The one place future exams extend.
- `src/actions/practice.ts` — `generateExerciseAction` generation routing: replace `part.startsWith("listening_part")` / `"speaking_part")` with `isListeningSlug`/`isSpeakingSlug` so IELTS listening reaches `generateListening` and IELTS speaking reaches `generateSpeaking`.
- `src/lib/listening/audioKeys.ts` — `isListeningExercise` broadened (or delegated to `isListeningSlug`) so `ensureListeningAudioAction` admits `ielts_listening_*`.
- `src/lib/diagnostics/skills.ts` — `diagnosticSkillForPart` classifies `ielts_reading_*`→reading, `ielts_listening_*`→listening, `ielts_speaking_*`→speaking BEFORE the `reading` fallthrough (use the slug helpers). **Pulled up here** so no Phase A/B/C attempt is ever persisted under the wrong skill.
- `src/lib/exercises/ieltsBands.ts` (new) — `ieltsBandForPercent(pct): number` stepped table (boundaries approximating official Academic boundaries); pure.
- `src/lib/diagnostics/readiness.ts` — `estimateIeltsBand` delegates to `ieltsBandForPercent`; **KTD9:** the per-skill diagnostics band for band-scored skills (speaking always; writing under `ielts_9band`) surfaces the **stored band** (`score`), NOT `bandForAccuracy(score/max%)`; the %→band relabel applies only to raw-scored reading/listening. (Fixes the latent IELTS-Writing double-relabel too.)
- `supabase/migrations/0020_ielts_parts.sql` (new) — `history_part_check` widened with all 8 new slugs (`ielts_reading_tfng`, `ielts_reading_headings`, `ielts_reading_completion`, `ielts_listening_completion`, `ielts_listening_mcq`, `ielts_speaking_part1`, `ielts_speaking_part2`, `ielts_speaking_part3`). Additive; apply live via Supabase MCP `apply_migration` (project `sixsfvbsfkokukszmoyt`) after verifying pre-state with `list_migrations`.
- No `SKILL_WEIGHTS` edit — `readiness.ts` already has `IELTS_A`/`IELTS_GT` at equal weights (Phase 6.1); the new speaking skill defaults to weight 1. Confirm, don't edit.
**Approach.** Helpers + band table are pure and verifiable before any slug exists. The migration lists all slugs up front so each later phase ships without its own migration; the constraint is **additive only** — rolling back a phase's code does not require rolling back the migration (it permits, never requires, the new slugs).
**Execution note.** Apply the migration to the shared DB and confirm with `list_migrations` before Phase A persists anything (the "local migration file existing ≠ applied" trap). **No test runner exists** (CLAUDE.md "No test runner configured") — verify with the project's characterization pattern, NOT `.test.ts`: a throwaway node probe over `ieltsBandForPercent` for monotonicity, and a one-off assertion that `diagnosticSkillForPart` returns listening/speaking for the new slugs.
**Test scenarios** (run via throwaway node script / manual probe, no test runner).
- Covers R4. `ieltsBandForPercent` is monotonic and maps {0,50,67,75,90,100}% to plausible bands (≈4.0 … 9.0) with stepped (not purely linear) boundaries.
- Covers R10. `isListeningSlug("ielts_listening_mcq")` and `isSpeakingSlug("ielts_speaking_part2")` are true; `diagnosticSkillForPart("ielts_listening_completion")` → "listening", `("ielts_speaking_part1")` → "speaking", `("ielts_reading_tfng")` → "reading".
- Covers R11/R1. A stored IELTS Writing attempt graded Band 6.5 (score 6.5 / max 9) shows ~Band 6.5 in diagnostics, NOT ~Band 7.6; Cambridge readiness labels are byte-identical.
- Covers R9. After the migration, inserting a `history` row with `part = "ielts_reading_tfng"` succeeds; an unknown part value still fails the check.
**Verification.** `tsc` + build green; migration applied + confirmed live; the probes pass; Cambridge/IELTS-Writing readiness unchanged (or corrected, not regressed).

---

### Phase A — IELTS Reading (6.3a)

### U2. IELTS Reading — True/False/Not Given (vertical slice)

**Goal.** A passage + N statements each judged True / False / Not Given; exact-match scoring; full slice green.
**Requirements.** R2, R7, R8.
**Dependencies.** U1.
**Files (the vertical-slice set).**
- `src/lib/exercises/types.ts` — add `ielts_reading_tfng` to `partSchema`; `ieltsReadingTfngZod` (`passage: string`, `statements: [{ id, text, correctAnswer: "True"|"False"|"Not Given" }]`, length ~7); add to `exerciseSchema` union + `partIdByType`.
- `src/lib/gemini/schemas.ts` — `schemaByPart["ielts_reading_tfng"]` JSON contract.
- `src/lib/gemini/prompts.ts` — `exerciseTypeByPart` + `partInstructions`/`surfaceConventions` branch (T/F/NG conventions; the NG-vs-False determinability rule); inject the exemplar block (U5).
- `src/lib/exercises/generate.ts` — `exerciseTypeByPart` + `normalizeGeneratedPayload` branch; `validatePartShape` rule (verdict ∈ `{"True","False","Not Given"}` EXACTLY — reject `"Yes"/"No"`, since the scorer keys on these strings, KTD2; passage non-empty; no gap tokens).
- `src/actions/practice.ts` — `partMap` row (generation routing already handled by the U1 `isReadingSlug` helper).
- `src/lib/exercises/validators.ts` — `scoreExercise` case (key `q1..qN`, exact-match on verdict).
- `src/lib/exercises/itemDetails.ts` — `itemKeysForExercise` + `describeExerciseItem` + `PART_NAMES` + `PART_RANGE` + `formatPartLabel`.
- `src/lib/exercises/questionNumbers.ts` — `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS` (English source; also feeds the prompt).
- `src/lib/diagnostics/skills.ts` — handled by the U1 helper (`ielts_reading_*` → "reading"); no per-slug edit.
- `src/lib/exercises/aiExplain.ts` — add `ielts_reading_tfng` to the `TEXT_EXPLAINABLE` `Set` (NOT `tsc`-enforced — omitting it silently disables answer explanations for this part; `levelConfig` already handles IELTS).
- `src/components/exercises/IeltsReadingTrueFalse.tsx` (new) — `ExerciseProps`, active (3-way radio per statement; an unanswered statement is visually distinct from a selected "Not Given" — blank ≠ NG) + review (correct/own answer + explanation).
- `src/components/ExerciseRenderer.tsx` — register the component.
- `src/lib/exams/registry.ts` — IELTS_A + IELTS_GT `supportedParts` gain `ielts_reading_tfng`.
- `messages/{en,ro,es,fr}/parts.json` + `practice.json` — heading/instruction + selector group label (R8).
**Approach.** Mirror `reading_part5` for scoring/component scaffolding (exact-match, MCQ-like radio). The generator must be told to write a passage that makes each verdict uniquely determinable (the NG trap) — leverage the exemplar + a key-check pass (U5).
**Patterns to follow.** `reading_part5` (validators + component); the listening/speaking part-addition vertical slices (CLAUDE.md).
**Test scenarios.**
- Covers R2. `generateExerciseAction("IELTS_A","ielts_reading_tfng")` parses; `scoreExercise` keys `q1..q7`, exact-match on the verdict string.
- Covers R2. A review render shows each statement with the candidate's verdict, the correct verdict, and (when present) the explanation.
- Covers R7. The generated passage actually supports each statement's verdict (spot-check); a "Not Given" statement is genuinely absent from the passage, not contradicted.
- Edge: an unanswered statement scores false, not a crash.
**Verification.** `tsc` green (every flagged map filled); generate → sit → submit → review → diagnostics round-trips; reading skill aggregates the attempt.

### U3. IELTS Reading — Matching Headings (vertical slice)

**Goal.** A passage split into ~6 paragraphs + a heading bank (more headings than paragraphs); assign one heading per paragraph; exact-match (letter) scoring.
**Requirements.** R2, R7, R8.
**Dependencies.** U1.
**Files.** Same vertical-slice set as U2, for `ielts_reading_headings`:
- `types.ts` — `ieltsReadingHeadingsZod` (`paragraphs: [{ id, content }]`, `headings: [{ id: letter, text }]` with extras, `correctMatches: Record<paragraphId, headingLetter>`).
- `validators.ts` — `scoreExercise` case (key `q1..qN`, letter match; mirrors `reading_part7`/`reading_part6`).
- `src/components/exercises/IeltsReadingHeadings.tsx` (new) — paragraph list + per-paragraph heading dropdown/select from the bank. Once a heading is selected for any paragraph, mark it "used" (check/muted) in every other paragraph's selector but do NOT disable it (re-selection is allowed; the scorer handles conflicts) — the at-a-glance overview a real answer sheet gives.
- Plus `schemas.ts`, `prompts.ts`, `generate.ts`, `practice.ts`, `itemDetails.ts`, `questionNumbers.ts`, `skills.ts`, `ExerciseRenderer.tsx`, `registry.ts`, i18n, as in U2.
**Approach.** Mirror `reading_part7` (multiple-matching letter scoring). The heading bank must contain plausible distractors; `validatePartShape` checks every paragraph maps to a distinct existing heading and ≥1 heading is an unused distractor.
**Test scenarios.**
- Covers R2. Generated headings exercise parses; `correctMatches` references only existing heading letters; scoring is per-paragraph letter match.
- Covers R7. The heading bank has more headings than paragraphs (distractors present); no two paragraphs share the correct heading.
- Edge: selecting the same heading for two paragraphs is allowed in the UI but only the keyed one scores correct.
**Verification.** `tsc` green; full round-trip; reading skill aggregates.

### U4. IELTS Reading — Completion (vertical slice, fuzzy-accept)

**Goal.** A passage + gapped sentences/notes/summary; each gap filled with a word/short phrase taken from the passage (word-limit rule); fuzzy scoring with AI alternative-accept.
**Requirements.** R2, R7, R8.
**Dependencies.** U1.
**Files.** Vertical-slice set for `ielts_reading_completion`, plus the fuzzy path:
- `types.ts` — `ieltsReadingCompletionZod` (`passage`, `items: [{ id, textBefore, textAfter, answer }]` ~8, `wordLimit: number` e.g. "no more than two words").
- `validators.ts` — `scoreExercise` case (key `gap1..gapN`, `norm()` match; mirrors `use_of_english_part2`).
- `src/lib/exercises/aiCheck.ts` — `collectVerifyItems` branch so `verifyAlternativeAnswers` accepts valid synonyms/forms (the open-cloze pattern; ambiguity is handled by the existing fuzzy layer, as in the BYO open-cloze finding). NB `collectVerifyItems` is a non-exhaustive switch with a `[]` default — omitting the case silently disables fuzzy-accept, so it is NOT `tsc`-caught; add it explicitly.
- `src/lib/exercises/aiExplain.ts` — add `ielts_reading_completion` to `TEXT_EXPLAINABLE` (Set, not `tsc`-enforced).
- `src/components/exercises/IeltsReadingCompletion.tsx` (new) — passage + inline text inputs; render the `wordLimit` string as a rubric line above the gaps in BOTH active and review modes (mirrors the `ExerciseHeader` instruction pattern; it is exercise content, no new i18n key), so candidates see the "no more than two words" constraint.
- Plus the standard slice files + i18n.
**Approach.** Completion answers are verbatim-from-passage with a word limit. `validatePartShape` checks each answer appears in the passage (verbatim, case-insensitive) and respects the stated word limit. Scoring is `norm()` exact + AI alternative-accept for legitimate form variants.
**Test scenarios.**
- Covers R2. Generated completion parses; each `answer` occurs verbatim in the passage and within the word limit.
- Covers R2. A correct answer with different casing/extra whitespace scores correct (`norm`); a synonym is accepted only via `verifyAlternativeAnswers`.
- Covers R7. The word-limit rule is enforced at generation (over-limit answer triggers regeneration).
- Edge: an empty gap scores false.
**Verification.** `tsc` green; round-trip with the fuzzy-accept merge into `per_item`; reading skill aggregates.

### U5. IELTS Reading authenticity + surfacing

**Goal.** Make the three reading task types authentic and visible to learners.
**Requirements.** R2, R7, R8.
**Dependencies.** U2, U3, U4.
**Files.**
- `src/lib/reading/ieltsReadingExemplars.ts` (new) — one real gold exemplar per reading task (Firecrawl scrape of public IELTS practice passages, as for the speaking exemplars).
- `src/lib/gemini/prompts.ts` — append the exemplar block ("copy the FORMAT, write a new passage/topic") to each IELTS reading branch.
- `src/lib/exercises/aiCheck.ts` — `verifyGeneratedKey`/`collectKeyCheckItems` extended for T/F/NG (verdict matches the passage) and headings (each heading fits its paragraph); wire into the existing `verifyGeneratedKeyOrThrow` retry path.
- `messages/{en,ro,es,fr}/practice.json` — IELTS "Reading" paper group label + any reading selector keys.
- `scripts/check-i18n-parity.mjs` is the guard (run, don't edit).
**Approach.** Mirror the speaking-exemplar injection and the Phase 6.1 writing key-check wiring. The T/F/NG key-check is the highest-value guard (the NG-vs-False trap).
**Test scenarios.**
- Covers R7. Each IELTS reading prompt contains its exemplar block and instructs a new-topic generation, not a copy.
- Covers R7. The key-check rejects a T/F/NG item whose keyed verdict the passage does not support, triggering regeneration.
- Covers R8. `npm run i18n:check` passes; the selector lists an IELTS "Reading" group when an IELTS exam is selected.
**Verification.** Spot-checked reading tasks look authentic; key-check catches malformed verdicts; i18n parity green; **ship Phase A** (commit + preview).

---

### Phase B — IELTS Listening (6.3b)

### U6. IELTS Listening — Completion (vertical slice, audio)

**Goal.** A conversation/monologue (Sections 1/4 framing) + ~10 form/note/sentence-completion gaps filled with words heard verbatim; reuse the audio pipeline.
**Requirements.** R3, R7, R8.
**Dependencies.** U1.
**Files.** Vertical-slice set for `ielts_listening_completion`, plus audio:
- `types.ts` — `ieltsListeningCompletionZod` (`speakers`, `lines: [{ speakerId, text }]`, `items: [{ textBefore, textAfter, answer }]` ×10). Reuse `listeningSpeakerZod`/`listeningLineZod` shapes.
- `src/lib/listening/audioKeys.ts` — `listeningSegments` case (KTD7). `isListeningExercise` already broadened in U1 (KTD8) so `ensureListeningAudioAction` admits this slug — confirm, don't re-edit.
- `src/lib/listening/generate.ts` — IELTS listening generation branch (its own timeout budget like the existing listening path; `maxTokens` bounded). Reached because U1's `isListeningSlug` routes it here.
- `src/actions/listening.ts` — `ensureListeningAudioAction` covers the new slug via the shared segment builder (no per-slug action code; the U1 gate fix is the enabler).
- `validators.ts` — `scoreExercise` case (key `gap1..gap10`, `norm()` match) + `collectVerifyItems` for fuzzy-accept (non-exhaustive switch, not `tsc`-caught — add explicitly).
- `src/lib/exercises/aiExplain.ts` — add `ielts_listening_completion` to `LISTENING_EXPLAINABLE` (Set, not `tsc`-enforced).
- `src/components/exercises/IeltsListeningCompletion.tsx` (new) — reuse `SequencePlayer` + `AudioStatusNotice` + `Transcript` from [src/components/exercises/listeningAudio.tsx](../../src/components/exercises/listeningAudio.tsx); gap inputs; transcript only on `audioStatus === "failed"`. Review mode shows the correct answer inline below a wrong gap (mirrors the existing `ListeningSentenceCompletion` review pattern); no transcript-line highlight in v1.
- Plus `schemas.ts`, `prompts.ts`, `generate.ts` normalize, `practice.ts`, `itemDetails.ts`, `questionNumbers.ts`, `skills.ts` (handled by the U1 helper → `listening`), `ExerciseRenderer.tsx`, `registry.ts`, i18n.
- `src/app/(app)/practice/[exam]/[part]/page.tsx` — already has `maxDuration` + `examSupportsPart` gate; confirm the listening timeout budget applies.
**Approach.** Closely mirror `listening_part2` (sentence completion) — same scoring, same audio plumbing, IELTS framing. Audio degrades to transcript on failure (project "Never do": never use Web Speech; always degrade to transcript).
**Test scenarios.**
- Covers R3. Generated listening completion parses; each `answer` is spoken verbatim in `lines`; `listeningSegments` produces stable per-block keys that round-trip server↔client.
- Covers R3. With audio failed, the transcript renders and the "Audio unavailable" notice shows; with audio ready, the seekable player plays and the transcript is hidden.
- Covers R7. An answer not present verbatim in the transcript triggers regeneration.
**Verification.** `tsc` green; warm → synth → play on preview; degrade path verified; listening skill aggregates.

### U7. IELTS Listening — Multiple Choice (vertical slice, audio)

**Goal.** A discussion/monologue (Sections 2/3 framing) + ~6 multiple-choice questions; reuse audio; exact-match scoring.
**Requirements.** R3, R7, R8.
**Dependencies.** U1.
**Files.** Vertical-slice set for `ielts_listening_mcq`:
- `types.ts` — `ieltsListeningMcqZod` (`speakers`, `lines`, `questions: [{ question, options[3|4], correctAnswer }]` ×6). Mirror `listeningPart4Zod`.
- `src/lib/listening/audioKeys.ts` — `listeningSegments` case.
- `validators.ts` — `scoreExercise` case (key `q1..q6`, exact-match on the option string; shuffle option positions at generation as the existing listening MCQ does, since scoring is by string not position).
- `src/components/exercises/IeltsListeningChoice.tsx` (new) — reuse the shared audio components; radio per question.
- `src/lib/exercises/aiExplain.ts` — add `ielts_listening_mcq` to `LISTENING_EXPLAINABLE` (Set, not `tsc`-enforced). `isListeningExercise` already covers it via the U1 helper.
- Plus the standard slice files + i18n.
**Approach.** Mirror `listening_part4` (MCQ over audio). Reuse the documented option-shuffle (scores by string, so shuffling varies the correct position safely).
**Test scenarios.**
- Covers R3. Generated MCQ parses; `correctAnswer` ∈ that question's options; audio round-trips.
- Covers R3. Scoring is per-question string match; correct-option position varies across questions (shuffle).
- Edge: a question whose audio synthesis fails still shows the transcript + question, gradeable from text.
**Verification.** `tsc` green; audio + degrade verified; listening skill aggregates.

### U8. IELTS Listening authenticity + surfacing

**Goal.** Authentic listening generation + selector/i18n surfacing; ship Phase B.
**Requirements.** R3, R7, R8.
**Dependencies.** U6, U7.
**Files.**
- `src/lib/listening/ieltsListeningExemplars.ts` (new) — one gold exemplar per listening task (Firecrawl scrape of public IELTS listening tests incl. tapescript).
- `src/lib/gemini/prompts.ts` — inject the exemplar block in each IELTS listening branch.
- `src/lib/exercises/aiCheck.ts` / `src/lib/listening/generate.ts` — listening key-check: completion answers spoken verbatim; MCQ answer present in the transcript and unambiguous.
- `messages/{en,ro,es,fr}/practice.json` — IELTS "Listening" paper group label.
**Approach.** Mirror the existing listening word-band guards + the speaking exemplar injection; the verbatim-answer check is the key listening authenticity guard.
**Test scenarios.**
- Covers R7. Each IELTS listening prompt injects its exemplar; the key-check rejects a completion answer not spoken verbatim.
- Covers R8. `npm run i18n:check` passes; selecting an IELTS exam shows a "Listening" group.
**Verification.** Spot-checked listening tasks authentic; **ship Phase B** (commit + preview).

---

### Phase C — IELTS Speaking (6.4)

### U9. Generalize the speaking grader to a per-exam `SpeakingRubricSpec` + generalize the FCE gate

**Goal.** Make speaking grading scale-driven (Cambridge 4×0-5 → /20 unchanged; IELTS 4 criteria 0-9 → overall band to nearest 0.5); old rows still parse; the FCE-only gate reads the registry.
**Requirements.** R1, R5, R6.
**Dependencies.** U1.
**Files.**
- `src/lib/exercises/speakingRubric.ts` (new) — `SpeakingRubricSpec` per scale: the three transcript criteria (Cambridge: GV/DM/IC; IELTS: Fluency&Coherence/Lexical/Grammatical) + the audio Pronunciation criterion, band range, overall rule.
- `src/lib/speaking/grade.ts` — `gradeTranscript` prompt + parser + `speakingFeedbackSchema` driven by the spec; add `bands: Record<criterionId, number>` (KTD5) with a back-compat `z.preprocess`; `speakingTotalBand`/`speakingMaxBand` become scale-aware (IELTS overall band/9; Cambridge /20). Pronunciation pass unchanged.
- **`src/app/(app)/dashboard/speaking/[id]/page.tsx`** (the REAL review surface — there is no `SpeakingFeedbackPanel.tsx`) — this page hardcodes the four Cambridge keys in a `CRITERIA` array, renders each as `${feedback[c.key]} / 5`, prints `{total} / {max}` (max 20 via `speakingTotalBand`/`speakingMaxBand`), and uses literal "Speaking Part N" labels. Drive ALL of these from `speakingRubricSpec(exam)`: criterion list + labels from the spec, the per-criterion denominator from the band range (`/9` for IELTS, `/5` for Cambridge), and the overall/max from the scale-aware total. Reading `feedback[c.key]` must move to `feedback.bands[criterionId]` so an IELTS row (no legacy keys) renders. The pronunciation heatmap (percentage-based) is scale-agnostic — unchanged.
- `src/actions/speaking.ts` / `src/actions/history.ts` — any literal fallback feedback object gains `bands` (tsc will flag); `gradeSpeakingAction` stores the overall **band** in `history.score` with band-scaled `max_score` for IELTS — which is exactly why diagnostics must surface it directly (KTD9/U1), not re-relabel.
- `src/lib/mock/papers.ts` — `speakingSupported(exam)` → registry-driven via the `isSpeakingSlug` helper (not `=== "FCE"`), **but keep IELTS out of the mock until the IELTS-mock sub-phase**: guard with `examScale(exam) === "cefr"` (or check the slugs are the Cambridge `speaking_part*` set), because `SPEAKING_PARTS` is the Cambridge roster and `mockPapers("full")` would otherwise assemble a Cambridge speaking paper under an IELTS label. Note: `src/lib/mock/timing.ts` has no IELTS speaking entry — a prerequisite for the deferred IELTS mock, called out here so it is not a surprise.
**Approach.** Direct parallel of the Phase 6.1 writing `WritingRubricSpec` (KTD3/KTD4 of that plan). Cambridge spec reproduces the current prompt + `/20` verbatim. Back-compat preprocess on the stored-feedback path. **No test runner** — verify the back-compat path by the characterization method below, not a `.test.ts`.
**Execution note.** Characterization-first on the back-compat path: parse a real stored Cambridge `speaking_feedback` JSON (a throwaway node probe reading a row's `speaking_feedback`) before the change; assert identical parse + the review page renders identically after.
**Test scenarios** (manual / throwaway probe, no test runner).
- Covers R5. An IELTS speaking grade returns 4 IELTS-labeled criteria each 0-9 and an overall band = average of the four to the nearest 0.5; the review page shows `N / 9` and "Band X.X", not `N / 5` and "… / 20".
- Covers R1/R6. A Cambridge speaking grade returns the same four criteria 0-5 and `/20` total as before; a persisted pre-change Cambridge feedback row parses and the review page renders identically (no "marker unavailable" banner).
- Covers R6. The degraded `/15` path (pronunciation unavailable) still works on both scales.
- Edge: a model half-band for an IELTS criterion is clamped/rounded into the 0-9 integer-per-criterion contract (overall keeps the 0.5).
**Verification.** Cambridge grades + stored rows + review page byte-identical; IELTS grades render on the 9-band scale; `speakingSupported` true for IELTS practice but IELTS still excluded from the mock; diagnostics speaking band matches the stored band (KTD9).

### U10. IELTS Speaking slugs + generation + turn-taking + exemplars

**Goal.** Add the three IELTS speaking slugs (interview, cue-card long turn, two-way discussion), their generation, turn pacing, the cue-card on-screen surface, and exemplars; the live runtime is otherwise reused.
**Requirements.** R5, R7.
**Dependencies.** U9.
**Files.**
- `src/lib/exercises/types.ts` — `ielts_speaking_part1/2/3` slugs + Zod seeds. `part1`/`part3` reuse the examiner-led seed shape (persona/opening/themes); `ielts_speaking_part2` is the **cue card** (`topicCard`, `bulletPrompts: string[]`, `roundOffQuestion`) — no photos. Add to the union + `partIdByType` + `SpeakingExercise`.
- `src/lib/gemini/schemas.ts` + `src/lib/gemini/prompts.ts` — JSON contracts + generation branches (the speaking branch already skips paper-framing); inject `ieltsSpeakingExemplarBlock`.
- `src/lib/exercises/generate.ts` — speaking seeds bypass the generic generator like the existing speaking parts; add normalize/`exerciseTypeByPart` rows as `tsc` requires.
- `src/actions/speaking.ts` — **`SPEAKING_FRAMES` + the `openingText`/`persona` maps** gain `ielts_speaking_part1/2/3` entries (these are exhaustive `Record<SpeakingPartId>`/switches, so `tsc` flags them). `planTurn` cases: Part 1 examiner-led interview; **Part 2 = examiner reads the cue card, then ONE ~1-2 min uninterrupted candidate long turn (`maxCandidateTurns` = the long turn + the round-off), then the round-off question** (deterministic pacing, distinct from Cambridge Part 2's photo long turn); Part 3 examiner-led two-way discussion.
- `src/components/exercises/Speaking.tsx` — **one additive change**: when the seed is `ielts_speaking_part2`, render the cue-card as a **persistent on-screen panel** (`topicCard` heading + `bulletPrompts` list + the round-off question) visible from when the examiner starts reading the card until the round-off, gated by a `showCueCard` flag the seed/`planTurn` exposes. The VAD turn loop, recorder, and `InterviewSession` are otherwise untouched.
- `src/lib/speaking/voiceActivity.ts` (or the VAD config Speaking.tsx passes) — **raise/override the ~45s hard-cap for the cue-card long turn** so a genuine 1-2 min answer is not truncated mid-turn; the "1-2 min uninterrupted" claim is runtime-unverified until tested on a live mic (degrade: the "Done speaking" button already force-ends a turn).
- `src/lib/speaking/ieltsSpeakingExemplars.ts` (new) — one gold exemplar per IELTS speaking part (Firecrawl scrape of public IELTS speaking tests; the Part 2 cue-card prompts as text).
- `src/lib/exercises/itemDetails.ts` / `questionNumbers.ts` / `diagnostics/skills.ts` (→ `speaking`, via the U1 helper) / `ExerciseRenderer.tsx` (speaking dispatch) — fill the maps `tsc` flags.
- `src/lib/exams/registry.ts` — IELTS_A + IELTS_GT `supportedParts` gain the three speaking slugs.
**Approach.** KTD6 — the cue card is the one new seed shape AND the one new on-screen surface; the interview/discussion reuse the existing shape under new slugs. The grader (U9) already targets the candidate only.
**Test scenarios.**
- Covers R5. `generateExerciseAction("IELTS_A","ielts_speaking_part2")` returns a cue-card seed (topic + bullet prompts + round-off) that `exerciseSchema.parse` accepts.
- Covers R5. `planTurn` for Part 2 yields: examiner reads card → single long candidate turn → round-off question → close (no mid-turn examiner interruption); the cue-card panel is visible throughout the long turn.
- Covers R5. On a live mic, a ~90s answer to the cue card is NOT cut off by the VAD hard-cap (raised for this part).
- Covers R7. Each IELTS speaking prompt injects its exemplar and instructs a new-topic generation.
**Verification.** `tsc` green; a live IELTS speaking session runs end-to-end on the preview (examiner TTS → cue-card panel → mic long turn not truncated → grade); IELTS examiner voice distinct as configured.

### U11. IELTS Speaking surfacing + review route + verification

**Goal.** Expose IELTS speaking in the selector/Settings, ensure the speaking review route accepts the new slugs, localize chrome; ship Phase C.
**Requirements.** R5, R8.
**Dependencies.** U9, U10.
**Files.**
- `src/components/PracticeSelectorForm.tsx` — IELTS speaking parts appear via `registry.supportedParts` (no array edit); the new two-step exam-first flow groups them under a "Speaking" paper.
- the speaking review route (`src/app/(app)/dashboard/speaking/[id]/page.tsx`) — its gate currently `notFound()`s unless the part `startsWith("speaking_part")`, which the new `ielts_speaking_*` slugs FAIL. **Concrete fix:** change the gate to `isSpeakingSlug(part)` (the U1 helper) — not a wider string prefix — so it admits both Cambridge and IELTS speaking and nothing else.
- `messages/{en,ro,es,fr}/parts.json` + `practice.json` — IELTS speaking headings/instructions + "Speaking" group label (R8).
**Approach.** Registry-driven surfacing (same as IELTS Writing U6). The review-route gate is the documented 404 trap — the `isSpeakingSlug` swap is the fix; verify it by opening an actual IELTS speaking attempt (it must not 404).
**Test scenarios.**
- Covers R5. Selecting an IELTS exam shows a "Speaking" group with the three IELTS speaking parts; a completed IELTS speaking attempt opens its review page (no `notFound()`).
- Covers R8. `npm run i18n:check` passes; headings/instructions render localized.
**Verification.** Full IELTS speaking round-trip on preview (generate → converse → grade → review → diagnostics shows speaking band/9); **ship Phase C**.

---

## Scope Boundaries

### In scope
- IELTS Reading: True/False/Not Given, Matching Headings, Completion.
- IELTS Listening: Completion (Sections 1/4), Multiple Choice (Sections 2/3).
- IELTS Speaking: 3-part structure (interview, cue-card long turn, two-way discussion),
  generalized 9-band speaking grader, generalized FCE gate.
- Transparent raw-%-to-band relabel for objective IELTS parts; exemplars +
  key-check per new task type; selector/Settings/i18n surfacing; one additive
  migration.

### Deferred to follow-up (later Phase 6 sub-phases / fast-follows)
- Rarer/visual IELTS task types: matching-information, matching-features/sentence-endings,
  flow-chart/diagram completion, **map/plan labelling** (needs a visual answer surface).
- A full timed **IELTS mock** (3-passage mixed-question Reading paper, 4-section
  Listening) — the paper-anatomy generalization in [src/lib/mock/papers.ts](../../src/lib/mock/papers.ts)
  beyond per-task practice. Single-task practice is what ships here (KTD1).
- A generalized multi-exam bake-off harness (`active/cambridge-bakeoff/` stays
  Cambridge-only; IELTS exemplars are added inline).
- Spanish DELE (6.5), French DELF (6.6), TOEFL (6.7).

### Out of scope (non-goals)
- No heterogeneous mixed-question-per-passage renderer/scorer (KTD1).
- No official 40-question raw→band conversion claim (KTD3 — transparent estimate only).
- No new speaking client runtime (KTD6 — `Speaking.tsx`/VAD reused).
- No image/chart modality for reading/listening (text-only task types only).

---

## Risks & Mitigations

- **`tsc` red sprawl when adding 5 reading/listening slugs (and 3 speaking).**
  Expected and is the checklist — fill every flagged `Record<PartId>`/`switch`;
  don't push until green and `git status` is clean (the documented "green local
  build with an uncommitted fix still fails on Vercel" lesson). Add **one slug at
  a time** within a unit so the red set stays comprehensible.
- **🔴 Prefix gates compile green while broken (KTD8) — the highest-risk class.**
  `startsWith("listening_"/"speaking_"/"speaking_part")` checks and the `aiExplain`
  `Set`s do NOT fail `tsc` for the new `ielts_*` slugs, so a "green build" can ship
  with no IELTS audio, IELTS speaking 404ing on review, and IELTS listening/speaking
  mis-aggregating as reading in diagnostics. Mitigation: U1 introduces shared
  `src/lib/exams/slugs.ts` helpers and audits every call site (grep `startsWith("listening`,
  `startsWith("speaking`, and the explainable Sets); the U1 probes assert routing for
  a sample IELTS slug before any phase ships.
- **🔴 Band double-relabel (KTD9).** Surfacing a stored band through the %→band
  relabel inflates it (6.5 shown as ~7.6) and already affects shipped IELTS Writing.
  Mitigation: U1 makes diagnostics read the stored band for band-scored skills; the
  U1 probe asserts a 6.5 attempt shows ~6.5.
- **No test runner — `.test.ts` files would be dead code.** CLAUDE.md: "No test
  runner configured." Mitigation: every "test scenario" here is verified by the
  project's actual pattern — `npx tsc --noEmit`, `npm run build`, a throwaway node
  probe, and characterization parse-before/after — NOT by `.test.ts` files (none are
  created).
- **Not Given vs False ambiguity (R7).** The signature IELTS-generation trap.
  Mitigation: per-task gold exemplar + the T/F/NG key-check pass (U5) that
  verifies the keyed verdict is actually supported/absent in the passage; regen on
  failure.
- **Listening audio cost/latency.** Mitigation: reuse the content-hash cache
  (synth once per unique exercise), the same-speaker line-merge, and the per-attempt
  timeout budget; degrade to transcript on any failure (never Web Speech).
- **Speaking grader generalization breaks stored Cambridge feedback OR the hardcoded
  review page (R6).** The real risk surface is `dashboard/speaking/[id]/page.tsx`,
  which hardcodes the four Cambridge keys, `/5`, and `/20`. Mitigation: KTD5
  back-compat preprocess + drive that page from `speakingRubricSpec(exam)` (U9) +
  a characterization parse probe on a real stored row; the `accepted:false` banner is
  the canary.
- **Migration not applied to the live DB.** Mitigation: apply via Supabase MCP and
  confirm with `list_migrations` before Phase A persists (the "file existing ≠
  applied" trap); the constraint is additive so production is unaffected.
- **Webm/opus mic input unreliable for IELTS speaking assessment.** Mitigation:
  the existing documented fallback — degrade to the transcript-based grade; the
  Azure per-word heatmap simply doesn't render.

---

## System-Wide Impact

- **Prefix gates are the silent-failure surface (KTD8).** The `Record<PartId>` maps
  + exhaustive switches are `tsc`-enforced, but the string-prefix gates
  (`generateExerciseAction` routing, `isListeningExercise`, `diagnosticSkillForPart`,
  the speaking review-route gate, the `aiExplain` Sets) are NOT — they compile green
  while misrouting the new slugs. U1 introduces `src/lib/exams/slugs.ts` and fixes
  every call site; an attempt persisted before that fix would have no audio or
  aggregate under the wrong skill.
- **Diagnostics/readiness** now aggregate IELTS Reading/Listening/Speaking; a
  mixed-exam history (a user who did FCE and IELTS) renders each on its own scale
  (per-attempt/per-skill, so natural). The U1 `diagnosticSkillForPart` fix maps every
  new slug; KTD9 ensures band-scored skills (speaking, IELTS writing) show their
  stored band, not a re-derived %→band value.
- **Mock/custom-test builder** stay Cambridge-only here (IELTS mock deferred). U9
  guards `speakingSupported` with `examScale(exam) === "cefr"` so generalizing it off
  FCE does NOT leak the Cambridge `SPEAKING_PARTS` roster into an IELTS mock; the
  existing `examScale !== "cefr"` / `examSupportsPart` guards cover the rest.
  `src/lib/mock/timing.ts` has no IELTS speaking entry — a documented prerequisite of
  the deferred IELTS mock.
- **i18n**: new `parts` + `practice` chrome keys only; all generated IELTS content
  stays in English (R8). Run `npm run i18n:check` at each phase boundary.
- **One additive migration** (0020) on the shared Supabase DB; production
  (Cambridge-only) is untouched. Preview deploy is the verification surface (test
  login `test@nexuswork.app` / `NexusDemo2026!`).

---

## Assumptions (proceeding without further questions, per the session's autonomous posture)

These are scope bets recorded so they can be corrected at `/ce-work` time:

1. **Task-type breadth = the curated set in KTD2** (3 reading + 2 listening + 3
   speaking). If the jury wants the rarer types (map labelling, matching-info),
   they are fast-follows, not part of this plan.
2. **Single-task practice, not full timed IELTS papers** (KTD1). The full mock is
   a deferred paper-anatomy slice.
3. **Both IELTS variants share the Reading/Listening/Speaking SLUGS**, but the
   Reading generation prompt **branches passage genre on the variant** (Academic =
   academic/scientific passages; GT = workplace/everyday notices and articles) so GT
   is not just a relabeled Academic exam (KTD2). Listening/Speaking content is shared
   (they don't differ by variant in the real exam). This is now a deliberate
   prompt-framing switch in U2/U5/U6, not an unaddressed footnote.
4. **Band relabel uses one boundary set** (KTD3); a per-variant Academic/GT
   reading boundary table is a later refinement.
5. **Phases ship independently** (A → B → C), each its own commit + preview, with
   U1's migration landing first.

---

## Open Questions (execution-time)

- Exact IELTS band-descriptor wording for the speaking grader prompt — resolve
  from official public IELTS Speaking band descriptors during U9 (not structural).
- Whether `ielts_reading_completion` needs separate note/summary/sentence
  sub-variants or one completion shape covers them — decide in U4 from what the
  exemplar/generation actually produces (one shape is the default).
- Final per-part question counts (statements/paragraphs/gaps/questions) — set in
  each unit's Zod to match the exemplar; the numbers above (~7/6/8/10/6) are
  starting points.
- Whether to fold the two IELTS listening slugs' `listeningSegments` cases into one
  shared helper — implementer's call in U6/U7 if the two shapes converge.
