# Phase 6 — Exam & Language Expansion (sub-phase breakdown)

Zooms into **Phase 6** of [roadmap.md](roadmap.md). Phase 6 is the single biggest theme (~1-2 weeks, four exam families, several new task types), so it is decomposed here into ordered, individually buildable sub-phases. Each sub-phase below is sized to be its **own future `/ce-plan` target** and its own commit/PR.

Created: 2026-06-22

> How to use this doc: pick the next sub-phase, run `/ce-plan` on it (point it at the sub-phase section), then `/ce-work`. Build order and dependencies are at the bottom.

---

## Where the engine stands today (the constraint that shapes everything)

The generation/scoring engine is **language-agnostic in spirit but Cambridge-coupled in code**. Concretely:

- **`exam` is a hardcoded 5-value enum** — `EXAM_CODES = ["KET","PET","FCE","CAE","CPE"]` in [types.ts](../src/lib/exercises/types.ts), and **every** exercise Zod schema carries `exam: examSchema`.
- **Every exam-specific fact lives in a `Record<Exam, …>` table.** Difficulty descriptors in [prompts.ts](../src/lib/gemini/prompts.ts); `WRITING_EXAM_SPECS`, `WRITING_WORD_RANGE`, `WRITING_PART1_GENRE_BY_LEVEL`, `WRITING_PART2_GENRES_BY_LEVEL`, `WRITING_LEVEL_RUBRIC` in [writing.ts](../src/lib/exercises/writing.ts); `EXAM_TARGET_LEVEL` and `SKILL_WEIGHTS` in [readiness.ts](../src/lib/diagnostics/readiness.ts); the mock paper roster in [papers.ts](../src/lib/mock/papers.ts); the exemplar lookup key `f"{exam}_{part}"` in `active/cambridge-bakeoff/gold_exemplars.py`.
- **`partSchema` is Cambridge-shaped** — 17 fixed slugs (use-of-english part1-4, reading part5-7, writing part1-2, listening part1-4, speaking part1-4). IELTS and TOEFL have a different paper anatomy, so they need new task-type slugs, not just new content.
- **Scoring is CEFR-anchored.** Readiness bands are expressed relative to one CEFR level per exam (KET=A2 … CPE=C2). That works as-is for any CEFR exam, but **not** for IELTS (9-band) or TOEFL (0-30).
- **Two reusable properties make this tractable:**
  1. **Compiler-enforced completeness.** Adding a value to `EXAM_CODES` (or a slug to `partSchema`) turns `tsc` red at every `Record<Exam>` / exhaustive `switch` until the new exam is fully wired. This is the same pattern documented for part-slug additions in `CLAUDE.md` — `npx tsc --noEmit` *is* the expansion checklist.
  2. **Clean seams already exist.** TTS/STT sit behind `synthesizeSpeech`/`transcribeSpeech` (Azure, multi-locale voices available); the native-language (L1) layer shipped in Phase 1; PDF, the `sessions` table, and the custom-test builder shipped in Phase 5; the score-renderer is source-agnostic (Phase 2). Expansion consumes these, it does not rebuild them.

**Takeaway:** the real Phase 6 work splits into (a) a one-time **exam-family foundation** that turns "Cambridge enum" into "exam registry with a pluggable scoring scale and paper anatomy", then (b) per-exam slices that are mostly config + a small number of genuinely new task types.

---

## Central sequencing decision (resolve before 6.1)

The roadmap orders Phase 6 **IELTS → Spanish → French → TOEFL** for market reasons. Architecturally the cost order is different, and it is worth naming the tension explicitly:

| First non-Cambridge exam | Cheaper because | More expensive because |
|---|---|---|
| **IELTS** (roadmap pick) | English — no new TTS/STT locale; Writing Task 2 reuses the essay path | Non-CEFR **9-band scale** (new scoring math), Academic/General split, **charts** task (new input modality), different R/L/S formats (new part slugs) |
| **Spanish DELE** (architecturally cheapest) | CEFR-native (slots into existing readiness bands), task shapes close to Cambridge | New **target language** (es voices, Spanish prompts/rubrics/exemplars), proves the engine is language-agnostic for the first time |

**Recommendation:** keep **IELTS first** per the roadmap (bigger English-prep market, and it forces the scale abstraction early so Spanish/French/TOEFL all benefit). But build the foundation (6.0) **scale-agnostic from day one** so DELE/DELF are pure config and TOEFL only adds a scale + one task type. If the priority flips to "ship a second language fastest," do 6.5 (Spanish) immediately after 6.0 and defer the IELTS R/L/S slices.

