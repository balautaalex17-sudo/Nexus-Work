---
title: "feat: ElevenLabs audio for Listening Part 1 with global content-addressed cache"
type: feat
status: completed
date: 2026-06-16
---

# feat: ElevenLabs audio for Listening Part 1 with global content-addressed cache

## Summary

Re-introduce audio for Listening Part 1 by synthesizing the AI-generated transcripts through the ElevenLabs API, fronted by a global content-addressed cache in Supabase Storage so any given line is paid for once and replayed for free across reviews, retries, and every user. Each speaker is voiced with a distinct en-GB voice; audio is synthesized eagerly when an exercise opens and served from a stable CDN URL.

## Problem Frame

Listening Part 1 currently renders the transcript as plain text. Audio was deliberately put on hold on 2026-06-15 ("audio approach is TBD") after the OpenAI `/audio/speech` integration was removed, and the project's `CLAUDE.md` carries two hard rules from that hold: do **not** store audio (no bucket, no DB column) and do **not** fall back to the browser Web Speech API.

A listening exercise without sound is not a real listening exercise — it tests reading. Prior provider research (the 2026-06-15 multi-agent TTS study) concluded that ElevenLabs is the quality and accent leader for British English, and that its one weakness (cost) is neutralized by caching: synthesize each line once, serve the stored clip forever. This plan acts on that conclusion. It deliberately supersedes the "TBD" hold and overrides the "no storage" rule, because a cache requires persistence by definition. The "no Web Speech fallback" and "no audio column on `history`" rules are preserved.

---

## Requirements

### Synthesis and voices

- R1. Listening Part 1 extracts are voiced as audio synthesized from the generated transcript via the ElevenLabs text-to-speech API.
- R2. Each speaker in an extract is rendered with a distinct en-GB voice, assigned deterministically from the speaker's role/id and consistent across all of that extract's lines.
- R3. The quality model defaults to `eleven_multilingual_v2` and is configurable via environment variable, so a cheaper model (`eleven_flash_v2_5`) can be selected with no code change.

### Caching and storage

- R4. Synthesized audio is cached in a single global Supabase Storage bucket, keyed by a content hash of `model + voiceId + normalized text`, shared across all users.
- R5. A cache hit serves audio with no ElevenLabs API call; identical content is synthesized at most once across the entire user base and on every replay.
- R6. Playback audio is served from a stable public Storage URL (Supabase CDN), avoiding the Chromium `blob:`/`data:` URL playback failure documented in `CLAUDE.md`.
- R7. No audio bytes and no audio columns are added to the `history` table; the cache lives entirely in Storage plus an optional thin metadata table.

### Playback experience

- R8. Audio is synthesized eagerly when a listening exercise opens (before the learner presses play), so playback starts immediately in the common case.
- R9. Each extract exposes a play control that plays its lines in speaker order; the transcript text remains available alongside the audio.
- R10. Review and retry flows replay cached audio without re-synthesizing.

### Cost, security, operations

