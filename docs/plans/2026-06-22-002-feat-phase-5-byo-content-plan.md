---
title: "feat: Phase 5 remainder — bring-your-own-content (paste text → exercises, word list → drill)"
type: feat
status: completed
date: 2026-06-22
origin: docs/roadmap.md (Phase 5, items 5.6 + 5.7)
---

# feat: Phase 5 remainder — bring-your-own-content

## Summary

The two deferred Phase 5 "bring-your-own-content" features, now that the core infra (mock/pacing/print/builder) has shipped:

1. **Paste-your-own-text → exercises** (roadmap 5.6): the learner pastes a passage and gets exam-format practice generated **from that text** — both a **Reading Part-5 multiple-choice** set and an **open-cloze** version.
2. **Custom word-list → in-context drill** (roadmap 5.7): the learner enters a set of words and drills them as a multiple-choice cloze, **persisted as a normal attempt** so it shows in diagnostics and the mistake hub.

Both reuse the existing generation → render → score → store → review machinery almost entirely. The only genuinely new code is two text-anchored generation actions and two small input screens; everything downstream (the `ExerciseRenderer`, `scoreExercise`, `submitAttemptAction` → `history`, the review page, AI explanations, mistake log, diagnostics) is reuse because both features produce **standard `Exercise` values of existing types**.

**No new exercise type and no migration** (see KTD3) — the word-list drill persists by assembling into `use_of_english_part1`.

**No automated test runner exists** (`CLAUDE.md`: "No test runner configured"); verification is `npx tsc --noEmit` + `npm run build` + manual preview. Each unit's **Verification** lists concrete manual scenarios.

---

## Problem Frame

Today every exercise is generated from a topic the engine picks. Learners can't practise on **their own material** — the article they're reading, their teacher's text, or the specific vocabulary they keep forgetting. Two gaps:

- No way to turn a chosen passage into exam questions about it.
- No way to drill a personal word list in context and have it counted toward progress.

Both are pure additions on top of the existing engine; neither changes any current behavior.

---

## Requirements

Traced to `docs/roadmap.md` Phase 5. IDs are plan-local.