A second decision rides along: **IELTS Academic vs General Training.** They share Listening and Speaking but differ in Reading and Writing. Recommendation: treat the variant as a property of the exam-spec (an `IELTS_A` / `IELTS_GT` pair, or one `IELTS` exam with a `variant` field), decided in 6.0.

---

## Sub-phases at a glance

| # | Sub-phase | Effort | Depends on | New task types? |
|---|---|---|---|---|
| 6.0 | Exam-family foundation (registry + pluggable scale + paper anatomy) | Med-High | — | No (refactor) |
| 6.1 | IELTS Writing (GT Task 1 + Academic Task 2) | Low-Med | 6.0 | No (reuse writing path) |
| 6.2 | IELTS Academic Writing Task 1 (charts) | Med-High | 6.1 | **Yes** (visual data prompt) |
| 6.3 | IELTS Reading + Listening | High | 6.0 | **Yes** (IELTS formats) |
| 6.4 | IELTS Speaking | Med | 6.0, speaking generalized off FCE | **Yes** (3-part IELTS) |
| 6.5 | Spanish DELE/SIELE | Med | 6.0 | No (config + locale) |
| 6.6 | French DELF/DALF | Low | 6.5 | No (config, reuses 6.5 plumbing) |
| 6.7 | TOEFL iBT integrated task | High | 6.0 | **Yes** (read+listen+write synthesis) |

Authenticity rigor (gold exemplars + key-check) is **not a sub-phase** — it is a recurring cost folded into each slice (see "Per-exam authenticity rigor" below).

---

## 6.0 — Exam-family foundation (the shared primitive)

**Goal.** Convert the hardcoded Cambridge assumptions into a pluggable **exam registry** so every later sub-phase is "add a config entry (+ maybe one task type)" rather than "edit 10 files." Refactor the existing 5 exams onto it with **zero behavior change**.

**What it builds.**
- An **exam-spec abstraction**: per-exam target scale, difficulty descriptor, voice locale, paper anatomy (which part slugs, in which order), exemplar lookup key. Replaces the scattered `Record<Exam>` tables with one registry (or makes them all key off it).
- A **pluggable scoring scale**: today readiness is hardwired to CEFR band labels in [readiness.ts](../src/lib/diagnostics/readiness.ts). Generalize to `scale: "cefr" | "ielts_9band" | "toefl_30"` so `EXAM_TARGET_LEVEL`, `READINESS_BANDS`, and the score report render the right units. CEFR exams keep identical output.
- **Paper-anatomy decoupling**: [papers.ts](../src/lib/mock/papers.ts) hardcodes the Cambridge 17-slug roster and `speakingSupported(exam) === "FCE"`. Make the roster a property of the exam-spec so IELTS can declare its own parts.

**Reuses.** The whole generate/score/render pipeline; the compiler-completeness pattern is the test harness.
**New.** The registry module + the scale abstraction. No new user-facing feature.
**Risk-killer.** The refactor must be **behavior-preserving for KET/PET/FCE/CAE/CPE** — same generated output, same readiness numbers, same mock papers. Execution note: characterization-first (snapshot a few generated exercises + readiness formulas for the 5 exams before refactoring, assert identical after).
**Becomes its own plan.** Yes — this is the load-bearing one; plan it carefully.

> Pragmatic alternative: fold 6.0 into 6.1 and let IELTS be the first concrete consumer that forces the abstraction. Cleaner as a standalone slice, but co-building is acceptable if you want one PR. Decide at plan time.

---

## 6.1 — IELTS Writing (GT Task 1 + Academic Task 2)

**Goal.** The lowest-build IELTS entry. GT Writing Task 1 (a letter) and Academic Writing Task 2 (an opinion/discursive essay) both map onto the **existing writing path** — `gradeWriting` + the writing renderer — with new specs.

**Reuses.** The entire writing pipeline: `writingExamSpec`, the grader ([aiWritingFeedback.ts](../src/lib/exercises/aiWritingFeedback.ts)), the writing review UI, Phase-1 sentence-rewrite feedback.
**New.** IELTS entries in the writing spec tables (`WRITING_EXAM_SPECS`, `WRITING_WORD_RANGE`, rubric), **9-band Writing descriptors** (Task Achievement / Coherence / Lexical Resource / Grammatical Range, each 0-9) replacing the Cambridge 0-5 bands for IELTS, the GT-letter + Academic-essay task shapes, and IELTS writing exemplars.
**Risk-killer.** The 9-band grader must produce defensible band scores, not a relabeled 0-5. Anchor each band on official IELTS descriptors in the prompt and validate against a few real exemplars before shipping (reuse the bake-off idea).
**Effort.** Low-Med.