- R11. Synthesis is gated by the existing `supabase.auth.getUser()` check and `consumeAiQuota()`, and bounded by a per-exercise character cap.
- R12. `ELEVENLABS_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are server-only and never reach the client bundle.
- R13. When synthesis fails, is over quota, or exceeds the character cap, the exercise degrades gracefully to transcript text — never to the browser Web Speech API.

---

## Key Technical Decisions

- KTD1. Global content-addressed cache in a public Supabase Storage bucket. Chosen for scale ("best for a lot of users"): CDN delivery, cross-user and replay dedupe, and stable Chromium-safe URLs. This is the decision that overrides the documented "no storage bucket" rule. Cache is keyed only by content hash (not by user), so a line synthesized for anyone serves everyone.
- KTD2. Per-line, per-speaker synthesis with `eleven_multilingual_v2`. Each line is a separate cache entry, maximizing reuse; each speaker gets a distinct en-GB voice for multi-voice realism. (Your selected approach.)
- KTD3. Eager synthesis at exercise-open, not inside the LLM generation call. The warm is triggered when `Listening.tsx` mounts, which is effectively "at generation time" from the learner's point of view, but keeps synthesis off the critical `generateExerciseAction` path so it cannot blow the 35s generation timeout. A server-side `after()` warm inside generation is documented as an optional enhancement, not the default. (Reconciles your "eager" choice with generation robustness — redirect here if you want true in-generation synthesis.)
- KTD4. Delivery via public Storage URL, not audio bytes returned through a server action. `CLAUDE.md` records that server actions cannot stream binary (must base64-encode, only acceptable for tiny payloads). Serving from the Storage CDN scales and sidesteps the binary-through-action problem entirely; the action returns only small JSON URL maps.
- KTD5. No `history` schema change. The cache is the Storage bucket (object existence = cache hit) plus an optional thin `listening_audio` metadata table for cost/observability. Honors the "no audio column on history" rule.
- KTD6. Cost controls are first-class: cache-first (no API call on hit), a per-exercise character cap, the existing quota gate, and an env-swappable cheaper model. ElevenLabs is the priciest provider and the eager + many-users combination makes uncontrolled spend the top risk.
- KTD7. Graceful degradation to the existing transcript view on any failure or skip; the browser Web Speech API is never used (preserves the documented rule).

---

## High-Level Technical Design

Data flow from exercise open to playback:

```mermaid
flowchart TB
  Render[Listening.tsx mounts with generated exercise] -->|eager warm| Ensure[ensureListeningAudioAction with exercise payload]
  Ensure --> Gate{auth and quota and char cap}
  Gate -->|denied or over cap| Text[Render transcript text only]
  Gate -->|ok| Loop[For each line: speaker, text]
  Loop --> Voice[Resolve en-GB voice for speaker]
  Voice --> Hash[hash = sha256 of model + voiceId + normalized text]
  Hash --> Check{Clip exists in bucket?}
  Check -->|hit| URL[Build public CDN URL]
  Check -->|miss| Synth[ElevenLabs text-to-speech] --> Store[Upload mp3 to bucket with service role] --> URL
  URL --> Map[Return lineKey to URL map]
  Map --> Player[Per-extract sequential audio player]
```

Eager-warm timing relative to the learner:

```mermaid
sequenceDiagram
  participant U as Learner
  participant C as Listening.tsx
  participant A as ensureListeningAudioAction
  participant EL as ElevenLabs
  participant B as Supabase Storage
  U->>C: Opens generated listening exercise
  C->>A: Warm all 8 extracts (on mount)
  A->>B: Check cache for each line hash
  B-->>A: Hits return URLs immediately
  A->>EL: Synthesize misses (parallel, capped)
  EL-->>A: mp3 bytes
  A->>B: Upload misses
  A-->>C: lineKey to URL map
  U->>C: Presses play on an extract
  C->>U: Plays lines in order from CDN URLs
```

---

## Output Structure

```
src/
  lib/
    elevenlabs/
      client.ts          (new)  ElevenLabs TTS API client, server-only
    listening/
      voices.ts          (new)  en-GB voice pool + speaker->voice mapping
      audioCache.ts      (new)  content-hash cache over Supabase Storage
  actions/
    listening.ts         (new)  ensureListeningAudioAction
  components/exercises/
    Listening.tsx        (modified)  eager warm on mount + audio player
supabase/migrations/
  0013_listening_audio_cache.sql   (new)  bucket, policies, optional metadata table
