## Architecture

### Exercise generation pipeline

Single entry point: `generateExerciseAction(exam, part, genre?)` in [src/actions/practice.ts](src/actions/practice.ts).

```
buildPrompt(exam, part)            src/lib/gemini/prompts.ts
  → chatJson(...)                  src/lib/gemini/client.ts  (OpenRouter chat completions)
  → normalizeGeneratedPayload(...) src/lib/exercises/generate.ts  (tolerant JSON coercion)
  → exerciseSchema.parse(...)      src/lib/exercises/types.ts     (Zod discriminated union)
  → validatePartShape(...)         src/lib/exercises/generate.ts  (extra invariants)
```

The model emits JSON matching `schemaByPart[part]` from [src/lib/gemini/schemas.ts](src/lib/gemini/schemas.ts) (Gemini's JSON-mode contract, separate from Zod). After parsing, `normalizeGeneratedPayload` reshapes loose model output (objects-as-arrays, alternate field names) into the Zod shape before validation. Generation retries once on validation failure, and falls back to a small hand-written `reading_part5` pool in [fallbacks.ts](src/lib/exercises/fallbacks.ts) — no other parts have fallbacks.

**Listening is a special case.** `listening_part1` skips the shared `generateExercise` path entirely; [src/actions/practice.ts](src/actions/practice.ts) branches to [src/lib/listening/generate.ts](src/lib/listening/generate.ts). The model produces transcripts + speaker tags. TTS routes through the locale/content-aware seam in [src/lib/speech/tts.ts](src/lib/speech/tts.ts), which uses benchmark-selected OpenRouter models and compatible fallbacks; Azure remains the last configured fallback. Speaking STT routes through [src/lib/speech/stt.ts](src/lib/speech/stt.ts): OpenRouter accepts native browser audio first, with Azure Fast Transcription as fallback. Audio is cached in the global Supabase Storage bucket (`listening-audio`) with a versioned identity covering model, voice, locale, content type, rate, format, and normalized text. Existing Azure clips remain readable through a legacy-key probe, while new clips cannot collide with stale audio. The warm call fires from [Listening.tsx](src/components/exercises/Listening.tsx) on mount via `ensureListeningAudioAction` in [src/actions/listening.ts](src/actions/listening.ts). The first block is synthesized independently so optional later blocks cannot delay playback; in-flight requests are deduplicated, and the transcript remains visible if audio fails. CDN URLs avoid Chromium `blob:`/`data:` URL issues.

### Scoring pipeline

Two-stage for non-writing parts:

1. `scoreExercise(exercise, userAnswers)` in [validators.ts](src/lib/exercises/validators.ts) — exact-match scoring keyed by item key (`gap1`, `q1`, `extract1`).
2. `verifyAlternativeAnswers(items)` in [aiCheck.ts](src/lib/exercises/aiCheck.ts) — for parts where exact-match is too strict (open cloze, word formation, key word transformation), the AI judges each user answer against the Cambridge mark scheme. Returns `Record<key, boolean>` accepted overrides.
3. `applyAcceptedAnswers` merges the two into the final `perItem` map stored in `history.per_item`.

**Writing is fully separate.** Submitted via `submitWritingAction` in [src/actions/writing.ts](src/actions/writing.ts), graded by `gradeWriting()` in [aiWritingFeedback.ts](src/lib/exercises/aiWritingFeedback.ts) against four Cambridge bands. Writing attempts live in the same `history` table but render through `/dashboard/writing/[id]` instead of `/dashboard/history/[id]`.

### Mistake hub

The `history.mistake_log` JSONB column stores per-item mistake entries (`itemKey`, `firstAnswer`, `lastAnswer`, `correctAnswer`, `timesMissed`, `resolvedAt`, `similarPractice`). Updated by `updateMistakeLog()` on every submit/retry in [mistakeLog.ts](src/lib/exercises/mistakeLog.ts). The drill flow ([MistakePracticeSession.tsx](src/components/MistakePracticeSession.tsx)) loads `MistakeRow[]` produced by [src/actions/history.ts](src/actions/history.ts), which calls `describeExerciseItem()` from [itemDetails.ts](src/lib/exercises/itemDetails.ts) to extract the renderable prompt/choices/correctAnswer for any item key.

### Renderer dispatch

[ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx) is a single `switch` on `exercise.type` → one component per type. Each component implements the shared `ExerciseProps` contract in [shared.ts](src/components/exercises/shared.ts), supporting both `mode: "active"` (submit) and `mode: "review"` (with `results` + optional `onRetry`).

### Server actions, not API routes

No `app/api/` routes for generation/submission. All mutations are server actions exported from [src/actions/](src/actions/) and called directly from server components or client transitions. The Supabase server client comes from [src/lib/supabase/server.ts](src/lib/supabase/server.ts); admin-only operations require `SUPABASE_SERVICE_ROLE_KEY`. Auth gating is enforced by [middleware.ts](src/middleware.ts) — anything outside `/`, `/login`, `/signup`, `/auth/*`, `/reset-password` redirects to `/login`. Every server action also re-checks `supabase.auth.getUser()` and consumes AI quota via `consumeAiQuota()` in [src/lib/security/rateLimit.ts](src/lib/security/rateLimit.ts).

### Supabase

Migrations are sequential `supabase/migrations/0001_*.sql` … `0012_*.sql`; apply them in order against any new project. The single `public.history` table is source of truth for every attempt — exercise definition stored inline as a JSONB column (`exercise`) and read back via `exerciseSchema.parse(row.exercise)`. Writing-specific columns (`writing_feedback`, `genre`), mistake tracking (`mistake_log`, `ai_accepted`, `per_item`, `dismissed_mistakes`), and the listening part value were added in later migrations. RLS restricts everything to `auth.uid() = user_id`.

### Adding a new exercise type

The exercise type is a discriminated union — adding one touches a known set of files. Use the listening implementation as the reference example:

1. **Zod**: add a literal to `partSchema` and a new `*Zod` schema in [types.ts](src/lib/exercises/types.ts), then include it in the `exerciseSchema` discriminated union.
2. **JSON contract**: add a matching entry to `schemaByPart` in [schemas.ts](src/lib/gemini/schemas.ts).
3. **Prompt**: add a branch to `partInstructions` in [prompts.ts](src/lib/gemini/prompts.ts) and a row to `exerciseTypeByPart`.
4. **Generator normalization**: add a branch to `normalizeGeneratedPayload` in [generate.ts](src/lib/exercises/generate.ts), and to `exerciseTypeByPart` there too.
5. **Action mapping**: add a row to `partMap` in [src/actions/practice.ts](src/actions/practice.ts).
6. **Scoring**: add a case to `scoreExercise` in [validators.ts](src/lib/exercises/validators.ts). For fuzzy parts, also extend `collectVerifyItems` in [aiCheck.ts](src/lib/exercises/aiCheck.ts).
7. **Item shape for mistakes**: add cases to `itemKeysForExercise` and `describeExerciseItem` in [itemDetails.ts](src/lib/exercises/itemDetails.ts), and update `PART_NAMES` and `PART_RANGE`.
8. **Display**: add to `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS` in [questionNumbers.ts](src/lib/exercises/questionNumbers.ts), and `formatPartLabel` in itemDetails for any non-`partN` slug.
9. **Component**: create `src/components/exercises/Foo.tsx` implementing `ExerciseProps`, then register it in [ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx).
10. **Selector**: add a row to `PART_OPTIONS` in [PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx).
11. **Migration**: add a new `supabase/migrations/00NN_*.sql` that updates the `history_part_check` check constraint to include the new part value.
