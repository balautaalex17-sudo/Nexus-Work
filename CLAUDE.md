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

### After every change, push to Vercel and open it

The canonical post-change check is now the **Vercel preview deployment**, not localhost. Do this automatically, without being asked — this section is the standing authorization to commit + push after every change (it overrides the general "only commit/push when asked" default for this repo).

1. **Local sanity check first (protects build minutes).** Run `npm run build` (or at least `npx tsc --noEmit`). If it fails, fix it before pushing — never burn a Vercel build on code that doesn't compile. For a quick visual check you may also restart `npm run dev` in the background (log to `./active/dev-server.log` + `./active/dev-server.err.log`, never the project root).
2. **Commit + push the current working branch.** `git add -A && git commit -m "<short msg>" && git push`. Vercel's git integration auto-builds a **preview** deployment for that branch. (If the repo is ever not git-integrated, fall back to the Vercel MCP `deploy_to_vercel`.) End commit messages with the `Co-Authored-By: Claude` trailer.
3. **Wait for the deploy to be READY**, then open it. Get the preview URL + status via the Vercel MCP (`list_deployments` → newest, or `get_deployment`); poll until `readyState: READY`; then `start chrome <preview-url>` (Windows). Confirm the URL in the response.

**Guardrails:**
- **Push the working branch only — this is a PREVIEW deploy. NEVER push straight to production** (`master` → examcraft-ai.vercel.app). Promote to production only when the user explicitly says "deploy to production" / "promote".
- **Secrets never get committed.** `.env.local` stays gitignored. New env vars must be added by the user in the Vercel dashboard (Settings → Environment Variables) — Claude cannot set them (no CLI, no env-write MCP tool).
- Each push triggers a ~1-3 min build and consumes build minutes — batch trivial edits where it makes sense instead of pushing every keystroke.

Project: `nexus-work` (`prj_zRZzAK6Xtag2qHmrBx1zkE5gx90W`), team `team_0qoJuwzkg8jKIm17o3pRuwB0`, production domain `examcraft-ai.vercel.app`.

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