---

## 6.2 — IELTS Academic Writing Task 1 (charts)

**Goal.** The one genuinely new IELTS task type: describe/interpret a chart, graph, table, or process diagram in ~150 words.

**Reuses.** The writing grader + 9-band descriptors from 6.1; the **OpenRouter image-generation capability already proven for the speaking Part 2 photos** (CLAUDE.md: image gen on the same `OPENROUTER_API_KEY`) to render the chart, OR a deterministic chart rendered from generated data.
**New.** A visual data-prompt task type (the candidate sees a chart, not text), Task 1-specific band descriptors, and a generation strategy for charts that are unambiguous and describable. Likely a new exercise `type` (a writing task with an image/data prompt).
**Risk-killer.** A generated chart must be internally consistent and have a single correct factual description, or the grader can't judge accuracy. Prefer **generate structured data → render a real chart** over "ask the model for a chart image," so the ground-truth values are known and the description can be checked.
**Effort.** Med-High (riskiest IELTS slice — new input modality + grounded-data generation).

---

## 6.3 — IELTS Reading + Listening

**Goal.** IELTS-format Reading (3 passages; True/False/Not Given, matching headings, sentence/summary completion) and Listening (4 sections, 40 questions, form/note completion + MCQ) scored on the raw-score→9-band conversion.

**Reuses.** The listening audio pipeline (Azure TTS, voice catalog, the seekable player, content-hash cache); reading renderer patterns; the `scoreExercise` exact-match + `verifyAlternativeAnswers` fuzzy-accept layer.
**New.** Several **new part slugs** for IELTS task types (T/F/NG, matching headings, etc. — each follows the documented "add one slug → fill every `Record` → `tsc` green" vertical-slice pattern); the raw-score→band conversion table; IELTS reading/listening exemplars. IELTS Listening is one long section set, not 8 short extracts, so the segment/audio-job shape differs.
**Risk-killer.** Not Given vs False is the classic ambiguity trap — the generator must produce items where the distinction is genuinely determinable from the passage. Lean on per-part exemplars + a key-check pass.
**Effort.** High (the most new task types in one slice; consider splitting Reading and Listening into 6.3a/6.3b at plan time).

---

## 6.4 — IELTS Speaking

**Goal.** The IELTS Speaking format (Part 1 intro/interview, Part 2 long-turn cue card, Part 3 two-way discussion) on the existing live conversational simulator.

**Reuses.** The whole speaking pipeline — TTS examiner, STT, VAD turn-taking, the audio-based grader, and the Phase-4 Azure Pronunciation Assessment heatmap/fluency.
**New.** IELTS speaking **9-band descriptors** (Fluency/Coherence, Lexical Resource, Grammatical Range, Pronunciation), the 3-part IELTS structure (the cue-card long turn differs from Cambridge Part 2), and — prerequisite — **generalizing speaking beyond FCE** (today `speakingSupported(exam) === "FCE"` in [papers.ts](../src/lib/mock/papers.ts) and the simulator was built FCE-only). That generalization is small but real and belongs here (or in 6.0).
**Risk-killer.** Same as the existing speaking feature: webm/opus mic input may be unreliable for assessment — degrade to the text-transcript grade (already the documented fallback).
**Effort.** Med.

---

## 6.5 — Spanish DELE / SIELE

**Goal.** The first **non-English** exam. Proves the engine is genuinely language-agnostic. DELE is CEFR-native (A1-C2), so it slots into the existing readiness/band logic with no new scale.

**Reuses.** The exam-family registry (6.0), the CEFR scale, the whole generate/score/render pipeline, the L1 layer (Phase 1 already shows native-language explanations — here the *target* language changes, which is the new axis).
**New.** Spanish exam-spec entries; **es-ES/es-MX Azure voices** (the voice catalog already pulls per-locale rosters — point it at Spanish); Spanish prompts/rubrics; Spanish gold exemplars; locale handling so the generator writes Spanish content while the UI/L1 stays in the learner's language.
**Risk-killer.** Per-format authenticity — DELE task structures differ from Cambridge. Each new task needs its own gold exemplar + key-check pass (generalize `active/cambridge-bakeoff/` to a multi-exam harness, or add a Spanish exemplar set).
**Effort.** Med.

---

## 6.6 — French DELF / DALF

