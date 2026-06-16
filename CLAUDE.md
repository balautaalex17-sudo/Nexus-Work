# Nexus Work

## About

InfoEducație 2026 jury evaluation project. English learning platform with AI-powered exercises (Reading, Writing, Listening, Speaking). Prioritize: clean architecture, explainable code, reliable features, security. When explaining changes, use language reusable in a technical presentation.

## Tech stack

Next.js 15 App Router + React 19 + TypeScript + Tailwind. Supabase for auth and Postgres. Zod everywhere for runtime validation. All AI calls go to **Gemini via OpenRouter** (the `src/lib/gemini/*` namespace is named for the model, not the SDK — see [client.ts](src/lib/gemini/client.ts)).

```bash
npm run dev        # Next.js dev server
npm run build      # Production build (also runs type-check)
npm run lint       # ESLint
npx tsc --noEmit   # Standalone type-check
```

No test runner configured.

## How to work in here

1. Read this CLAUDE.md before touching any file.
2. Inspect relevant files before making changes.
3. Reuse existing components and functions — check before creating.
4. Make the smallest correct change.
5. If a command fails twice, stop and explain why instead of retrying.
6. When editing many parts of one file, prefer one clean rewrite over many small edits.
7. Do not add `"use client"` without a clear reason.

### After every change, respond with

1. What changed
2. Files changed
3. Why
4. Commands run (if any)
5. What to test next

Keep it short and practical.

### After every change, also restart the dev server

1. Kill any running `npm run dev` (or `next dev`) process.
2. Start a fresh `npm run dev` in the background, redirecting output to `./active/dev-server.log` (and stderr to `./active/dev-server.err.log`). Never write log files to the project root.
3. Wait until it logs `Ready` / `compiled successfully`.
4. Open `http://localhost:3000` in Chrome (`start chrome http://localhost:3000` on Windows).

Do this automatically without being asked. HMR is not enough — env vars, server actions, middleware, and config changes all need a full restart. Always confirm in the response which port the dev server bound to (3000 vs 3001 if 3000 was taken).

### Auto-update + self-improvement

After every completed task, automatically: append new findings to `## Lessons learned`, `## Token-saving rules`, or `## Never do` as appropriate. Confirm at the end with `"CLAUDE.md updated — added: [what was added]"` or `"CLAUDE.md — no updates this session."` Don't ask for permission. Ask: "Did I waste steps?" "Could I have done this faster?" "Did I do something I should never repeat?" — capture answers in the right section.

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

**Listening is a special case.** `listening_part1` skips the shared `generateExercise` path entirely; [src/actions/practice.ts](src/actions/practice.ts) branches to [src/lib/listening/generate.ts](src/lib/listening/generate.ts). The model produces transcripts + speaker tags. Audio is synthesized via **ElevenLabs** and cached in a global Supabase Storage bucket (`listening-audio`), keyed by content hash — each line is synthesized once and served from the CDN to all users. The warm call fires from [Listening.tsx](src/components/exercises/Listening.tsx) on mount via `ensureListeningAudioAction` in [src/actions/listening.ts](src/actions/listening.ts). Voices are resolved by `voiceForSpeaker` in [src/lib/listening/voices.ts](src/lib/listening/voices.ts); the cache layer lives in [src/lib/listening/audioCache.ts](src/lib/listening/audioCache.ts). The transcript remains visible alongside the player; if synthesis fails or is over the char cap, the exercise degrades to transcript-only view. The prior OpenAI TTS integration was deleted 2026-06-15; the ElevenLabs approach was added 2026-06-16. If the Chromium `blob:`/`data:` URL safety issue resurfaces, the fix is `AudioContext.decodeAudioData` — but the CDN URL approach in this implementation does not need it.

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

## Conventions