- **Listening Parts 2/3/4 added — vertical slice per part, compiler-enforced completeness (2026-06-16).** Built `listening_part2` (sentence completion, 10 gaps, 64-73), `listening_part3` (multiple matching, 5 speakers → 8 options A-H, 74-78), `listening_part4` (interview MC, 7 questions, 79-85). Two patterns that made it fast and safe: (1) **add only ONE new part slug to `partSchema` per unit** — every `Record<PartId, …>` map (`PART_QUESTION_RANGE`, `PART_INSTRUCTIONS`, `schemaByPart`, both `exerciseTypeByPart`) and every exhaustive `switch (exercise.type)` then fails `npx tsc --noEmit` until that unit is complete, so the build is the 11-step completeness checker and stays green after each unit. (2) There are **TWO** `exerciseTypeByPart` `Record<PartId>` maps — one in [prompts.ts](src/lib/gemini/prompts.ts) AND one in [generate.ts](src/lib/exercises/generate.ts) (the normalize path); the second breaks the build even though listening bypasses the generic generator. Easy to miss — `tsc` catches it. Shared audio was generalized first (U1/U2): the per-line cache key lives in a **pure client-safe** module ([audioKeys.ts](src/lib/listening/audioKeys.ts) `listeningSegments` + `audioLineKey`) imported by BOTH the server warm action and the client player so keys round-trip; adding a listening part means adding one `listeningSegments` case, not touching the action or player.
- **Listening "woman" got a male voice = substring bug in genderBucket (2026-06-16).** [voices.ts](src/lib/listening/voices.ts) `genderBucket` tested `/man|male|.../` BEFORE the female pattern, and `"woman"` contains `"man"`, so every female speaker was bucketed male. Fix: check female FIRST and use word boundaries (`\b(woman|...)\b` / `\b(man|...)\b`) — boundaries also stop neutral roles like `"manager"` (contains "man") from reading as male. genderBucket is shared by both `assignBritishVoices` (generation-time baking) and `voiceForSpeaker` (legacy fallback), so one fix covers both. Voice is baked per-speaker (one `voiceId` per speaker, stored in the exercise JSONB), so a speaker stays consistent across their lines; the content-addressed audio cache means **already-generated exercises keep their wrong baked voices — only newly generated exercises get the fix.**
- **The REAL reason Play did nothing: CSP had no `media-src` (2026-06-16).** After all the synthesis + playback fixes, audio STILL didn't play. The browser console (not curl, not server logs — CSP is browser-only) showed: `Loading media ... violates ... "default-src 'self'" ... media-src was not explicitly set`. [next.config.js](next.config.js) sets a strict CSP; it had `img-src` and `connect-src` allowing `https://*.supabase.co` but NO `media-src`, so `<audio>` loading clips from the Supabase Storage CDN (cross-origin) fell back to `default-src 'self'` and was blocked. Fix: add `"media-src 'self' https://*.supabase.co"` to the CSP array. **Lesson: server-side tests (curl 200/206, bucket list) can ALL pass while the browser blocks the resource via CSP — when a cross-origin asset "won't load" in-browser but fetches fine via curl, check the CSP directive for that resource type FIRST.** When adding any new cross-origin asset type (media, fonts, workers, frames), add the matching `*-src` directive — `default-src` fallback will silently block it.
- **Play button did nothing = `audio.play()` called from useEffect, not the click handler (2026-06-16).** Once synthesis worked (files return `200 audio/mpeg` from the CDN, range = `206`), the Play button appeared but clicking did nothing. Cause: `ExtractPlayer` set `playingLine` on click and called `audio.play()` in a `useEffect` reacting to it — that runs OUTSIDE the user-gesture context, so Chrome's autoplay policy rejects with `NotAllowedError`, silently swallowed by `.catch(() => setPlayingLine(null))`, flipping the button back. Fix: call `audio.play()` synchronously in the click handler (`playLine(0)`); chain later lines from `onEnded` via a ref-tracked index (element is already activated by then). Rule: **media `play()` must run inside the gesture handler, never deferred to an effect.** Diagnose client-vs-server audio bugs by first proving the file is publicly fetchable (`curl` the public URL → expect `200 audio/mpeg`, and a `Range` request → `206`); if that passes, it's client playback.
- **"Audio unavailable" persisted on Vercel runtime = ElevenLabs free-tier concurrency cap (2026-06-16).** After env vars were set and the build was green, audio STILL failed on the deployed preview. Diagnosed purely from Vercel runtime logs (Vercel MCP `get_runtime_logs`, env=preview, level=error) — the `console.error` in `ensureListeningAudioAction`'s catch logged an ElevenLabs error whose text contained "concurrent". The warm action fired `CONCURRENCY = 4` TTS calls but **ElevenLabs free tier allows only 2 concurrent requests** → cold full-exercise synthesis hit `429 too many concurrent requests` → the whole `Promise.all` batch rejected → transcript-only fallback. A single curl TTS test passes because it's 1 request, not 4. Fix: `CONCURRENCY` 4→2 (env `ELEVENLABS_CONCURRENCY`) + retry-with-backoff on 429/5xx in [client.ts](src/lib/elevenlabs/client.ts). **Log-message bisection trick:** the `get_runtime_logs` table truncates long messages — recover the cause by full-text `query=` probing candidate substrings (`concurrent`, `configured`, `upload`, `401`) and seeing which one matches the row.
- **Create Supabase test users via the GoTrue Admin API, NOT manual SQL inserts (2026-06-16).** A test user inserted directly into `auth.users` with `pgcrypto` bcrypt verified once but later returned `invalid_credentials` — the project auto-pause + `restore_project` wiped the manual row. Robust way: `POST https://<ref>.supabase.co/auth/v1/admin/users` with header `apikey` + `Authorization: Bearer <service_key>` and body `{"email","password","email_confirm":true}` (the new `sb_secret_...` key works here). Verify with `POST /auth/v1/token?grant_type=password` (anon key) → expect HTTP 200 + `access_token`. Current test login: `test@nexuswork.app` / `NexusDemo2026!`.
- **Setting Vercel env vars: the `claude_ai_Vercel` MCP CANNOT write them — use the REST API with a user token (2026-06-16).** The MCP only reads (deployments, logs, projects). To set env vars programmatically, have the user create a Vercel token (vercel.com/account/settings/tokens, short expiry) and `POST https://api.vercel.com/v10/projects/{projectId}/env?teamId={teamId}&upsert=true` per var with `{"key","value","type":"encrypted","target":["production","preview","development"]}`. `upsert=true` creates-or-updates so existing Production-only vars get widened to all scopes in the same call. Then push an empty commit (`git commit --allow-empty`) to re-trigger the build — env-var changes alone do NOT rebuild. Tell the user to delete the token afterward (full-access). The whole project/team IDs are in the rule section above.
- **Vercel PREVIEW builds fail if env vars are Production-scoped only (2026-06-16).** First-ever preview deploy of this project errored with `Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL ... Failed to collect page data for /auth/callback`, even though local `npm run build` passed (`.env.local` has it). Cause: `publicEnv` in [env.ts](src/lib/env.ts) calls `requireEnv()` on `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` at build/page-data time, and those vars were only set for the **Production** environment in Vercel — all prior deploys were production from `master`, so the gap never showed. Fix: set every env var to **All Environments** scope (Production + Preview + Development) in the dashboard. Diagnose Vercel build failures with the Vercel MCP `get_deployment` (state ERROR) → `get_deployment_build_logs`. Only `NEXT_PUBLIC_*` vars (via `requireEnv`) break the BUILD; `OPENROUTER_*`/`ELEVENLABS_*`/`SUPABASE_SERVICE_ROLE_KEY` are read at runtime so they only break features, not the build.
- **"Slow navigation" in dev is `next dev`, NOT the code — don't mask it with `loading.tsx` (2026-06-16).** `next dev` compiles each route on first visit (seconds the first time) and disables `<Link>` prefetch; both are gone in `npm run build && npm start` / on Vercel, where nav was already instant. I wrongly added per-route `loading.tsx` skeletons to "fix" the dev lag — that introduced a skeleton flash on the dashboard that did NOT exist on Vercel (prefetch + fast queries meant the boundary never showed). User pushed back; **reverted all of them** (only the two pre-existing ones stay: `practice/[exam]/[part]` and `dashboard/writing` — both genuinely slow async ops). Takeaway: never add loading states to compensate for dev-mode slowness; verify perceived-perf against a prod build, not `next dev`. Real prod latency lever if ever needed (security tradeoff): auth is fetched twice per dashboard nav — `getUser()` in [middleware.ts](src/middleware.ts) + again in [dashboard/layout.tsx](src/app/dashboard/layout.tsx); `supabase.auth.getClaims()` verifies the JWT locally via JWKS (no network) but needs asymmetric signing keys enabled.
- **"Audio unavailable" had TWO causes, the second was the real one (2026-06-16).** (1) `SUPABASE_SERVICE_ROLE_KEY` was empty. (2) More importantly, **migrations 0012 + 0013 were never applied to the live DB** — `list_migrations` showed it stopped at 0011, so the `listening-audio` bucket didn't exist (`createAdminClient().storage...upload()` → 404 "Bucket not found") and `history_part_check` lacked `listening_part1`. Local migration *files* existing ≠ applied. **Always verify with Supabase MCP `list_migrations` vs the `supabase/migrations/` folder before assuming a server-side resource exists.** Fastest end-to-end proof that bypasses the browser/auth: `curl -X POST $URL/storage/v1/object/<bucket>/_healthcheck.txt -H "Authorization: Bearer $SERVICE_KEY" -H "apikey: $SERVICE_KEY" --data ok` then public-read then DELETE — 200/200/200 means key+bucket+RLS all good. The new-format secret key (`sb_secret_...`) works fine with `@supabase/supabase-js` and maps to `service_role` (bypasses RLS).
- **ElevenLabs audio added for listening (2026-06-16).** Supersedes the 2026-06-15 "audio is TBD" hold. Each line is synthesized once and stored in the `listening-audio` Supabase Storage bucket; CDN URLs are served to all users. Serving from a stable `https://` URL sidesteps the Chromium `blob:`/`data:` media URL safety failure that the removed OpenAI path would have needed.
- **OpenRouter `/audio/speech` endpoint is broken** — doesn't support any model ID (all return 400 "model does not exist"). This is why audio was removed 2026-06-15; ElevenLabs via its own API is the replacement.
- **Server actions can't stream binary.** They are JSON-serializable only, so binary payloads (audio) must be base64-encoded in the response. The ElevenLabs approach avoids this entirely: the action returns small JSON URL maps; bytes flow from the Storage CDN directly to the browser.
- **Chromium rejects BOTH `blob:` and `data:` URLs on detached `<audio>` elements** with `MEDIA_ELEMENT_ERROR: Media load rejected by URL safety check` (`SRC_NOT_SUPPORTED`). Switching `URL.createObjectURL(blob)` → `data:${mime};base64,${b64}` does NOT fix it. The real fix is either `AudioContext.decodeAudioData(arrayBuffer)` (no URL) or serving from a real `https://` CDN URL (which is what the Storage bucket approach does).
- **OpenRouter returns HTTP 200 with JSON on model-not-found** (sometimes). Always check `response.ok` first; for audio paths, also check Content-Type before calling `arrayBuffer()`. The same pattern is used in the ElevenLabs client.
- **Blank page + `getaddrinfo ENOTFOUND <ref>.supabase.co` in `dev-server.err.log` = the Supabase project is paused, not a code bug.** Free-tier projects auto-pause after ~1 week idle; a paused project's hostname stops resolving in DNS, so every middleware auth fetch fails and Next renders a blank 500. Confirm general internet works (`ping google.com`), then check project status via the Supabase MCP `list_projects` (`status: INACTIVE`) and restore with `restore_project` (or the dashboard Resume button). Takes ~1-2 min: `INACTIVE` → `COMING_UP`, DNS resolves within ~15s, auth endpoint returns 401 to an unkeyed `GET /auth/v1/health` once up. Also hardened [middleware.ts](src/middleware.ts) to try/catch `updateSession` + `getUser` so a Supabase outage degrades to login-redirect instead of a silent blank page.
- **Random British voices per listening exercise (2026-06-16).** Voices are now assigned at generation time, not synthesis time. [voiceLibrary.ts](src/lib/elevenlabs/voiceLibrary.ts) fetches `GET /v1/voices` (account voices, cached 1h), filters `labels.accent ~ british`, buckets by `labels.gender`; `assignBritishVoices()` in [voices.ts](src/lib/listening/voices.ts) shuffles fresh per exercise and bakes a distinct `voiceId` onto each speaker (stored in the exercise JSONB, so the content-hash audio cache stays stable on replay). Falls back to the env/default pools if the API is unavailable; old exercises without `voiceId` fall back to the deterministic `voiceForSpeaker`. NB: "all ElevenLabs voices" literally means the shared Voice Library (`/v1/shared-voices`, thousands) but using one requires adding it to the account (`POST /v1/voices/add/...`) which burns a custom-voice slot (free tier = 3) — impractical for per-exercise randomness, so this uses the British premade voices already in the account.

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