.env.local.example       (modified)  ELEVENLABS_* variables
CLAUDE.md                (modified)  reconcile superseded rules
```

The per-unit `Files` lists below are authoritative; this tree is the orienting shape.

---

## Implementation Units

### U1. ElevenLabs TTS client and environment config

- Goal: A server-only function that turns text plus a voice into mp3 bytes via ElevenLabs, with robust error handling.
- Requirements: R1, R3, R12.
- Dependencies: none.
- Files:
  - `src/lib/elevenlabs/client.ts` (new)
  - `.env.local.example` (modified — add `ELEVENLABS_API_KEY`, `ELEVENLABS_MODEL`)
- Approach: Export `synthesizeSpeech({ text, voiceId, modelId, signal }): Promise<ArrayBuffer>`. POST to `https://api.elevenlabs.io/v1/text-to-speech/{voiceId}?output_format=mp3_44100_128` with header `xi-api-key` and JSON body `{ text, model_id }`. Default `modelId` from `process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2"`. Start the file with `import "server-only"`. Mirror the defensive pattern in `src/lib/gemini/client.ts`: check `response.ok` first, verify `Content-Type` is audio before reading the body, and throw a typed `ElevenLabsError` carrying status. Use an `AbortSignal.timeout` consistent with `generationSignal()` in `src/lib/listening/generate.ts`.
- Patterns to follow: `src/lib/gemini/client.ts` (fetch + `response.ok` + content-type guard + typed error), `src/lib/listening/generate.ts` (timeout signal via env).
- Technical design (directional): the error guard exists because OpenRouter returned HTTP 200 with JSON on model-not-found; ElevenLabs likewise returns JSON errors with audio content-type absent, so content-type must be checked before `arrayBuffer()`.
- Verification (manual — no test runner configured): with a valid key, calling `synthesizeSpeech` for a short line returns a non-empty ArrayBuffer that saves as a playable mp3; with an invalid key it throws `ElevenLabsError` with status 401 and does not return a partial buffer.
- Test scenarios:
  - Happy path: valid key + short en-GB line → ArrayBuffer length > 0, content-type `audio/mpeg`.
  - Error path: 401/403 (bad key) → throws `ElevenLabsError` with the status, never returns bytes.
  - Error path: response is JSON (not audio) → throws before `arrayBuffer()`, no silent empty clip.
  - Edge: request exceeds timeout → aborts with a clear error, not a hang.

### U2. en-GB voice pool and speaker-to-voice mapping

- Goal: Deterministically assign a distinct en-GB ElevenLabs voice to each speaker in an extract.
- Requirements: R2.
- Dependencies: none.
- Files:
  - `src/lib/listening/voices.ts` (new)
  - `.env.local.example` (modified — add `ELEVENLABS_VOICE_MALE`, `ELEVENLABS_VOICE_FEMALE`, `ELEVENLABS_VOICE_NARRATOR`)
- Approach: Export a voice pool of en-GB voice IDs (env-overridable, with documented defaults) and `voiceForSpeaker(speaker, extractSpeakers): string`. Infer a gender/role bucket from `speaker.role` (keywords: man/male/boy/father/Mr → male; woman/female/girl/mother/Ms/Mrs → female; otherwise narrator), then assign a stable voice so two speakers in the same extract never collide (round-robin within bucket, deterministic by speaker index). This replaces the deleted `src/lib/listening/voices.ts` (which mapped to OpenAI `fable`/`shimmer`).
- Patterns to follow: the prior voices module described in `CLAUDE.md` ("voices `fable` (male) and `shimmer` (female)").
- Verification (manual): the ElevenLabs `GET /v1/voices` list confirms the chosen default voice IDs exist and are British; an extract with a male and a female speaker resolves to two different voice IDs; the same speaker resolves to the same voice on repeated calls.
- Test scenarios:
  - Happy path: extract with roles "Man"/"Woman" → distinct male/female voice IDs.
  - Edge: two speakers map to the same gender bucket → still distinct voices (round-robin), no collision within an extract.
  - Edge: unknown/ambiguous role (e.g., "narrator", "announcer") → narrator voice.
  - Determinism: same `(speaker, extractSpeakers)` input → identical voice ID across calls (so cache keys stay stable).

### U3. Storage bucket and cache-bookkeeping migration

- Goal: Provision the global audio cache storage and (optionally) a metadata table, without touching `history`.
- Requirements: R4, R6, R7.
- Dependencies: none (the cache module in U4 writes to what this creates).
- Files:
  - `supabase/migrations/0013_listening_audio_cache.sql` (new)
