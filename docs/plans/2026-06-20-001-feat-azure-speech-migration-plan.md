---
title: "feat: Migrate TTS + STT from ElevenLabs to Azure Speech (free tier, en-GB)"
status: active
type: feat
date: 2026-06-20
origin: none (solo plan; sourced from the 5-Sonnet + Opus cost-reduction ideation, 2026-06-20)
---

# feat: Migrate TTS + STT from ElevenLabs to Azure Speech (free tier, en-GB)

## Summary

Replace ElevenLabs entirely with **Azure AI Speech** (free F0 tier) as the speech provider for the whole app, using en-GB (British) neural voices, with **no change to user-facing behavior**. Both speech features keep working exactly as they do today:

- **Listening** — transcripts are synthesized to multi-voice British audio, cached by content hash in Supabase Storage, served from the CDN, degrading to transcript-only on failure.
- **Speaking simulator** — the examiner speaks (TTS) and the candidate's recorded answers are transcribed (STT).

The migration is almost entirely server-side and hides behind two existing seams — `synthesizeSpeech()` (TTS) and `transcribeSpeech()` (STT) — so callers, components, the cache layer, the player, and the CSP/headers are barely touched. Azure F0 gives **500,000 free characters/month of neural TTS** and **5 free audio-hours/month of STT**, removing the ~38k-credit ElevenLabs wall that today caps the app at ~12 fresh listening exercises.

---

## Problem Frame

The app's speech stack is hardwired to ElevenLabs, which bills **1 credit/char** on `eleven_multilingual_v2`. The account quota (~38,024 credits) is exhausted after ~12 fresh listening exercises, and the speaking simulator drains the **same** pool (examiner TTS + Scribe STT). For an InfoEducație jury demo this is the single biggest failure risk: a live demo on an empty quota silently degrades to transcript-only.

The 5-Sonnet + Opus ideation (2026-06-20) ranked **Azure Neural TTS** as the best free-tier option that still sounds British (the jury selling point) — `en-GB-SoniaNeural` / `en-GB-RyanNeural` are close to ElevenLabs in naturalness. The user chose a **full switch** to Azure free Speech for all British voices, keeping the same functionality, rather than a hybrid cheap-dev/premium-demo split.

The codebase is already shaped for this: ElevenLabs lives behind two thin functions, and audio is always served from Supabase Storage (never from the provider directly), so a provider swap does not touch the browser, the CSP `media-src`, or the `Permissions-Policy` header.

---

## Scope Boundaries

**In scope**
- Replace the TTS primitive (`synthesizeSpeech`) with an Azure AI Speech REST implementation, en-GB neural voices, mp3 output.
- Replace the en-GB voice catalog (ElevenLabs `/v1/voices` account lookup) with the Azure en-GB voice roster.
- Replace the STT primitive (`transcribeSpeech`) with Azure Speech-to-Text.
- Repoint both content-hash caches (listening + speaking-media) at the Azure primitive.
- Env + config: add `AZURE_SPEECH_*` vars, retire `ELEVENLABS_*`, update `.env.local.example`, document the Vercel dashboard changes (user-owned).
- Update project docs (`CLAUDE.md` architecture/conventions/never-do) to reflect Azure.

**Out of scope (unchanged behavior, not touched)**
- The content-hash cache architecture, the same-speaker block merge, the player, the transcript fallback, graceful degradation — all kept verbatim; only the bytes' origin changes.
- Voice **assignment** machinery (`voiceForSpeaker`, `genderBucket`, the per-extract distinctness + cursor) — provider-agnostic, kept as-is. Two additive changes only (U2): the pools become the **full** Azure en-GB roster for maximum random variation, and `assignBritishVoices` gains a per-part `variation` option so Part 4 (interview) uses a curated best-fitted pair instead of the full random pool.
- OpenRouter text generation, Part 2 image generation, and audio-based grading — not speech-provider concerns.
- Listening generation prompts, exercise schema, scoring, mistakes.