- **Gap placeholders must be square-bracketed `[gap1]` … `[gap8]`**, never parens/braces/underscores. Enforced via prompt copy and `containsGapToken` in [generate.ts](src/lib/exercises/generate.ts); Reading Part 5 and Part 7 must NOT contain gap tokens at all (a `validatePartShape` rule).
- **The same key must round-trip** between `scoreExercise`, `describeExerciseItem`, and the rendering component. Examples: `gap1`–`gap8`, `q1`–`q6`, `item1`–`item6`, `prompt1`–`prompt10`, `extract1`–`extract8`. The mistake log and AI accepted overrides are keyed by these strings.
- **Writing never goes through the generic submit path.** `submitAttemptAction` explicitly rejects writing types; `PracticeSession` and `submitMistakePracticeAction` branch on `isWritingPart` / exercise type and use the writing-specific action and grading.
- **Listening audio uses ElevenLabs + Supabase Storage cache (added 2026-06-16).** Each line is synthesized once via ElevenLabs and stored in the public `listening-audio` Storage bucket, keyed by `sha256(model|voiceId|normalizedText)`. The CDN URL is served to all users — no `blob:` or `data:` URLs needed. Audio degrades gracefully to transcript-only on any failure. No `OPENAI_API_KEY` is used; no audio column is on `history`. Required env vars: `ELEVENLABS_API_KEY`, `ELEVENLABS_MODEL`, `ELEVENLABS_TTS_MAX_CHARS`, `ELEVENLABS_VOICE_MALE`, `ELEVENLABS_VOICE_FEMALE`, `ELEVENLABS_VOICE_NARRATOR`.
- **OpenRouter, not Gemini SDK.** Despite the `gemini` namespace, `chatJson` calls `https://openrouter.ai/api/v1/chat/completions` with `OPENROUTER_API_KEY`. The model id is configurable via `OPENROUTER_MODEL`.

## Lessons learned

- **ElevenLabs audio added for listening (2026-06-16).** Supersedes the 2026-06-15 "audio is TBD" hold. Each line is synthesized once and stored in the `listening-audio` Supabase Storage bucket; CDN URLs are served to all users. Serving from a stable `https://` URL sidesteps the Chromium `blob:`/`data:` media URL safety failure that the removed OpenAI path would have needed.
- **OpenRouter `/audio/speech` endpoint is broken** — doesn't support any model ID (all return 400 "model does not exist"). This is why audio was removed 2026-06-15; ElevenLabs via its own API is the replacement.
- **Server actions can't stream binary.** They are JSON-serializable only, so binary payloads (audio) must be base64-encoded in the response. The ElevenLabs approach avoids this entirely: the action returns small JSON URL maps; bytes flow from the Storage CDN directly to the browser.
- **Chromium rejects BOTH `blob:` and `data:` URLs on detached `<audio>` elements** with `MEDIA_ELEMENT_ERROR: Media load rejected by URL safety check` (`SRC_NOT_SUPPORTED`). Switching `URL.createObjectURL(blob)` → `data:${mime};base64,${b64}` does NOT fix it. The real fix is either `AudioContext.decodeAudioData(arrayBuffer)` (no URL) or serving from a real `https://` CDN URL (which is what the Storage bucket approach does).
- **OpenRouter returns HTTP 200 with JSON on model-not-found** (sometimes). Always check `response.ok` first; for audio paths, also check Content-Type before calling `arrayBuffer()`. The same pattern is used in the ElevenLabs client.

## Token-saving rules

- Read CLAUDE.md first before scanning the whole project.
- Inspect only relevant files before making changes.
- Search before opening many files.
- Prefer one clean file rewrite over many small edits.
- Don't repeatedly retry failing commands without changing strategy. If a command fails twice, stop and explain the likely issue.
- Summarize findings before making big changes.

## Never do

- Invent Supabase columns — check schema and migrations first.
- Add `"use client"` without a reason.
- Put database writes inside client components.
- Skip Zod validation in server actions.
- Rewrite unrelated files.
- Create duplicate components before checking existing ones.
- Expose `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `ELEVENLABS_API_KEY` client-side.
- Add fallbacks for parts that don't have them — only `reading_part5` has a fallback pool.
- Add an audio column to `history` for listening — audio lives in the `listening-audio` Storage bucket, keyed by content hash, not on the history row.
- Fall back to the browser Web Speech API for listening audio — always degrade to the transcript text instead.
- Send writing through `submitAttemptAction` — always use the writing-specific path.