- Approach: Insert a public bucket `listening-audio` into `storage.buckets`. Add `storage.objects` policies: public `SELECT` on this bucket (read), and `INSERT`/`UPDATE` restricted to the service role (writes happen server-side only). Optionally create `public.listening_audio` (`hash text primary key`, `voice_id text`, `model text`, `char_count int`, `created_at timestamptz default now()`, `last_used_at timestamptz`) for cost/observability — explicitly separate from `history`. End with `notify pgrst, 'reload schema';` to match the existing migration style. Update the misleading comment carried by `0012` (which claims audio is browser-side, no bucket) is out of scope for this file; the new file documents the new approach.
- Patterns to follow: `supabase/migrations/0012_listening_part1.sql` (header comment + `notify pgrst` footer + idempotent `drop ... if exists` style).
- Execution note: bucket creation via SQL must be idempotent (`on conflict do nothing` for the bucket insert) so re-applying migrations in order against a fresh project does not fail.
- Verification (manual): applying migrations `0001`..`0013` in order against a fresh Supabase project succeeds; the `listening-audio` bucket exists and is public; an anonymous client can read an object but cannot upload; `history` is unchanged.
- Test scenarios:
  - Happy path: fresh project migration run → bucket present, public read works.
  - Security: anonymous/`anon` role upload attempt → denied by policy.
  - Idempotency: re-running the migration → no error (bucket insert conflict ignored).
  - Constraint: `history` table and its `history_part_check` constraint are untouched after this migration.

### U4. Content-addressed audio cache over Supabase Storage

- Goal: A get-or-create cache: given text + voice + model, return a stable public URL, synthesizing and uploading only on a miss.
- Requirements: R4, R5, R6.
- Dependencies: U1 (synthesis), U3 (bucket).
- Files:
  - `src/lib/listening/audioCache.ts` (new)
- Approach: Start with `import "server-only"`. Export `getOrCreateAudioUrl({ text, voiceId, modelId }): Promise<string>`. Compute `hash = sha256(modelId + "|" + voiceId + "|" + normalize(text))` (lowercase, trim, collapse whitespace) using Node `crypto`; object key `${hash}.mp3`. Read path: build the public URL `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listening-audio/${hash}.mp3` and probe existence via a `HEAD`, or attempt the Storage `list`/`download` head; on hit, return the URL. Miss path: call `synthesizeSpeech` (U1), upload via a service-role Supabase client (`SUPABASE_SERVICE_ROLE_KEY`) with `contentType: "audio/mpeg"` and `upsert: true`, optionally upsert the `listening_audio` metadata row, then return the URL. Treat concurrent writes of the same hash as safe (upsert; last write wins, identical bytes).
- Patterns to follow: `src/lib/supabase/server.ts` for client construction; service-role usage as described in `CLAUDE.md` ("admin-only operations require `SUPABASE_SERVICE_ROLE_KEY`").
- Technical design (directional): existence check should avoid downloading bytes — prefer a metadata-table lookup or a Storage `list` by prefix over fetching the object, so a hit costs no egress.
- Verification (manual): first call for a new line uploads one object and returns a URL that plays in the browser; second call with identical text returns the same URL and makes no ElevenLabs call (observe no new request / unchanged ElevenLabs usage); a different voice for the same text produces a different hash and object.
- Test scenarios:
  - Cache miss: new content → exactly one ElevenLabs call, one uploaded object, valid URL.
  - Cache hit: identical `(model, voice, text)` → zero ElevenLabs calls, same URL.
  - Key sensitivity: same text, different voice or model → different hash, separate object.
  - Normalization: text differing only by trailing whitespace/case → same hash (one object).
  - Concurrency: two simultaneous misses of the same hash → both succeed, one logical object, no thrown error.

### U5. ensureListeningAudio server action

- Goal: The single server entry point that warms/serves audio for a whole listening exercise, with auth, quota, and cost guards.
- Requirements: R5, R8, R10, R11, R12, R13.
- Dependencies: U1, U2, U4.
- Files:
  - `src/actions/listening.ts` (new)
