---
title: "feat: Phase 1 — Smarter feedback (the it-teaches-now layer)"
type: feat
status: completed
date: 2026-06-21
---

# feat: Phase 1 — Smarter feedback (the it-teaches-now layer)

## Summary

Turn scores into lessons. Add AI explanations across all four modalities:
per-question why-right/why-each-distractor-is-a-trap, listening trap
explanations that point into the transcript, richer writing feedback
(sentence-level rewrites + model paragraphs), speaking turn-by-turn annotation,
and explanations rendered in the learner's native language. Every explanation is
generated at grading time, stored once on the attempt (the cache), and
level-gated so a confidently-wrong explanation can't teach a beginner a
misconception.

## Problem Frame

The app grades accurately (exact-match + the `verifyAlternativeAnswers` AI judge
in [aiCheck.ts](src/lib/exercises/aiCheck.ts)) and gives a score, but never
explains *why*. The highest-quality-per-hour lift is a feedback layer: it reuses
the graders, the `history` row, and the review UI, and every current user
benefits immediately. This is the "Feedback & grading quality" track in
[STRATEGY.md](STRATEGY.md) — the product's spine. Phase 0b already shipped the
profile store, so the native-language layer now has a real source
(`profiles.native_language` + the `explanationsInNativeLanguage` preference).

## Assumptions

Scope bets made to proceed; each is safe to revisit.

- A1. Native-language scope = translate the feedback/explanation **text** into the learner's L1. NOT full app UI internationalization (the interface-language selector from Phase 0b stores the choice; translating the whole UI is a separate, large, mechanical effort).
- A2. Native-language source = `profiles.native_language` + `preferences.language.explanationsInNativeLanguage` (both built in Phase 0b). Unset or English → explanations stay English.
- A3. Coverage = all five roadmap sub-features, delivered in three milestones: a shared explanation primitive + answer review first, then per-modality depth (listening/writing/speaking), then the L1 layer over all of them.
- A4 (risk-killer). Explanations are generated at grading time alongside scoring, stored once on the `history` row (the cache — not regenerated per view), and **level-gated**: stricter for A1/A2 (KET) — shorter, constrained vocabulary, an extra verification pass, and degrade to no-explanation rather than risk a misconception.

## Key Technical Decisions