- **R1 — Paste text → Reading MC.** Given a pasted passage, generate a Cambridge Part-5-style multiple-choice set **about that passage** (6 questions), runnable and markable through the normal flow, ending in the review page. (Roadmap 5.6)
- **R2 — Paste text → open cloze.** Given the same passage, optionally generate an open-cloze (8 blanks drawn from the text) the learner types into; scored via the existing alternative-answer acceptance. (Roadmap 5.6)
- **R3 — Word list → in-context drill.** Given a set of words, generate a multiple-choice cloze that tests each word in a fresh sentence, drillable through the normal flow. (Roadmap 5.7)
- **R4 — Word-list persistence.** Each word-list drill is stored as a `history` attempt, so it appears in diagnostics (Use of English) and is re-drillable from the mistake hub. (Roadmap 5.7, per the user's "persist" choice)

---

## Key Technical Decisions

**KTD1 — Paste-text reuses the EXISTING generation pipeline with a text-anchored prompt.** The model emits the same `schemaByPart[part]` JSON contract the engine already uses, but the prompt supplies the learner's passage and instructs the model to build questions **about it** (Part 5) or to blank words **from it** (open cloze). The output runs through the existing `normalizeGeneratedPayload` → `exerciseSchema.parse` → `validatePartShape`, so the result is an ordinary `reading_part5` / `use_of_english_part2` `Exercise` — indistinguishable downstream from a normally generated one. Reuses the renderer, scorer, history insert, explanations, and mistake log with zero new downstream code.

**KTD2 — The open-cloze multi-valid-answer risk is handled by an existing layer.** `use_of_english_part2` scoring already routes through `verifyAlternativeAnswers` in [src/lib/exercises/aiCheck.ts](src/lib/exercises/aiCheck.ts) (the AI judges each typed answer against the mark scheme), so a blank that legitimately accepts several words is still marked correct. The generation prompt additionally asks for blanks with a clear best answer to minimise ambiguity. This is why open cloze from arbitrary text is safe to ship.

**KTD3 — Word-list drills persist with NO new exercise type and NO migration — assemble into `use_of_english_part1`.** `part1` is exactly: a `text` with `[gap1]`…`[gap8]`, four `options` per gap, and one `correctAnswers` per gap (`src/lib/exercises/types.ts` `part1Zod`). A word-list drill of 8 words IS a multiple-choice cloze: take the per-word `{sentence, options, correctIndex}` from the existing `generateContextualDrillAction`, replace each sentence's `____` with `[gapN]`, concatenate the 8 sentences into the `text`, and fill `options`/`correctAnswers` per gap. The assembled value is a valid `part1` `Exercise` → it scores, stores, shows in diagnostics as Use of English, and is re-drillable from the mistake hub, all through the existing paths. (This is a strictly cheaper path to the same persisted outcome than inventing a `vocab_drill` type + migration; the persisted result the user asked for is unchanged.)

**KTD4 — Both features = a server-action generator + a small client form that hands the generated `Exercise` to a shared thin runner.** A trimmed `GeneratedExerciseRunner` renders `ExerciseRenderer` in active mode and submits via `submitAttemptAction` → redirects to the review page — the same submit path as normal practice, minus the "Another like this" button (which would otherwise link to the standard generator, not the user's content). No new renderer, scorer, or submit path.

**KTD5 — Word-list drills run in sets of 8** (part1's fixed gap count). The core flow drills one set of 8 → one attempt. Handling a list whose length isn't a multiple of 8 (require 8, pad, or chain multiple sets) is an implementation-time detail; multi-set chaining is a deferred follow-up.

---

## High-Level Technical Design

Both features converge on the existing submit/store/review path; only the *source* of the `Exercise` differs.

```mermaid
flowchart TD
    subgraph PasteText[Paste text - 5.6]
      A1[Paste passage + pick type] --> A2[generateFromTextAction]
      A2 -->|text-anchored prompt| A3[chatJson]
      A3 --> A4[normalizeGeneratedPayload + exerciseSchema.parse + validatePartShape]
      A4 --> EX[(reading_part5 OR use_of_english_part2 Exercise)]
    end
    subgraph WordList[Word list - 5.7]
      B1[Enter 8 words] --> B2[generateWordListExerciseAction]
      B2 -->|per word, parallel| B3[generateContextualDrillAction]
      B3 --> B4[assemble 8 items into part1: text + options + correctAnswers]
      B4 --> EX2[(use_of_english_part1 Exercise)]
    end
    EX --> R[GeneratedExerciseRunner -> ExerciseRenderer active]
    EX2 --> R
    R -->|submitAttemptAction| H[(history row)]
    H --> RV[review page + diagnostics + mistake hub]
```

---

## Implementation Units

### U1. Text-anchored generation (engine for 5.6)

**Goal:** Generate a `reading_part5` or `use_of_english_part2` `Exercise` from a pasted passage.

**Requirements:** R1, R2.

**Dependencies:** none.

**Files:**
- `src/lib/exercises/generateFromText.ts` (create)
- `src/actions/customContent.ts` (create — `generateFromTextAction`)

**Approach:**
- `generateFromText.ts`: a `buildFromTextPrompt(text, exam, part)` that injects the learner's passage and reuses the existing per-part JSON contract from `schemaByPart` ([src/lib/gemini/schemas.ts](src/lib/gemini/schemas.ts)). For `reading_part5`: "Using ONLY the passage below as the text, write 6 Cambridge Part-5 multiple-choice questions about it (detail, inference, tone, vocab-in-context); the passage is the `text` field verbatim." For `use_of_english_part2`: "Blank exactly 8 words from the passage (function words / collocations with a clear best answer); return the gapped text with `[gap1]`…`[gap8]` and the removed words as `correctAnswers`." Then `chatJson` → `normalizeGeneratedPayload` → `exerciseSchema.parse` → `validatePartShape` (all from [src/lib/exercises/generate.ts](src/lib/exercises/generate.ts)). Carry the existing generation timeout + one retry on validation failure.
- `generateFromTextAction({ text, exam, type })` (`"use server"`): Zod-validate (`text` 120–4000 chars; `exam` via `examSchema`; `type` ∈ {`reading_part5`,`use_of_english_part2`}), auth (`getClaims`), `consumeAiQuota`, call the lib, return `{ exercise }` or `{ error }`. Reuse `safeActionError` + `OpenRouterError` handling from `practice.ts`.

**Patterns to follow:** `generateExercise` pipeline in [src/lib/exercises/generate.ts](src/lib/exercises/generate.ts); `generateExerciseAction` auth/quota/error shape in [src/actions/practice.ts](src/actions/practice.ts); `schemaByPart` contract in [src/lib/gemini/schemas.ts](src/lib/gemini/schemas.ts).

**Test scenarios / Verification (manual — no runner):**
- *Part 5 happy path:* paste a ~250-word passage → returns a valid `reading_part5` with `text` = (essentially) the passage and 6 questions, each with 4 options and a correct answer present in its options.
- *Open cloze happy path:* same passage → a `use_of_english_part2` with 8 `[gapN]` tokens in `text` and 8 `correctAnswers`, each removed word actually absent from the gapped text.
- *Validation:* a 20-char paste is rejected ("text too short"); a 10,000-char paste is rejected/truncated; an invalid `type` is rejected.
- *Malformed model output:* a response missing questions retries once, then returns a clean error (no crash).
- *Auth/quota:* unauthenticated → "Unauthorized"; quota stub allows.

---

### U2. Paste-text screen + shared runner (surface for 5.6)

**Goal:** Let the learner paste, generate, and immediately do the exercise, persisting on submit.

**Requirements:** R1, R2.

**Dependencies:** U1.

**Files:**
- `src/components/content/GeneratedExerciseRunner.tsx` (create — shared by U4)
- `src/components/content/FromTextForm.tsx` (create)
- `src/app/(app)/practice/from-text/page.tsx` (create)

**Approach:**
- `GeneratedExerciseRunner` (`"use client"`): props `{ exercise }`. Renders `ExerciseRenderer mode="active"` + `onSubmit` → `submitAttemptAction` → `router.push('/dashboard/history/'+id)`. A trimmed `PracticeSession` WITHOUT the "Another like this" button (that button targets the standard generator, not the user's content — KTD4). Shows pending + error states like `PracticeSession`.
- `FromTextForm` (`"use client"`): a phase machine — `form` (textarea + exam picker + type toggle: Reading MC / Open cloze) → on generate, `useTransition` calls `generateFromTextAction`, shows a loading state → on success holds the `Exercise` in state and renders `GeneratedExerciseRunner`. A "start over" resets to the form.
- `/practice/from-text` page: `export const maxDuration = 200` (generation), renders `FromTextForm`.

**Patterns to follow:** [src/components/PracticeSession.tsx](src/components/PracticeSession.tsx) (submit + transition + redirect), the route `maxDuration` export on [practice/[exam]/[part]/page.tsx](<src/app/(app)/practice/[exam]/[part]/page.tsx>).

**Test scenarios / Verification (manual on preview):**
- *End-to-end Part 5:* paste a passage → "Generate Reading questions" → loading → the 6-question MC renders → answer + submit → lands on the normal review page with a score and explanations; the attempt appears in history.
- *End-to-end cloze:* same, choosing Open cloze → 8 gaps render → typing a valid synonym for an ambiguous blank is accepted (alt-answer path).
- *Error surfacing:* a too-short paste shows the inline error and doesn't navigate.
- *No "Another like this":* the generated exercise screen has no button that regenerates from the standard generator.

---

### U3. Word-list → part1 assembly (engine for 5.7)

**Goal:** Turn 8 words into a `use_of_english_part1` `Exercise`.

**Requirements:** R3, R4.

**Dependencies:** none (uses the existing `generateContextualDrillAction`).

**Files:**
- `src/actions/customContent.ts` (modify — add `generateWordListExerciseAction`)
- `src/lib/exercises/wordListExercise.ts` (create — pure assembly helper)

**Approach:**
- `assembleWordListPart1(exam, drills)` in `wordListExercise.ts`: given 8 `{ word, sentence, options, correctIndex }`, build a `part1` `Exercise` — for each drill, replace `____` with `[gapN]` and append the sentence to `text` (newline-separated); set `options.gapN` to the 4 options and `correctAnswers.gapN` to the correct option string. Title/topic = "Vocabulary drill" + a short label. Return `exerciseSchema.parse(...)` so it's validated.
- `generateWordListExerciseAction({ words, exam })` (`"use server"`): Zod-validate (`words` length exactly 8 for the core flow, each 1–40 chars, deduped), auth, `consumeAiQuota`, run `generateContextualDrillAction` per word in parallel (reuse `runWithConcurrency` from [src/lib/concurrency.ts](src/lib/concurrency.ts), concurrency 4), map each result + its word into a drill, `assembleWordListPart1`, return `{ exercise }`. If a per-word generation fails, surface a clear error (or drop+report) rather than producing a malformed part1.

**Patterns to follow:** `generateContextualDrillAction` in [src/actions/practice.ts](src/actions/practice.ts) (already returns `{sentence, options, correctIndex, explanation}`); `runWithConcurrency` in [src/lib/concurrency.ts](src/lib/concurrency.ts); `part1Zod` shape in [src/lib/exercises/types.ts](src/lib/exercises/types.ts).

**Test scenarios / Verification (manual):**
- *Happy path:* 8 words → a valid `part1` with `text` containing `[gap1]`…`[gap8]`, `options` (4 each) and `correctAnswers` (the target word) per gap; each target word does NOT appear elsewhere in its sentence.
- *Gap mapping:* the correct option for `gapN` is the word drilled for sentence N (round-trips through `scoreExercise`).
- *Validation:* 7 words rejected ("need 8"); a 60-char "word" rejected; duplicate words deduped before counting.
- *Per-word failure:* one word that the drill generator can't place returns a clean error, not a part1 with a missing gap.

---

### U4. Word-list screen + practice entry points (surface for 5.7)

**Goal:** Let the learner enter words, drill them, and have it persist; surface both new tools on `/practice`.

**Requirements:** R3, R4.

**Dependencies:** U2 (reuses `GeneratedExerciseRunner`), U3.

**Files:**
- `src/components/content/WordListForm.tsx` (create)
- `src/app/(app)/practice/word-list/page.tsx` (create)
- `src/app/(app)/practice/page.tsx` (modify — add a "Your content" section linking `/practice/from-text` + `/practice/word-list`)

**Approach:**
- `WordListForm` (`"use client"`): textarea or comma/newline word input + exam picker; on submit, `generateWordListExerciseAction` → render `GeneratedExerciseRunner` with the assembled `part1`. Submitting the drill persists it via the normal path (KTD3/KTD4) → review page → diagnostics/mistakes. Guidance copy: "Enter 8 words to drill." Multi-set (>8) is deferred (note in UI: "drilling 8 at a time").
- `/practice/word-list` page: `export const maxDuration = 200`, renders `WordListForm`.
- `/practice` page: add a third section ("Your content") with two cards mirroring the existing "Exam realism" section pattern, linking the two new routes.

**Patterns to follow:** [src/components/mock/CustomTestBuilder.tsx](src/components/mock/CustomTestBuilder.tsx) (level picker + list input + transition), the "Exam realism" section added to [src/app/(app)/practice/page.tsx](<src/app/(app)/practice/page.tsx>) in the core Phase 5 plan.

**Test scenarios / Verification (manual on preview):**
- *End-to-end:* enter 8 words → generate → an 8-gap MC cloze renders → answer + submit → review page shows the score; the attempt appears in **Diagnostics → Use of English** and in the **mistake hub** for any missed word.
- *Re-drill:* a missed word surfaces in the mistake hub and can be drilled again (existing similar-practice flow).
- *Entry points:* `/practice` shows a "Your content" section with working links to both tools.
- *Validation:* fewer than 8 words blocks generation with a clear message.

---

## Scope Boundaries

**In scope:** paste-text → Reading MC + open cloze (5.6); word-list → persisted in-context MC drill (5.7), for the existing five exams.

### Deferred to Follow-Up Work
- **Word-list multi-set chaining** (>8 words run as several sequential attempts) — core ships single sets of 8.
- **Paste-text → more types** (gapped text, word formation, multiple matching). Reading MC + open cloze cover the highest-value cases; others can reuse the same text-anchored pipeline later.
- **A dedicated `vocab_drill` exercise type / vocab mastery tracking over time** — that belongs in Teaching Mode (Track B)'s language graph, not exam history.
- **Custom-test topic-steer, react-pdf upgrade, SM-2** — unrelated deferred enhancements from the core Phase 5 plan.

### Not in this product's scope here
- Teaching Mode (Track B), exam/language expansion (Phase 6), teacher mode (Phase 7).

---

## Risks & Dependencies

- **Generation latency on paste-text / word-list.** A passage→6-questions call and 8 parallel word drills are each a few seconds; routes export `maxDuration = 200`. Same profile as existing generation.
- **Open-cloze ambiguity** — mitigated by the existing `verifyAlternativeAnswers` acceptance (KTD2) plus a "clear best answer" prompt instruction.
- **Word-list quality depends on `generateContextualDrillAction`** — it already validates the target word is present and is the keyed answer; the assembly trusts that contract and fails cleanly if a word can't be placed.
- **"Another like this" mismatch** — avoided by the trimmed `GeneratedExerciseRunner` (KTD4); do not render full `PracticeSession` for these.
- **No migration, no schema change** — both features produce existing `Exercise` types; the `history_part_check` constraint already allows `use_of_english_part1/2` and `reading_part5`.

---

## Open / Deferred Questions (implementation-time)

- **Non-multiple-of-8 word lists:** require exactly 8, pad, or chain sets — decide in U4 (core requires 8; chaining deferred).
- **Whether paste-text should let the model lightly edit the passage** (e.g., trim to a clean excerpt) or use it verbatim — default verbatim for Part 5; for open cloze the model returns the gapped version.
- **Input parsing for the word list** (commas vs newlines vs spaces) — implementation detail in U4.