- Approach: Start with `"use server"`. Export `ensureListeningAudioAction(input)` where `input` is the listening exercise payload validated with `listeningPart1Zod` from `src/lib/exercises/types.ts` (do not trust the client shape). Re-check `supabase.auth.getUser()` and call `consumeAiQuota()`; on failure return `{ ok: false, reason }` so the client degrades to text (R13). Compute total character count across all lines; if it exceeds `ELEVENLABS_TTS_MAX_CHARS` (default 6000), return `{ ok: false, reason: "char_cap" }` without synthesizing. Otherwise, for each `(extractId, lineIndex)` resolve the voice (U2) and call `getOrCreateAudioUrl` (U4) with bounded parallelism (e.g., cap concurrency at 4 to avoid rate spikes). Return `{ ok: true, urls: Record<lineKey, string> }` where `lineKey = "${extractId}:${lineIndex}"`. This rebuilds the deleted `src/actions/listening.ts`, swapping OpenAI + base64 for ElevenLabs + cached-URL return.
- Patterns to follow: `src/actions/practice.ts` (auth re-check + `consumeAiQuota()` + Zod validation in a server action), `src/lib/security/rateLimit.ts` (`QuotaResult` shape).
- Execution note: validate the payload with the existing Zod schema before any synthesis — the text is attacker-controlled and the char cap + quota are the only guards against cost-abuse via this action.
- Verification (manual): calling the action with a generated exercise while signed in returns a URL map covering every line; calling while signed out returns `{ ok: false }`; an oversized payload returns `{ ok: false, reason: "char_cap" }` and makes no ElevenLabs calls.
- Test scenarios:
  - Happy path: signed-in, in-cap exercise → `ok: true`, `urls` has one entry per line, all playable.
  - Auth: signed-out / no user → `ok: false`, no synthesis.
  - Quota: `consumeAiQuota()` denies → `ok: false`, no synthesis.
  - Cost cap: total chars > cap → `ok: false, reason: "char_cap"`, zero ElevenLabs calls.
  - Replay: second call for the same exercise → all cache hits, zero ElevenLabs calls, same URLs.
  - Validation: malformed payload (fails `listeningPart1Zod`) → rejected before synthesis.

### U6. Listening playback UI with eager warm

- Goal: Replace "audio coming soon" with a real per-extract player that warms eagerly on mount and degrades to text on failure.
- Requirements: R8, R9, R10, R13.
- Dependencies: U5.
- Files:
  - `src/components/exercises/Listening.tsx` (modified)
- Approach: On mount (eager — KTD3), call `ensureListeningAudioAction` with the exercise once and store the returned `urls` map (and an `audioReady`/`audioFailed` state). Render a play control per extract that plays its lines sequentially: play `urls["${extractId}:0"]`, then advance on the `<audio>` `ended` event to the next line, giving multi-voice turn-taking. Keep the existing transcript visible (R9); when `ok: false` or any URL is missing, show transcript only and a small muted note (R13) — never invoke Web Speech. Show a lightweight "preparing audio" state while warming. Audio plays from real `https://` CDN URLs, so the Chromium `blob:`/`data:` decode workaround is not needed; a standard `<audio>` element is sufficient.
- Patterns to follow: existing `Transcript` sub-component and `mode === "review"` handling already in `src/components/exercises/Listening.tsx`; `ExerciseProps` contract in `src/components/exercises/shared.ts`.
- Execution note: the warm call is an effect that runs once per exercise; guard against duplicate calls on re-render (the action is idempotent and cache-backed, but avoid redundant network churn).
- Verification (manual): open a freshly generated listening exercise → audio becomes ready without pressing play; press play on an extract → lines play in order with different voices per speaker; disconnect the network or force an action failure → transcript renders with the note, no console crash, no robotic Web Speech voice; in review mode, replay works with no new synthesis.
- Test scenarios:
  - Happy path: exercise opens → warm fires once; play plays all lines of an extract in speaker order.
  - Multi-voice: an extract with two speakers → audibly different voices per speaker.
  - Degradation: action returns `ok: false` → transcript-only view + note, no Web Speech, no crash.
  - Partial miss: a single line URL missing → that extract degrades to text without breaking the others.
  - Review/retry: re-opening a completed attempt replays cached audio without re-synthesis.