**Goal.** Second non-English exam. Now cheap because it reuses every Spanish seam from 6.5.

**Reuses.** Everything from 6.5 — the locale/voice plumbing, the CEFR scale, the multi-exam exemplar harness. This is the "second language is almost free once the first one exists" payoff.
**New.** French exam-spec entries, **fr-FR Azure voices**, French prompts/rubrics/exemplars.
**Risk-killer.** Same authenticity-per-format rule; DELF/DALF rubrics are CEFR-anchored, which helps.
**Effort.** Low (mostly config if 6.5 generalized the seams correctly — if French needs new code, 6.5 under-generalized).

---

## 6.7 — TOEFL iBT integrated task

**Goal.** The TOEFL integrated writing/speaking task: **read a passage + listen to a lecture + produce a synthesis**. A genuinely new multi-modal exercise type that chains existing reading + listening + writing/speaking parts.

**Reuses.** The reading renderer, the listening audio pipeline, and the writing/speaking graders — composed into one new flow.
**New.** A new exercise `type` that bundles a passage + an audio lecture + a synthesis response, the TOEFL **0-30 scale** (another scoring-scale plug into 6.0's abstraction), and TOEFL exemplars. State/sequencing within one task (read → listen → write) may reuse the `sessions` table.
**Risk-killer.** The integrated task only works if the passage and lecture genuinely interrelate (agree/disagree/extend) — generate them as a pair with a defined relationship, not independently.
**Effort.** High (biggest new task type; do last, after the scale abstraction is battle-tested by IELTS).

---

## Per-exam authenticity rigor (recurring cost, every slice)

Each new exam/format inherits the project rule: **don't ship a format you can't make authentic.** For every slice above, the work includes:

- One real gold exemplar per new part (sourced like the existing Cambridge set — Firecrawl scrape of public practice tests), injected into the prompt as "copy the format, write a new item."
- A creation-time key-check pass (reuse the `verifyGeneratedKey` / deterministic-guard pattern in [aiCheck.ts](../src/lib/exercises/aiCheck.ts)) tuned to the new task type.
- A measurement pass in a **generalized bake-off harness** (today `active/cambridge-bakeoff/` is Cambridge-only and keyed `{exam}_{part}` — widen it to the new exam codes, or stand up a sibling harness).

Budget this as ~25-40% of each slice's effort. It is the difference between a demo and a jury-credible exam.

---

## Build order & dependencies

```
6.0  Exam-family foundation  ──┬─────────────────────────────────────────────┐
   (scale-agnostic registry)   │                                             │
                               6.1 IELTS Writing (GT T1 + Acad T2)           6.5 Spanish DELE
                                │                                             │
                               6.2 IELTS Acad Writing T1 (charts)            6.6 French DELF (reuses 6.5)
                                │
                               6.3 IELTS Reading + Listening
                                │
                               6.4 IELTS Speaking (generalize speaking off FCE)
                                                         │
                                                        6.7 TOEFL integrated (needs scale abstraction proven)
```

- **6.0 blocks everything.** Build it (or fold it into 6.1) first.
- The IELTS chain **6.1 → 6.2 → 6.3 → 6.4** is the roadmap's market-first path.
- The language chain **6.5 → 6.6** can run **in parallel with the IELTS chain** once 6.0 lands — they touch different exam-spec entries and don't conflict. Good candidate for "ship a second language while IELTS R/L/S is in flight."
- **6.7 last** — it wants the scale abstraction (6.0) hardened by at least one non-CEFR exam (IELTS).

---

## Open decisions for Alex (settle at 6.0 plan time)

1. **First non-Cambridge exam: IELTS (market) or Spanish (cheapest)?** Recommendation: IELTS first, but make 6.0 scale-agnostic so the choice is reversible. *Recommended: IELTS.*
2. **IELTS Academic vs General Training modeling** — two exam codes (`IELTS_A` / `IELTS_GT`) or one exam with a `variant` field? Recommendation: decide in 6.0; a `variant` field keeps the registry smaller.
3. **Build 6.0 standalone or fold into 6.1?** Standalone is cleaner and de-risks the refactor; folding is one fewer PR. *Recommended: standalone.*
4. **Charts (6.2): generate-data-then-render vs model-drawn image?** Recommendation: generate structured data → render a real chart, so the ground-truth values are known and the description is checkable. *Recommended: data-then-render.*
5. **Split 6.3?** IELTS Reading and Listening are each large. Recommendation: allow 6.3a (Reading) / 6.3b (Listening) at plan time if scope balloons.