### Deferred to Follow-Up Work
- Re-pre-warming a curated "jury demo pool" so demo day costs zero (separate, high-value idea from the same ideation — Tier 1 item #1).
- A credits/usage dashboard or low-balance alert for Azure quota.
- A general provider-abstraction layer for switching providers by env (this plan does a *full* switch, not a switchable seam — see Alternatives Considered).

---

## Key Technical Decisions

**KTD1 — New `src/lib/azure/` namespace; delete `src/lib/elevenlabs/`.**
A full provider switch reads more clearly with a provider-named module than by leaving Azure code in an `elevenlabs/` folder. New files: `src/lib/azure/tts.ts`, `src/lib/azure/stt.ts`, `src/lib/azure/voiceCatalog.ts`. The two importers (`audioCache.ts`, `mediaCache.ts`) and `speaking.ts`/`voices.ts` repoint; the old folder is deleted. *Tradeoff:* the repo has precedent for keeping a historical name (the `gemini/*` namespace still wraps OpenRouter). We deviate here because this is a deliberate, total swap and the jury values explainable architecture. (Provider-neutral `src/lib/speech/*` naming was considered — see Alternatives.)

**KTD2 — Keep the function signatures; let the cache key change.**
`synthesizeSpeech({ text, voiceId, modelId })` and `transcribeSpeech({ audio, mimeType })` keep their shapes so callers are untouched. `voiceId` now carries an **Azure voice ShortName** (e.g. `en-GB-SoniaNeural`) instead of an opaque ElevenLabs ID, and `modelId` carries a stable Azure scoping string (e.g. `azure-neural`). Because the cache hash is `modelId|voiceId|text`, every existing clip becomes a natural cache miss and re-synthesizes once under Azure; old ElevenLabs mp3s in the buckets are orphaned and harmless (same pattern documented for prior voice changes).

**KTD3 — Key-based REST, no token dance.**
Azure's `cognitiveservices/v1` TTS and STT REST endpoints accept the F0 subscription key directly via `Ocp-Apim-Subscription-Key`. No OAuth/token exchange is needed, so the client stays as simple as the current ElevenLabs `fetch`. Auth needs `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`.

**KTD4 — STT primary = Azure; webm/opus is the one real risk, with a defined fallback.**
The browser's `MediaRecorder` produces `audio/webm; codecs=opus`. Azure's short-audio REST STT documents OGG-Opus and WAV; **WebM container support is not guaranteed**. Primary path: send webm/opus to Azure STT and verify acceptance at implementation time. If Azure rejects it, the execution-time fallback (in priority order) is: (a) use Azure's **Fast Transcription** REST API, which accepts a broader set of common audio formats; or (b) route STT through the already-wired **OpenRouter Gemini audio-input** path (proven to accept webm/opus per the speaking spike), keeping zero ElevenLabs. Until resolved, the existing graceful degrade holds: a failed transcription yields an empty candidate transcript and the examiner loop still advances. This is an execution-time decision, deferred per planning rules.

**KTD5 — No CSP / Permissions-Policy / header changes.**
Audio is synthesized server-side and uploaded to Supabase Storage; the browser only ever loads from `https://*.supabase.co`, already allowed by `media-src`. STT audio flows browser → server action → Azure (server-to-server, not subject to CSP). `next.config.js` is **not** touched. (Calling this out because both `media-src` and `Permissions-Policy` have bitten this project before.)

**KTD6 — Port the resilience posture verbatim.**
Azure F0 has per-second transaction caps and returns `429` with `Retry-After` on throttle. The existing exponential-backoff-on-429/5xx loop in the ElevenLabs client ports directly into the Azure client. The listening warm action's `CONCURRENCY=2` (generalized from `ELEVENLABS_CONCURRENCY`) stays low to respect F0 limits.

---

## High-Level Technical Design

The change is a provider swap behind two stable seams. Everything above the seam (actions, caches, player, components) is unchanged; everything below is replaced.

```mermaid
flowchart TD
    subgraph Callers["Callers (unchanged)"]
      L[ensureListeningAudioAction<br/>src/actions/listening.ts]
      S1[speakingTurnAction / speakingOpeningAction<br/>src/actions/speaking.ts]
      S2[gradeSpeakingAction]
    end

    subgraph Cache["Cache layer (unchanged logic, repointed import)"]
      AC[getOrCreateAudioUrl<br/>src/lib/listening/audioCache.ts]
      MC[getOrCreateExaminerAudioUrl<br/>src/lib/speaking/mediaCache.ts]
    end

    subgraph Seam["Provider seam (REPLACED)"]
      TTS[synthesizeSpeech<br/>src/lib/azure/tts.ts]
      STT[transcribeSpeech<br/>src/lib/azure/stt.ts]
      VC[en-GB voice catalog<br/>src/lib/azure/voiceCatalog.ts]
    end

    subgraph Storage["Storage / CDN (unchanged)"]
      B1[(listening-audio bucket)]
      B2[(speaking-media bucket)]
    end

    L --> AC --> TTS
    S1 --> MC --> TTS
    S1 --> STT
    AC --> B1
    MC --> B2
    B1 -->|public CDN mp3| Browser
    B2 -->|public CDN mp3| Browser
    TTS -.->|POST SSML, key auth| Azure[(Azure AI Speech F0<br/>region.tts.speech.microsoft.com)]
    STT -.->|POST audio, key auth| AzureS[(Azure STT<br/>region.stt.speech.microsoft.com)]
    VC -.->|GET voices/list, en-GB filter| Azure
    voices[assignBritishVoices / voiceForSpeaker<br/>src/lib/listening/voices.ts] --> VC
```

Directional REST shapes (guidance, not implementation spec):
- **TTS:** `POST https://{region}.tts.speech.microsoft.com/cognitiveservices/v1`, headers `Ocp-Apim-Subscription-Key`, `Content-Type: application/ssml+xml`, `X-Microsoft-OutputFormat: audio-24khz-48kbitrate-mono-mp3`; body SSML `<speak version='1.0' xml:lang='en-GB'><voice name='en-GB-SoniaNeural'>…escaped text…</voice></speak>` → mp3 bytes.
- **Voices:** `GET https://{region}.tts.speech.microsoft.com/cognitiveservices/voices/list` → filter `Locale == "en-GB"`, bucket by `Gender`.
- **STT:** `POST https://{region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-GB`, key auth, audio body → JSON `DisplayText` (subject to KTD4).

---

## Implementation Units

### U1. Azure TTS primitive

**Goal:** A server-only `synthesizeSpeech` that returns mp3 bytes from Azure, drop-in for the ElevenLabs one.
**Requirements:** Preserve TTS behavior for listening + speaking (R1, R2).
**Dependencies:** none.
**Files:** `src/lib/azure/tts.ts` (new), `src/lib/azure/errors.ts` (new, optional — or keep an `AzureSpeechError` in tts.ts).
**Approach:** Mirror `src/lib/elevenlabs/client.ts`: same `SynthesizeParams` shape (`text`, `voiceId` = Azure ShortName, `modelId` ignored for the call but kept for the cache key, optional `signal`). Build SSML with XML-escaped text and `xml:lang='en-GB'`. POST to the region TTS endpoint with key auth and the mp3 `X-Microsoft-OutputFormat`. Validate the response Content-Type is audio (same guard as today). Port the `MAX_RETRIES` exponential-backoff-on-429/5xx loop verbatim; honor `Retry-After` when present. Read `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` / optional `AZURE_SPEECH_TTS_FORMAT`. Throw a typed error when the key/region is missing.
**Patterns to follow:** `src/lib/elevenlabs/client.ts` (structure, retry, content-type guard, `server-only` import).
**Test scenarios:**
- Happy path: given text + a valid en-GB voice, returns a non-empty `ArrayBuffer` whose bytes start with an mp3 frame header. Covers R1.
- SSML escaping: text containing `& < > " '` produces valid SSML and synthesizes without a 400.
- Missing config: unset `AZURE_SPEECH_KEY` throws the typed error, never a raw fetch crash.
- Retry: a stubbed 429 then 200 resolves after backoff; three consecutive 429s throw with the status.
- Non-audio response (e.g. JSON error body with 200) throws rather than returning garbage bytes.
**Verification:** A throwaway server-side call with a sample sentence returns mp3 bytes that play; a deliberately bad voice name returns a clean typed error.

### U2. Azure en-GB voice catalog + full-roster random variation + Part 4 best pair

**Goal:** Supply the **full** British voice roster for maximum random variation across listening, and a curated best-fitted pair for the Part 4 interview.
**Requirements:** Use all en-GB voices randomly for male and female across listening; Part 4 interview uses two best-fitted voices; distinct same-gender voices preserved (R3).
**Dependencies:** U1 (shares env/region).
**Files:** `src/lib/azure/voiceCatalog.ts` (new, replaces `src/lib/elevenlabs/voiceLibrary.ts`), `src/lib/listening/voices.ts` (full-roster defaults, env names, additive `variation` option), `src/lib/listening/generate.ts` (Part 4 call site passes `variation: "best"`), `src/actions/speaking.ts` (`examinerVoiceId()` repoint).
**Approach:**
- **Catalog (full roster):** Replace `fetchBritishVoicePools()` with an Azure version that GETs `voices/list`, filters `Locale === "en-GB"`, buckets **every** en-GB neural voice by `Gender` (Male/Female; Azure has no neutral en-GB, so narrator = a configured default), caches in-memory 1h. Returning the full roster (not a 2-per-gender subset) is what makes "all voices used randomly" real — `assignBritishVoices` already shuffles the pool per exercise and advances a global per-gender cursor, so a large pool spreads many distinct voices across the 8 Part 1 extracts / 5 Part 3 extracts.
- **Full-roster defaults:** In `voices.ts`, swap the 2-per-gender `DEFAULT_*_VOICES` to a **full curated en-GB roster** (e.g. female: `SoniaNeural, LibbyNeural, AbbiNeural, BellaNeural, HollieNeural, OliviaNeural`; male: `RyanNeural, ThomasNeural, AlfieNeural, ElliotNeural, EthanNeural, NoahNeural`) so variety holds even when the live API is unavailable. Rename env reads to `AZURE_VOICE_MALE` / `AZURE_VOICE_FEMALE` / `AZURE_VOICE_NARRATOR` (comma-separated, override the roster).
- **Part 4 best pair (additive option):** Add an options arg to `assignBritishVoices(extracts, { variation })` where `variation: "full"` (default, used by Parts 1/2/3) draws from the full shuffled roster, and `variation: "best"` draws from a curated 2-per-gender **best shortlist** (`AZURE_VOICE_BEST_MALE` default `en-GB-RyanNeural,en-GB-ThomasNeural`; `AZURE_VOICE_BEST_FEMALE` default `en-GB-SoniaNeural,en-GB-LibbyNeural`). The Part 4 call site ([generate.ts:570](src/lib/listening/generate.ts#L570)) passes `{ variation: "best" }`; the per-extract distinctness logic still guarantees the interview's two speakers get different voices (cross-gender → best male + best female; same-gender → two distinct from that gender's best shortlist). The cursor/usedInExtract machinery is unchanged — only the source pool differs by mode.
- Keep `genderBucket` byte-for-byte. Repoint `examinerVoiceId()` in `speaking.ts` to `AZURE_VOICE_NARRATOR`.
**Patterns to follow:** `src/lib/elevenlabs/voiceLibrary.ts` (1h cache, graceful null → env/default fallback); the existing `assignBritishVoices` shuffle + per-gender cursor (extend, don't rewrite).
**Test scenarios:**
- Catalog parse: a sample Azure `voices/list` payload buckets all en-GB voices by gender and excludes non-en-GB locales. Covers R3.
- Full variation: `assignBritishVoices` over an 8-extract Part 1 fixture (default `"full"`) uses more than 2 distinct voices per gender across the exercise when the roster is large (proves "all voices used randomly", not just the first two).
- Part 4 best pair: `assignBritishVoices([{ speakers: [interviewer, interviewee] }], { variation: "best" })` assigns voices drawn only from the best shortlist, and the two speakers always differ. Covers R3.
- Same-gender Part 4: two same-gender interview speakers each get a distinct voice from that gender's 2-voice best shortlist (no collision).
- API unavailable (missing key / non-200 / timeout): returns null so callers fall back to the full-roster env/default pools (no throw), variation still holds.
- `genderBucket` regression: "woman"→female, "manager"→narrator, "businessman"→male still hold (the word-boundary fix must survive the edit).
**Verification:** A generated Part 1/Part 3 exercise visibly uses many different en-GB voices across extracts; a generated Part 4 interview consistently uses the two best-fitted voices, distinct per speaker.

### U3. Repoint the TTS caches at Azure

**Goal:** Both content-hash caches call the Azure primitive; old clips invalidate cleanly.
**Requirements:** Listening + speaking audio cached once, served from CDN (R1, R2, R4).
**Dependencies:** U1.
**Files:** `src/lib/listening/audioCache.ts`, `src/lib/speaking/mediaCache.ts`, `src/actions/listening.ts` (modelId arg + concurrency/char-cap env names), `src/actions/speaking.ts` (modelId args).
**Approach:** Change the import in both caches from `@/lib/elevenlabs/client` to `@/lib/azure/tts`. Replace the `modelId` value passed by callers (`process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2"`) with a stable Azure scoping constant (e.g. `"azure-neural"`) so the hash changes once and stays stable thereafter. Generalize the two env reads in `listening.ts`: `ELEVENLABS_CONCURRENCY` → `AZURE_SPEECH_CONCURRENCY` (default 2) and `ELEVENLABS_TTS_MAX_CHARS` → `SPEECH_TTS_MAX_CHARS` (keep 6000 default). Leave the cache hashing, HEAD-check, upload, and metadata-upsert code exactly as-is.
**Patterns to follow:** the existing seam in `audioCache.ts`/`mediaCache.ts` (the only line that changes is the producer call).
**Test scenarios:**
- Cache hit short-circuit still works: a second `getOrCreateAudioUrl` for identical (modelId, voiceId, text) does a HEAD and returns without synthesizing.
- Cache miss path: a new tuple synthesizes via Azure, uploads `.mp3`, returns the public URL.
- Old-clip invalidation: an exercise that was cached under ElevenLabs ids re-synthesizes once under the Azure scoping string (different hash) and does not serve stale ElevenLabs audio.
- Char cap: an exercise whose merged blocks exceed `SPEECH_TTS_MAX_CHARS` returns `char_cap` and synthesizes nothing (cost guard preserved).
**Verification:** Loading a fresh listening exercise produces playable Azure mp3 from the CDN; reloading the same exercise issues zero new synthesis calls.

### U4. Azure STT primitive

**Goal:** Transcribe candidate recordings via Azure, drop-in for ElevenLabs Scribe.
**Requirements:** Candidate answers transcribed for the examiner loop + grading (R5).
**Dependencies:** U1 (shares key/region/error style).
**Files:** `src/lib/azure/stt.ts` (new, replaces `src/lib/speaking/stt.ts`), `src/actions/speaking.ts` (import repoint only).
**Approach:** Same `TranscribeParams` shape (`audio`, `mimeType`, `signal`) returning the recognized text string. POST the audio bytes to the region STT short-audio endpoint with `language=en-GB`, key auth, and the recorded `Content-Type`. Parse `DisplayText` from the JSON. Keep the Blob-normalization trick for `Buffer`/`Uint8Array` inputs and the 429/5xx retry loop. **Honor KTD4:** attempt webm/opus first; if Azure returns a format error, surface it clearly in logs and let the caller degrade (empty transcript) — and record the Fast-Transcription / OpenRouter-Gemini fallback as the execution follow-up. Read `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` / optional `AZURE_STT_LANG` (default `en-GB`).
**Execution note:** Start by proving Azure STT accepts the real browser `audio/webm;codecs=opus` payload (record one clip, POST it) before wiring it into the action — this is the single unverified assumption in the plan (KTD4).
**Patterns to follow:** `src/lib/speaking/stt.ts` (Blob normalization, retry, typed error), the speaking spike's OpenRouter audio path (fallback option).
**Test scenarios:**
- Happy path: a known spoken-English WAV/OGG clip returns the expected transcript text.
- Format probe (KTD4): a real `audio/webm;codecs=opus` clip either transcribes, or fails with a clearly logged format error (no crash) — documents which branch is true.
- Empty/garbage audio returns an empty string, not a throw, so the examiner loop continues.
- Retry: stubbed 429→200 resolves; missing key throws the typed error.
**Verification:** In a live speaking turn, the candidate's spoken answer appears as `candidateTranscript`; on a format rejection the turn still advances with the examiner's next line.

### U5. Environment + config

**Goal:** Wire Azure env vars; retire ElevenLabs config; document the manual Vercel steps.
**Requirements:** Configurable provider, secrets server-side only (R6).
**Dependencies:** U1–U4 (names must match what the code reads).
**Files:** `.env.local.example`, `src/lib/env.ts` (only if speech vars are registered there — verify; today's ElevenLabs vars are read inline via `process.env`, so likely no change).
**Approach:** Add `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, optional `AZURE_SPEECH_TTS_FORMAT`, `AZURE_STT_LANG`, `AZURE_SPEECH_CONCURRENCY`, `SPEECH_TTS_MAX_CHARS`, `AZURE_VOICE_MALE/FEMALE/NARRATOR` (full-roster en-GB ShortName defaults), and the Part 4 `AZURE_VOICE_BEST_MALE` / `AZURE_VOICE_BEST_FEMALE` shortlist defaults to `.env.local.example`. Mark the `ELEVENLABS_*` block as removed. **Secrets are user-owned:** Claude cannot set Vercel env vars — the plan must instruct the user to add `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` (and any overrides) in the Vercel dashboard for Production + Preview + Development, then redeploy (env changes apply on the next deploy of each target).
**Test scenarios:** `Test expectation: none — config + docs only.` Validation is covered by U1–U4's missing-config tests.
**Verification:** `npm run build` passes; a preview deploy with the Azure vars set produces playable audio and working transcription.

### U6. Delete ElevenLabs code + update docs

**Goal:** Remove the dead provider and align documentation.
**Requirements:** Clean architecture, explainable for the jury (R7).
**Dependencies:** U1–U5 (nothing may still import the old modules).
**Files:** delete `src/lib/elevenlabs/client.ts`, `src/lib/elevenlabs/voiceLibrary.ts`, `src/lib/speaking/stt.ts` (replaced by `src/lib/azure/stt.ts`); update `CLAUDE.md` (project) Architecture/Conventions/Never-do ElevenLabs references → Azure; update `.env.local.example` comments.
**Approach:** Grep for `elevenlabs`, `ELEVENLABS_`, `Scribe`, `eleven_` across `src/` and docs; ensure zero live references remain (string literals in comments are fine to rewrite). Rewrite the CLAUDE.md "Listening audio uses ElevenLabs…" convention and the "Expose ELEVENLABS_API_KEY" never-do to name Azure. A standalone `tsc --noEmit` must be clean (no dangling imports).
**Test scenarios:** `Test expectation: none — deletion + docs; correctness is proven by a green type-check and build.`
**Verification:** `npx tsc --noEmit` and `npm run build` pass with no reference to the deleted modules; `grep -ri elevenlabs src/` returns nothing.

---

## Risks & Dependencies

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Azure STT rejects `audio/webm;codecs=opus` (KTD4) | Medium | Candidate transcript empty → grading loses the transcript criterion | Probe early (U4 execution note); fall back to Azure Fast Transcription, then OpenRouter-Gemini audio (proven webm path). Graceful degrade already exists. |
| Azure F0 per-second TTS cap throttles cold full-exercise synthesis | Medium | Slower "Preparing audio…"; possible partial fail | Keep `CONCURRENCY=2`; port the 429 + `Retry-After` backoff (KTD6); block-merge already minimizes request count. |
| en-GB voice quality perceptibly below ElevenLabs for the jury | Low–Med | Cosmetic | `SoniaNeural`/`RyanNeural` are the closest; voices are env-overridable; A/B a sample before demo. |
| Azure per-request SSML/text length limit smaller than a long merged block | Low | A very long monologue block fails | Verify Azure's per-request char limit at implementation; if needed, split oversized blocks (the merge is the only place this can occur). |
| F0 free quota (500k chars/mo TTS, 5h/mo STT) exhausted by heavy testing | Low | Falls back to transcript / empty STT | Content-hash cache makes cost one-time per unique exercise; upgrade to S0 pay-as-you-go is a key-only change. |
| Existing cached ElevenLabs clips served after switch | None (by design) | — | Cache key includes modelId+voiceId, both change → natural miss; old clips orphaned. |

**External dependency:** the user must create an Azure Speech resource (free F0 tier) and provide `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`, and set them in Vercel (Claude cannot).

---

## Requirements Traceability

- **R1** Listening transcripts synthesize to British multi-voice audio → U1, U2, U3.
- **R2** Speaking examiner speaks (TTS) → U1, U3.
- **R3** Maximum random voice variation across listening (all en-GB voices used for male + female); Part 4 interview uses two best-fitted voices; distinct British voices per speaker with same-gender disambiguation preserved → U2.
- **R4** Audio cached once by content hash, served from Supabase CDN, graceful transcript fallback → U3 (cache logic unchanged).
- **R5** Candidate answers transcribed for the examiner loop + grading → U4.
- **R6** Provider configurable via env; keys server-side only → U5.
- **R7** ElevenLabs fully removed; architecture clean + documented → U6.

---

## Alternatives Considered

- **Provider-neutral `src/lib/speech/*` namespace instead of `azure/*`.** Future-proofs a later switch, but the user asked for a *full* commitment to Azure, and a neutral name with one implementation is mild over-engineering. Rejected in favor of the explicit `azure/*` name (revisit if a second provider is ever added).
- **Keep ElevenLabs Scribe for STT, move only TTS to Azure.** Smaller change and sidesteps the webm/opus risk, but leaves an ElevenLabs dependency + credit drain, contradicting "full change to Azure." Rejected; KTD4 instead defines an Azure-first STT path with a non-ElevenLabs fallback.
- **Hybrid (cheap Azure dev / ElevenLabs prod).** The earlier-surfaced option; the user explicitly chose a full switch, so not pursued.
- **OpenRouter Gemini TTS.** No reliable en-GB premade-voice control and the OpenRouter `/audio/speech` endpoint is documented broken in this repo. Kept only as the STT fallback, not TTS.

---

## Open Questions

- **STT format (blocking for U4 only):** does Azure short-audio REST accept the browser's `audio/webm;codecs=opus`? Resolve by probe at implementation start (KTD4). Does not block U1–U3.
- **Voice roster:** final en-GB ShortNames to ship as defaults — confirm against a live `voices/list` call in the chosen region (some voices are region-gated). Treated as implementation detail, env-overridable.