### U7. Documentation and rule reconciliation

- Goal: Update project docs so the new approach is the recorded truth, including the rules this plan intentionally overrides.
- Requirements: R7, R12, R13 (documentation of guarantees).
- Dependencies: U1–U6 (document the shipped shape).
- Files:
  - `CLAUDE.md` (modified)
  - `.env.local.example` (modified — confirm all `ELEVENLABS_*` vars present, add `ELEVENLABS_TTS_MAX_CHARS`)
- Approach: In `CLAUDE.md`: update the "Listening has no audio" Convention and the Architecture note to describe ElevenLabs + Supabase Storage cache; revise the "Never do" entries so "no storage bucket" becomes "audio is cached in the `listening-audio` Storage bucket, keyed by content hash" while keeping "no audio column on `history`" and "no Web Speech fallback" intact; add a "Lessons learned" note that public CDN URLs sidestep the Chromium `blob:`/`data:` decode workaround that the removed OpenAI path needed. Record the new env vars.
- Verification (manual): `CLAUDE.md` no longer states listening is audioless; the "Never do" list no longer forbids the storage bucket but still forbids Web Speech and the `history` audio column; `.env.local.example` lists every `ELEVENLABS_*` variable the code reads.
- Test expectation: none — documentation unit, no behavioral change.

---

## Scope Boundaries

### In scope

- Audio synthesis, caching, and playback for `listening_part1` only.
- Reuse of existing auth and `consumeAiQuota()` plumbing.

### Deferred to follow-up work

- A test runner. The repo has none configured; all unit verification here is manual + `npx tsc --noEmit` + `npm run build`. Adding Vitest/Jest is a separate decision, not part of this feature.
- Cache eviction / TTL and orphan cleanup for the `listening-audio` bucket (the optional `listening_audio` metadata table is the hook for this later).
- A server-side `after()` warm inside `generateExerciseAction` (documented in KTD3 as an enhancement).
- Per-user TTS rate limiting beyond the existing `consumeAiQuota()` stub and the character cap.

### Outside this feature's identity

- Audio for any other exercise type (reading, writing, speaking).
- Storing audio bytes on the `history` row or any `history` column (explicitly excluded — KTD5).
- Browser Web Speech / on-device synthesis as a fallback (explicitly excluded — R13).

---

## Risks and Dependencies

- Cost at scale (highest risk). Eager synthesis + many users + the priciest provider can run up spend. Mitigations: global cache (synthesize-once across all users), per-exercise char cap, quota gate, and an env-swappable cheaper model (`eleven_flash_v2_5`). Cache hit rate across *different* users is modest because transcripts are AI-generated fresh each attempt; the dependable savings are replay (review/retry) and the once-per-content guarantee. The free ElevenLabs tier (~10k chars/month) covers only a few exercises — this is effectively a paid-plan feature; confirm billing before enabling for all users.
- Generation timeout. Mitigated by KTD3 (warm at mount, not inside generation). If a future change moves synthesis into generation, the 35s `AI_GENERATION_TIMEOUT_MS` budget is at risk.
- Public bucket exposure. Audio URLs are publicly reachable. Acceptable because the content is non-sensitive generated practice material; noted so it is a conscious choice, not an oversight. If access control is later required, switch to short-lived signed URLs (at the cost of CDN cacheability).
- Cost-abuse via the action. `ensureListeningAudioAction` synthesizes client-supplied text; auth + char cap + quota are the guardrails. A stricter per-user/day character budget can replace the current no-op quota stub later.
- Voice ID drift. Default en-GB voice IDs must be verified against the live ElevenLabs voice library (`GET /v1/voices`); they are env-overridable so a changed library does not require a code change.
- External dependency: ElevenLabs API availability and pricing tiers. Version/endpoint behavior should be confirmed against current docs at implementation time.

---

## System-Wide Impact