- New `aiExplain.ts` mirrors [aiCheck.ts](src/lib/exercises/aiCheck.ts): a batched `chatJson` call returning `{ explanations: { <key>: text } }`, a short timeout, and a graceful empty-map fallback (degrade to no explanation, never crash a submit). Reuses the Haiku default model; one extra call per submit, gated by `DISABLE_AI_EXPLAIN=1` (default on, same pattern as the key check).
- Explanations are generated at **submit** time (`submitAttemptAction`), not generation time, because the strongest version references the learner's *specific* wrong answer ("you chose X, which is a trap because…"). They're stored in a new `history.explanations` JSONB column keyed by item key — same storage pattern as `per_item` / `writing_feedback`. This *is* the cache: computed once, read on every review render.
- Level gating lives in the prompt builder, keyed by `exercise.exam`: A2/KET gets a length + vocabulary cap and an extra verification pass; B2+ gets richer explanations. A failed verification degrades that item to no-explanation.
- The review contract grows one optional field: `explanations?: Record<string, string>` on `ExerciseProps` ([shared.ts](src/components/exercises/shared.ts)), threaded through `ReviewRenderer` → `ExerciseRenderer` → each component via a shared `<ItemExplanation>` disclosure. Absent explanations render nothing (backward compatible with old attempts).
- Writing and speaking keep their own graders (they don't go through `submitAttemptAction`): the writing rewrites extend `WritingFeedback` ([aiWritingFeedback.ts](src/lib/exercises/aiWritingFeedback.ts)); the speaking annotations extend the speaking grade ([grade.ts](src/lib/speaking/grade.ts)).
- L1 is a translation pass over the already-validated English explanation text, stored alongside as a language-keyed map. English stays canonical; L1 is an added view, so a translation failure degrades to English.

## High-Level Technical Design

```mermaid
flowchart TB
  submit["submitAttemptAction (answers)"] --> score["scoreExercise + verifyAlternativeAnswers"]
  score --> perItem["per_item map"]
  perItem --> gate{"DISABLE_AI_EXPLAIN?\n+ level gate"}
  gate -->|skip| store
  gate -->|run| explain["explainItems() — batched chatJson"]
  explain --> verify["A1/A2: verification pass\n(degrade bad items)"]
  verify --> l1{"native_language set\n+ toggle on?"}
  l1 -->|yes| translate["translate to L1\n(store lang-keyed)"]
  l1 -->|no| store
  translate --> store["history.explanations (JSONB)"]
  store --> review["review render: <ItemExplanation> per item"]
```

## Implementation Units

### U1. Explanation primitive + storage column

- Goal: the AI explanation engine + a place to store results.
- Requirements: foundation for U2-U7.
- Dependencies: none.
- Files:
  - `src/lib/exercises/aiExplain.ts` (new: `ExplainItem`, `collectExplainItems(exercise, userAnswers, perItem)`, `explainItems(items, { exam })`, level-gated prompt + verification, graceful fallback)
  - `supabase/migrations/0018_history_explanations.sql` (add `explanations jsonb` nullable; apply live via Supabase MCP)
- Approach: model `aiExplain.ts` on `aiCheck.ts` — same `chatJson` + timeout + empty-map-on-failure shape. `collectExplainItems` builds one item per *graded* key (focus on wrong ones first, optionally include correct-but-tricky) with context, correct answer, the user's answer, and distractors where applicable. The prompt asks for a short, level-appropriate "why right / why the chosen distractor traps" string per key. A2/KET path caps length + vocabulary and runs a second verification call that drops any item the checker flags.
- Patterns to follow: [aiCheck.ts](src/lib/exercises/aiCheck.ts) (`verifyAlternativeAnswers` / `collectVerifyItems` / `verifyGeneratedKey`); migration style in [supabase/migrations](supabase/migrations).
- Test scenarios (manual; no test runner): explanations come back for wrong items; an A2 exercise yields shorter/simpler text than a C1 one; a forced AI failure returns `{}` and the submit still succeeds.
- Verification: `tsc` green; migration recorded in `list_migrations`; a submit writes a non-null `explanations` map.

### U2. Generate explanations at submit + retry

- Goal: wire the primitive into the grading path.
- Requirements: R-explain.
- Dependencies: U1.
- Files: `src/actions/practice.ts` (`submitAttemptAction`, `retryItemAction`)
- Approach: after `perItem` is computed, call `collectExplainItems` + `explainItems` and persist the result to `history.explanations`. Gate behind `DISABLE_AI_EXPLAIN`. On retry, regenerate only the changed item's explanation and merge. Keep it best-effort: an explanation failure must not fail the attempt insert.
- Patterns to follow: how `submitAttemptAction` already composes `verifyAlternativeAnswers` + `applyAcceptedAnswers` before the `history` insert.
- Test scenarios: submit persists explanations alongside `per_item`; retrying an item refreshes its explanation; with `DISABLE_AI_EXPLAIN=1` nothing is generated and submit still works.
- Verification: build green; explanations present on a fresh attempt row.

### U3. Surface explanations in the answer review UI

- Goal: show the explanations in review mode.
- Requirements: R-explain-ui.
- Dependencies: U2.
- Files:
  - `src/components/exercises/shared.ts` (add `explanations?: Record<string, string>` to `ExerciseProps`)
  - `src/components/ReviewRenderer.tsx`, `src/components/ExerciseRenderer.tsx` (thread the prop)
  - a shared `src/components/exercises/ItemExplanation.tsx` (disclosure)
  - the per-type review components that show graded items; `src/actions/history.ts` (`getAttemptById` returns `explanations`)
- Approach: read `explanations` from the row, pass through the renderers, and render a per-item "Why?" disclosure under each graded item. Backward compatible: no explanations → nothing renders.
- Patterns to follow: how `results` (per-item booleans) already flows through `ReviewRenderer` → `ExerciseRenderer` ([history/[id]/page.tsx](src/app/(app)/dashboard/history/[id]/page.tsx)).
- Test scenarios: a graded reading/use-of-english attempt shows a "Why?" toggle per item with sensible text; an old attempt with no explanations renders unchanged.
- Verification: build green; explanations visible on the preview review page.

### U4. Listening distractor-trap explanations

- Goal: listening-specific "where in the transcript + why the trap" explanations.
- Requirements: R-listening.
- Dependencies: U1-U3.
- Files: `src/lib/exercises/aiExplain.ts` (listening cases in `collectExplainItems`), the listening review components.
- Approach: for listening parts, build explain items that include the transcript so the model can point to where the answer was stated and why the distractor was tempting (echo vs. literal). Renders through the same `<ItemExplanation>`.
- Patterns to follow: the listening cases already in `collectVerifyItems` ([aiCheck.ts](src/lib/exercises/aiCheck.ts)).
- Test scenarios: a listening review explanation references the transcript moment and the trap; degrades cleanly when audio/transcript missing.
- Verification: build green; listening explanations sensible on the preview.

### U5. Writing feedback — sentence rewrites + model paragraphs

- Goal: extend writing feedback with concrete rewrites and a model opening/closing.
- Requirements: R-writing.
- Dependencies: none (independent of U1-U4; separate grader).
- Files: `src/lib/exercises/aiWritingFeedback.ts` (extend `writingFeedbackSchema` + prompt), the writing review page/component under `src/app/(app)/dashboard/writing/[id]`.
- Approach: add `rewrites: [{ original, improved, why }]` (2-3 weak sentences) and `modelParagraphs: { opening, closing }` to `WritingFeedback`; extend the prompt to produce them; render them in the writing review. Schema additions are optional/defaulted so old `writing_feedback` rows still parse.
- Patterns to follow: the existing `notesShape` + prompt in [aiWritingFeedback.ts](src/lib/exercises/aiWritingFeedback.ts).
- Test scenarios: feedback includes 2-3 rewrites with before/after/why and a model opening + closing; an empty essay still returns the placeholder; an old row without the new fields still renders.
- Verification: build green; rewrites + model paragraphs render in the writing review.

### U6. Speaking turn-by-turn annotated feedback

- Goal: per-turn grammar/pronunciation annotations on the speaking transcript.
- Requirements: R-speaking.
- Dependencies: none (independent; separate grader).
- Files: `src/lib/speaking/grade.ts` (extend the grade output with per-turn annotations), the speaking review route under `src/app/(app)/dashboard/speaking/[id]`.
- Approach: segment the candidate transcript by turn and produce a short annotation per turn (grammar slip + pronunciation note), added to the speaking feedback object; render inline against each turn. Best-effort and additive so existing speaking grades still render.
- Patterns to follow: the existing speaking grade composition in [grade.ts](src/lib/speaking/grade.ts) (the parallel transcript + pronunciation passes).
- Test scenarios: a graded speaking attempt shows an annotation per candidate turn; degrades to the existing criteria view when annotation fails.
- Verification: build green; per-turn annotations render in the speaking review.

### U7. Native-language (L1) explanation layer

- Goal: render explanations + writing notes in the learner's native language when chosen.
- Requirements: R-l1.
- Dependencies: U1-U6.
- Files: `src/lib/exercises/aiExplain.ts` (a translation pass), `src/lib/exercises/aiWritingFeedback.ts` (translate notes/overall), the review components (pick the L1 text when present), `src/actions/profile.ts` or a small reader for `native_language` + the toggle.
- Approach: after the validated English explanation/notes exist, translate them into the learner's L1 (from `profiles.native_language`) when `explanationsInNativeLanguage` is on and the language isn't English. Store the L1 text in a language-keyed map alongside the English canonical; the review picks L1 when available, else English. Translation failure degrades to English.
- Patterns to follow: the profile read in [settings/page.tsx](src/app/(app)/settings/page.tsx); the batched `chatJson` shape in `aiExplain.ts`.
- Test scenarios: native = Romanian + toggle on → explanations show in Romanian; toggle off or native = English → English; a translation failure falls back to English without breaking the page.
- Verification: build green; L1 explanations show on the preview for a profile with a non-English native language.

## System-Wide Impact

- Adds one batched AI call per non-writing submit (cost + latency), gated and best-effort; writing/speaking extend their existing single grader calls.
- New nullable `history.explanations` JSONB column; no change to existing columns.
- Grows the shared review contract (`ExerciseProps.explanations`) consumed by every exercise component — additive and optional, so existing renders are unaffected.

## Risks & Dependencies

- A confidently-wrong explanation teaches a misconception (the core risk). Mitigated by level gating, the A1/A2 verification pass, degrade-to-none, and generating against the validated correct answer.
- Added submit latency/cost. Mitigated by batching all items into one call, gating with `DISABLE_AI_EXPLAIN`, and keeping it best-effort (never blocks the attempt insert).
- L1 translation accuracy. Mitigated by translating already-validated text and degrading to English on failure.
- The migration must be applied to the live DB (Supabase MCP) for the feature to work on the preview.

## Scope Boundaries

- In scope: explanations for answers, listening traps, writing rewrites + model paragraphs, speaking turn annotations, and L1 translation of all of it.
- Deferred to follow-up: full app UI internationalization (interface translation); explanations at *generation* time (pre-computed, answer-independent); a content-hash explanation cache shared across users (per-attempt storage is enough for Phase 1).
- Outside scope: the diagnostics and drilling that *consume* this feedback (Phases 2-3).