- Introduces the first `app`-external paid API beyond OpenRouter, and the first Supabase Storage usage in the project. Adds a new server-only secret (`ELEVENLABS_API_KEY`) and first real use of `SUPABASE_SERVICE_ROLE_KEY` for writes.
- Adds the first content delivered from the Supabase Storage CDN; no change to the server-actions-not-API-routes architecture (no `app/api/` route is added — synthesis is a server action, bytes come from the CDN).
- No change to generation, scoring, mistake-hub, or writing pipelines. `history` schema and RLS are untouched.

---

## Acceptance Examples

- AE1. Cache miss on first open. Given a newly generated listening exercise whose lines have never been synthesized, when the learner opens it, then each line is synthesized once via ElevenLabs, stored in the bucket, and playable; pressing play plays the extract's lines in speaker order. (Covers R1, R5, R8, R9.)
- AE2. Cache hit on replay. Given an exercise whose lines are already cached, when any user (including a different one) opens it, then no ElevenLabs call is made and audio is served from the existing CDN URLs. (Covers R4, R5, R10.)
- AE3. Multi-voice rendering. Given an extract with a male and a female speaker, when it plays, then the two speakers are voiced with distinct en-GB voices, consistent across the extract. (Covers R2.)
- AE4. Synthesis failure degrades gracefully. Given ElevenLabs returns an error or the action returns `ok: false`, when the exercise renders, then the transcript text is shown with a brief note and no audio control errors; the browser Web Speech API is never invoked. (Covers R13.)
- AE5. Cost cap enforced. Given an exercise whose total transcript exceeds `ELEVENLABS_TTS_MAX_CHARS`, when it opens, then no synthesis occurs and the exercise shows transcript text. (Covers R11, R13.)
- AE6. Secrets stay server-side. Given the production client bundle, when inspected, then `ELEVENLABS_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` do not appear. (Covers R12.)

---

## Documentation and Operational Notes

- Environment variables to add to `.env.local.example` and the deployment (Vercel) project:
  - `ELEVENLABS_API_KEY` (server-only secret)
  - `ELEVENLABS_MODEL` (default `eleven_multilingual_v2`; set `eleven_flash_v2_5` for cost mode)
  - `ELEVENLABS_VOICE_MALE`, `ELEVENLABS_VOICE_FEMALE`, `ELEVENLABS_VOICE_NARRATOR` (en-GB voice IDs)
  - `ELEVENLABS_TTS_MAX_CHARS` (default `6000`)
- Bucket setup: applying `supabase/migrations/0013_*` creates the `listening-audio` public bucket and policies. Verify in the Supabase dashboard that the bucket is public and that only the service role can write.
- Build gates (no test runner): `npx tsc --noEmit`, `npm run lint`, `npm run build`, then manual walk-through of AE1–AE6 against `http://localhost:3000`. Per project convention, restart the dev server after env changes (env vars do not hot-reload).

---

## Sources and Research

- Prior provider study (2026-06-15 multi-agent TTS research): ElevenLabs is the British-accent quality leader; use `eleven_multilingual_v2` (not Flash) for quality; caching neutralizes its cost by synthesizing each line once and serving the stored clip forever.
- `CLAUDE.md` (nexus-work): the "Listening has no audio" convention and the "Never do" rules being reconciled; the Chromium `blob:`/`data:` media URL safety failure and its `AudioContext` workaround; server actions cannot stream binary; OpenRouter returning HTTP 200 on errors (the content-type-check pattern reused in U1).
- Code references: `src/lib/listening/generate.ts` (transcript shape — `extracts[].speakers[].{id,role}`, `lines[].{speakerId,text}`), `src/components/exercises/Listening.tsx` (current `Transcript` hook point), `src/lib/gemini/client.ts` (fetch error-handling pattern), `src/actions/practice.ts` (auth + quota in a server action), `src/lib/security/rateLimit.ts` (`consumeAiQuota`/`QuotaResult`), `supabase/migrations/0012_listening_part1.sql` (migration style; its "no bucket" comment is superseded here).
- ElevenLabs API: text-to-speech convert endpoint and model list — confirm current behavior at `https://elevenlabs.io/docs/api-reference/text-to-speech/convert` and `https://elevenlabs.io/docs/models`.
