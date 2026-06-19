---
title: "feat: Speaking exam simulator (FCE Parts 1 & 2, real-time conversational)"
type: feat
status: active
date: 2026-06-19
depth: deep
---

# feat: Speaking exam simulator — FCE Parts 1 & 2

## Summary

Add the fourth exam skill, **Speaking**, as a real-time conversational simulator. The AI plays the examiner: it speaks each turn (ElevenLabs TTS), the candidate answers aloud (MediaRecorder → ElevenLabs Scribe STT), and the AI reacts and asks the next turn. v1 covers **FCE (B2) only, Parts 1 (interview) and 2 (long turn)**. Part 2 uses **AI-generated photos** for the long-turn task. On completion the attempt is graded against the **four Cambridge Speaking criteria including Pronunciation**, which means the candidate's recorded audio is analysed, not just the transcript.

The TTS + content-hash Storage cache, OpenRouter generation, and band-descriptor AI-grading patterns already exist and are reused. The genuinely new infrastructure is **speech-to-text (audio in)**, **image generation**, **per-user private audio storage**, and a **stateful conversational client component** — none of which exist today.

---

## Problem Frame

The product positions itself as covering Reading, Writing, Listening, and **Speaking** ([CLAUDE.md](../../CLAUDE.md) About), but Speaking is unbuilt. Every existing exercise type follows a static "generate JSON → render → submit answers → score" shape. Speaking does not fit that shape: it is a turn-taking spoken conversation with the examiner, with image-based prompts in Part 2, graded on spoken performance. This plan introduces the modality without disturbing the existing pipeline (the same way Listening branched off the generic generator, but going further: audio input and a live loop).

**In scope (v1):** FCE Parts 1 & 2; real-time conversational roleplay; ElevenLabs STT capture; AI image gen for Part 2; 4-criterion grading including pronunciation-from-audio.

**Not in scope (v1):** Parts 3 & 4; other CEFR levels; streaming/voice-activity turn detection; a simulated second candidate.

---

## Requirements

Traceability IDs (`R<n>`) are referenced by the implementation units below.

- **R1** — A candidate can start an FCE Speaking Part 1 or Part 2 session from the practice selector.
- **R2** — The examiner's turns are spoken aloud via TTS and autoplay reliably in-browser (subject to the gesture-activation rule already documented for Listening).
- **R3** — The candidate records each spoken answer in the browser; the audio is transcribed server-side via ElevenLabs Scribe.
- **R4** — After each candidate answer, the examiner's next turn **reacts** to what was said (real-time conversational), bounded by a per-part turn budget and the Cambridge frame for that part.
- **R5** — Part 2 presents **two AI-generated photographs** on a shared theme plus the long-turn instruction; the candidate speaks uninterrupted for ~1 minute, then answers one follow-up.
- **R6** — On completion the attempt is graded on the four FCE Speaking criteria — Grammar & Vocabulary, Discourse Management, Pronunciation, Interactive Communication — where **Pronunciation is derived from the candidate's recorded audio**.
- **R7** — The graded attempt is persisted to `history` and viewable at a dedicated review route, mirroring Writing.
- **R8** — All new server actions enforce the existing auth + AI-quota gates; secrets stay server-side.
- **R9** — Each new external dependency degrades gracefully: TTS failure → show examiner text; image-gen failure → text scene description; pronunciation-model failure → grade the other three criteria and mark Pronunciation unavailable.
- **R10** — Candidate voice recordings are stored privately (per-user RLS), never in a public/global cache.

---

## Key Technical Decisions

**KTD1 — Turn-taking is push-to-talk, not streaming VAD.** The candidate presses record, speaks, presses stop; the answer audio is then uploaded and processed. The examiner "reacts" per turn, satisfying R4, but there is no continuous voice-activity detection or audio streaming. Rationale: streaming + barge-in is a large complexity/latency project; push-to-talk proves the conversational loop end-to-end with standard `MediaRecorder`. Streaming is deferred (Scope Boundaries).

**KTD2 — Per-turn latency is accepted and masked, not eliminated.** A turn costs STT (~1–3s) + LLM examiner turn (~1–3s on `anthropic/claude-haiku-4.5`, the current default) + TTS (~1–3s) ≈ 3–9s. Mitigation: keep examiner turns short (one or two sentences), show an "examiner is thinking…" state, and use the fast default model. This is a UX risk (see Risks), not a blocker.

**KTD3 — Two storage buckets with opposite privacy postures.** Examiner TTS clips and Part 2 generated images are non-sensitive and reusable → a **public, content-hash-keyed** bucket `speaking-media` (same pattern as `listening-audio`, [audioCache.ts](../../src/lib/listening/audioCache.ts)). Candidate recordings are personal data → a **private** bucket `speaking-recordings` with per-user RLS keyed by `auth.uid()` path prefix. R10. Never put candidate audio in the global cache.

**KTD4 — Speaking is a "session seed" + live actions, not a static exercise.** The generated exercise object is a *seed* (topic/theme, examiner persona, opening prompt; for Part 2 also two image URLs + long-turn instruction + follow-up). The conversation itself is accumulated client-side and exchanged with a live `speakingTurnAction` each turn; grading is a separate `gradeSpeakingAction`. Speaking is **excluded from the generic `scoreExercise` / mistake-hub / `submitAttemptAction` paths**, exactly as Writing is. KTD mirrors [src/actions/writing.ts](../../src/actions/writing.ts).

**KTD5 — Speech-to-text via ElevenLabs Scribe.** Reuse the existing `ELEVENLABS_API_KEY`. Endpoint `POST https://api.elevenlabs.io/v1/speech-to-text` (verified reachable: returns 422 without an audio body, i.e. the endpoint exists), model `scribe_v1`, multipart upload of the recorded blob. No new vendor. Rationale: lowest-friction reuse; keeps the audio in one provider family.

**KTD6 — Image generation via OpenRouter (VERIFIED 2026-06-19).** Settled by the U5 spike: `google/gemini-2.5-flash-image` through the existing `OPENROUTER_API_KEY` with `modalities: ["image","text"]` returns a base64 PNG data URL (`choices[0].message.images[0].image_url.url`, ~7s/image). No new vendor or key. The bytes are decoded and cached by prompt-hash in `speaking-media` exactly like audio. The image-model slug is configured **separately** (`SPEAKING_IMAGE_MODEL`) from `OPENROUTER_MODEL` (the text default is Haiku, which cannot generate images). Prompt is constrained to simple, real-world, describable everyday scenes (two contrasting situations on one theme); a generation failure degrades to a text scene description (R9). Replicate/fal remain a fallback only if quality/cost proves unworkable; the `generateExamPhotos(theme) → {url, url}` interface is provider-agnostic.

**KTD7 — Pronunciation grading via OpenRouter audio input (VERIFIED 2026-06-19).** Settled by the U7 spike: a Gemini model through the existing `OPENROUTER_API_KEY` accepts an `input_audio` content part (`{type:"input_audio", input_audio:{data:<base64>, format:"mp3"}}`) and returns a graded pronunciation assessment — `google/gemini-3.5-flash` returned a 0–5 rating + phonetic explanation in ~6s. **No separate Gemini/Azure key is needed** (the earlier "direct Gemini call" / "OpenRouter audio-input unreliable" assumption is wrong for this account). The three transcript criteria (Grammar & Vocabulary, Discourse Management, Interactive Communication) are graded with `chatJson` + a band-descriptor prompt (reuse the [aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts) shape); Pronunciation is a **second** call that sends the candidate's recorded audio. The pronunciation-model slug is configured **separately** (`SPEAKING_PRONUNCIATION_MODEL`) from `OPENROUTER_MODEL` (Haiku cannot accept audio). If the audio call fails, grade the other three criteria and mark Pronunciation unavailable (R9). Caveat: the spike used synthetic TTS audio (rated 5/5); the *mechanism* is proven, but band calibration against real learner audio is still worth a verification pass.

**KTD8 — No automated test runner exists in this repo** (`No test runner configured`, [CLAUDE.md](../../CLAUDE.md)). Therefore each unit's **Verification** section lists `npx tsc --noEmit`, Vercel-preview behavioral checks, and explicit manual checks (mic, audio, grading) rather than test files. This is a truthful reflection of the toolchain, not skipped coverage.

---

## High-Level Technical Design

### Per-turn conversational loop (Part 1, and Part 2 follow-up)

```mermaid
sequenceDiagram
    participant U as Candidate (browser)
    participant C as Speaking.tsx
    participant A as speakingTurnAction
    participant S as ElevenLabs Scribe (STT)
    participant L as OpenRouter (examiner turn)
    participant T as ElevenLabs TTS + speaking-media cache
    participant R as speaking-recordings (private)

    C->>T: (turn 0) synth opening examiner prompt
    T-->>C: examiner audio URL
    C->>U: autoplay examiner turn (in click handler)
    U->>C: press record → speak → stop (MediaRecorder blob)
    C->>A: seed + history + answer blob
    A->>R: store candidate audio (per-user path)
    A->>S: transcribe blob
    S-->>A: candidate transcript
    A->>L: history + transcript → next examiner turn (reacting, bounded)
    L-->>A: examiner text + done?
    A->>T: synth examiner text
    T-->>A: examiner audio URL
    A-->>C: {examinerText, examinerAudioUrl, candidateTranscript, done}
    C->>U: autoplay next examiner turn
    Note over C,A: loop until per-part turn budget reached (done=true)
    C->>A: gradeSpeakingAction(transcript + audio refs)
```

### Part 2 long-turn shape

```mermaid
flowchart TD
    G[generateSpeaking part2] --> IM[generateExamPhotos theme]
    IM -->|2 cached image URLs| SEED[Part 2 seed: theme, 2 images, instruction, follow-up]
    SEED --> DISP[Speaking.tsx shows 2 photos + plays instruction]
    DISP --> LT[Candidate 1-min long turn one recording]
    LT --> FU[Examiner follow-up turn via the loop above]
    FU --> GR[gradeSpeakingAction]
```

Diagrams are authoritative for the intended data flow; prose governs on any disagreement.

---

## Output Structure

New files (repo-relative), grouped by area:

```
src/
├── lib/speaking/
│   ├── generate.ts        # session-seed generation (branch target)
│   ├── stt.ts             # ElevenLabs Scribe transcription
│   ├── mediaCache.ts      # content-hash cache for examiner TTS + Part 2 images (speaking-media)
│   ├── imagegen.ts        # generateExamPhotos(theme) → 2 cached image URLs
│   ├── grade.ts           # 4-criterion speaking grade (transcript + audio)
│   └── persona.ts         # examiner persona + per-part frame/turn-budget config
├── actions/
│   └── speaking.ts        # speakingTurnAction, gradeSpeakingAction (live, NOT generic submit)
├── components/exercises/
│   └── Speaking.tsx       # stateful client orchestration (record/transcribe/play/grade)
└── app/(app)/dashboard/speaking/[id]/
    └── page.tsx           # graded-attempt review route (mirrors writing)
supabase/migrations/
└── 0015_speaking.sql      # history part values + speaking_feedback column + 2 buckets
```

Modified files are listed per unit. The per-unit **Files** sections are authoritative; the implementer may adjust layout if a better one emerges.

---

## Implementation Units

> Speaking is a new exercise type, so the documented 11-step "Adding a new exercise type" checklist ([CLAUDE.md](../../CLAUDE.md) Architecture) applies — but several steps are *exclusions* (Speaking does not use per-item scoring or the mistake hub), handled explicitly in U2.

### U1. Migrations — history part values, grade column, storage buckets

**Goal:** Provision the database and storage surfaces before any code references them. (Lesson from this repo: "local migration *files* existing ≠ applied" — this unit must be applied to the live DB, verified via the Supabase MCP `list_migrations`.)

**Requirements:** R7, R10.

**Dependencies:** none.

**Files:**
- `supabase/migrations/0015_speaking.sql` (new)

**Approach:**
- Extend `history_part_check` to add `'speaking_part1'`, `'speaking_part2'` (pattern: [0014_listening_parts_234.sql](../../supabase/migrations/0014_listening_parts_234.sql)).
- Add `speaking_feedback jsonb` column to `public.history` (mirror `writing_feedback`).
- Create public bucket `speaking-media` with public-read + service-role-write policies (copy [0013_listening_audio_cache.sql](../../supabase/migrations/0013_listening_audio_cache.sql)).
- Create **private** bucket `speaking-recordings`: no public read; select/insert policies restricted to `auth.uid()::text = (storage.foldername(name))[1]` so a user can only read/write objects under their own id prefix; service-role full access.
- `notify pgrst, 'reload schema';` at the end.

**Patterns to follow:** [0013_listening_audio_cache.sql](../../supabase/migrations/0013_listening_audio_cache.sql), [0014_listening_parts_234.sql](../../supabase/migrations/0014_listening_parts_234.sql).

**Verification:**
- Migration applies cleanly; `list_migrations` (Supabase MCP) shows 0015.
- Inserting a `history` row with `part='speaking_part1'` succeeds; `part='speaking_partX'` is rejected by the constraint.
- Anonymous read of a `speaking-media` object succeeds; anonymous read of a `speaking-recordings` object fails.
- A signed-in user can read only their own `speaking-recordings/<their-uid>/...` path, not another user's prefix.

---

### U2. Speaking types + part registry (compiler-enforced completeness)

**Goal:** Add the `speaking_part1`/`speaking_part2` seed schemas and register the new parts across every exhaustive map and switch, so `npx tsc --noEmit` becomes the completeness checker (the documented vertical-slice pattern).

**Requirements:** R1, R4, R5.

**Dependencies:** U1.

**Files:**
- `src/lib/exercises/types.ts` (modify — `partSchema`, new `speakingPart1Zod`/`speakingPart2Zod`, `exerciseSchema` union, `Exercise`/`SpeakingExercise` types)
- `src/lib/gemini/schemas.ts` (modify — `schemaByPart` JSON contract for each seed)
- `src/lib/gemini/prompts.ts` (modify — `partInstructions`, `exerciseTypeByPart`)
- `src/lib/exercises/generate.ts` (modify — second `exerciseTypeByPart`; add speaking to the normalize switch or explicitly route away)
- `src/lib/exercises/questionNumbers.ts` (modify — `PART_QUESTION_RANGE`, `PART_INSTRUCTIONS`)
- `src/lib/exercises/itemDetails.ts` (modify — `PART_NAMES`, `PART_RANGE`, `formatPartLabel`; exclude from item-detail builders)
- `src/lib/exercises/validators.ts` (modify — exclude speaking from `scoreExercise` with a clear guard)
- `src/actions/practice.ts` (modify — `submitAttemptAction` rejects speaking, like writing)

**Approach:**
- Seed shapes:
  - `speakingPart1Zod`: `{ type, exam, title, topic, examinerPersona, openingQuestion, questionThemes: string[] }`.
  - `speakingPart2Zod`: `{ type, exam, title, topic, theme, longTurnInstruction, followUpQuestion, images: [{prompt, url}, {prompt, url}] }`.
- There are **two** `exerciseTypeByPart` maps (prompts.ts and generate.ts) — both must be updated or the build fails (documented gotcha).
- Speaking has no per-item keys, so it is *excluded* from `scoreExercise`, `describeExerciseItem`, `itemKeysForExercise`, and the mistake log — add explicit guards/branches rather than inventing item keys (mirror how Writing is excluded).

**Patterns to follow:** the listening type-system slice ([types.ts](../../src/lib/exercises/types.ts) `listeningPart1Zod`); Writing's exclusion from `submitAttemptAction` ([src/actions/practice.ts](../../src/actions/practice.ts)).

**Verification:**
- `npx tsc --noEmit` passes only once every exhaustive map/switch handles the two new parts.
- `exerciseSchema.parse` round-trips a hand-written Part 1 and Part 2 seed.
- `submitAttemptAction` returns an error for a speaking exercise (must use the speaking path).

---

### U3. Session-seed generation (`generateSpeaking`)

**Goal:** Produce a Part 1 or Part 2 seed via OpenRouter; for Part 2, obtain two cached image URLs from U5 and bake them in.

**Requirements:** R1, R5.

**Dependencies:** U2, U5 (for Part 2 images).

**Files:**
- `src/lib/speaking/generate.ts` (new)
- `src/lib/speaking/persona.ts` (new — examiner persona + per-part frame and turn budget)
- `src/actions/practice.ts` (modify — branch `generateExerciseAction` on `part.startsWith("speaking_part")` → `generateSpeaking`, mirroring the listening branch)

**Approach:**
- Reuse `buildPrompt`-style prompting with `calibration(exam)` for FCE register; emit the seed JSON via `chatJson` with a generous timeout (reuse the listening budget rationale; seeds are small so default is fine).
- Part 2: call `generateExamPhotos(theme)` (U5) and attach the two URLs; on image-gen failure, attach text scene descriptions and a flag so the component degrades (R9).
- `persona.ts` holds the per-part frame: Part 1 = personal/interview themes + opening question + turn budget (~4–6 exchanges); Part 2 = long-turn instruction template + one follow-up.

**Patterns to follow:** [src/lib/listening/generate.ts](../../src/lib/listening/generate.ts) (branch + normalize + validate + retry), the listening branch in [src/actions/practice.ts](../../src/actions/practice.ts).

**Verification:**
- `generateExerciseAction("FCE","speaking_part1")` returns a valid Part 1 seed; `"speaking_part2"` returns a seed with two image URLs (or a flagged text fallback).
- Auth + quota gates fire (unauth → error; quota exhausted → quota message).
- Generated content carries no question numbers/labels in JSON strings (the component renders framing) — spot-check.

---

### U4. ElevenLabs STT module + examiner TTS cache

**Goal:** Transcribe candidate audio, and synthesize+cache examiner turns.

**Requirements:** R2, R3.

**Dependencies:** U1.

**Files:**
- `src/lib/speaking/stt.ts` (new — `transcribeSpeech(blob) → string`)
- `src/lib/speaking/mediaCache.ts` (new — `getOrCreateExaminerAudioUrl({text, voiceId, modelId})` against `speaking-media`)

**Approach:**
- `stt.ts`: multipart `POST /v1/speech-to-text` with `model_id=scribe_v1`, `xi-api-key` header (mirror error handling in [client.ts](../../src/lib/elevenlabs/client.ts) — check `response.ok`, retry 429/5xx with backoff). Accept the browser's recorded MIME (likely `audio/webm;codecs=opus`); confirm Scribe accepts it in the U4 verification (audio-format is an Open Question).
- `mediaCache.ts`: copy [audioCache.ts](../../src/lib/listening/audioCache.ts) but parameterized to the `speaking-media` bucket. Examiner turns are mostly unique per session (cache mostly misses), but standard prompts (Part 2 instruction) dedupe — keep the cache for those and for replay stability.

**Patterns to follow:** [src/lib/elevenlabs/client.ts](../../src/lib/elevenlabs/client.ts) (retry/backoff, content-type guard), [src/lib/listening/audioCache.ts](../../src/lib/listening/audioCache.ts) (HEAD-then-synthesize).

**Verification:**
- A short recorded `.webm` blob transcribes to accurate text via `transcribeSpeech`.
- `getOrCreateExaminerAudioUrl` returns a public `speaking-media` URL that fetches `200 audio/mpeg`; a repeat call is a cache hit (no second synth).
- 429/5xx from ElevenLabs retries rather than throwing on the first failure.

---

### U5. Image generation for Part 2 (`generateExamPhotos`)

**Goal:** Produce two contrasting themed exam photographs, cached by prompt-hash, with a safe-content prompt and a graceful text fallback.

**Requirements:** R5, R9.

**Dependencies:** U1. **Spike resolved (KTD6):** `google/gemini-2.5-flash-image` via OpenRouter returns a base64 PNG data URL; decode it and cache the bytes. Use `SPEAKING_IMAGE_MODEL` (not `OPENROUTER_MODEL`).

**Files:**
- `src/lib/speaking/imagegen.ts` (new — `generateExamPhotos(theme) → [{prompt,url},{prompt,url}]`)
- reuses `src/lib/speaking/mediaCache.ts` (extend with an image-bytes variant keyed by prompt hash, `.png/.jpg`)

**Approach:**
- Build two prompts for one theme describing two *contrasting everyday situations* (the real Part 2 shape), constrained to simple, real-world, people-doing-activities scenes; ban text-in-image, logos, real people, anything sensitive.
- Generate via the KTD6 provider; cache bytes in `speaking-media` keyed by `sha256(provider|model|prompt)`; return public URLs.
- On any failure, return the two prompts as text scene descriptions with a `degraded: true` flag (the component shows text instead of images). This honors the "always degrade gracefully" project rule (analogous to listening's transcript fallback).

**Execution note:** Provider spike done (KTD6). The call returns the image as a `data:image/png;base64,...` URL in `choices[0].message.images[0].image_url.url` — strip the prefix, decode, and upload the bytes to `speaking-media` (image variant of `mediaCache.ts`).

**Patterns to follow:** content-hash cache shape from [audioCache.ts](../../src/lib/listening/audioCache.ts); graceful-degradation posture from the Listening audio fallback ([CLAUDE.md](../../CLAUDE.md) Never-do: always degrade to text/fallback).

**Verification:**
- `generateExamPhotos("city vs countryside transport")` returns two distinct public image URLs that fetch `200 image/*`.
- Repeat call for the same theme is a cache hit.
- Forcing a provider error yields `degraded: true` with two text descriptions, no throw.
- Generated images are CSP-loadable in-browser — confirm `img-src`/`media-src` in [next.config.js](../../next.config.js) already covers `https://*.supabase.co` (it does for media; verify for images), else add it (documented CSP gotcha).

---

### U6. Live conversational turn action (`speakingTurnAction`)

**Goal:** The server side of one conversational turn: persist the candidate's audio, transcribe it, generate the reacting examiner turn, synthesize it, and report whether the part is complete.

**Requirements:** R3, R4, R8, R10.

**Dependencies:** U2, U3, U4.

**Files:**
- `src/actions/speaking.ts` (new — `speakingTurnAction`)

**Approach:**
- Input (Zod-validated, attacker-controlled): the seed exercise, the conversation history (prior turns), the part, and the candidate's recorded answer (uploaded blob or a pre-signed upload reference).
- Auth gate (`supabase.auth.getUser`) + `consumeAiQuota()` **per turn** (cost control). Reject oversized audio (a char/byte cap like `ELEVENLABS_TTS_MAX_CHARS`).
- Steps: store audio under `speaking-recordings/<user.id>/<attempt>/<turn>.webm` (private) → `transcribeSpeech` → append candidate turn → build the examiner-turn prompt from `persona.ts` frame + history + new transcript (bounded: one or two sentences, react then advance) → `chatJson`/`chatCompletion` → `getOrCreateExaminerAudioUrl` → return `{ examinerText, examinerAudioUrl, candidateTranscript, audioPath, done }`.
- `done` is set when the per-part turn budget is reached (Part 1 ~4–6 exchanges; Part 2 = long turn + one follow-up).

**Patterns to follow:** the auth+quota gate and `safeActionError` shape in [src/actions/practice.ts](../../src/actions/practice.ts) and [src/actions/writing.ts](../../src/actions/writing.ts); attacker-controlled input validation in [src/actions/listening.ts](../../src/actions/listening.ts).

**Verification:**
- A full Part 1 run: each call returns a reacting examiner turn referencing the candidate's prior answer; `done` flips at the budget.
- Candidate audio lands under the caller's own `speaking-recordings/<uid>/...` path and is not publicly readable.
- Unauth call → error; quota-exhausted call → quota message; oversized audio → rejected.
- ElevenLabs/OpenRouter failure → graceful error (and, for TTS, the action still returns `examinerText` so the client can show text — R9).

---

### U7. Multi-criterion grading incl. pronunciation (`gradeSpeakingAction`)

**Goal:** Grade the completed session on the four FCE Speaking criteria; Pronunciation is derived from the candidate audio. Persist to `history`.

**Requirements:** R6, R7, R8, R9.

**Dependencies:** U2, U6. **Spike resolved (KTD7):** a Gemini model via OpenRouter accepts an `input_audio` part and returns a pronunciation grade; use `SPEAKING_PRONUNCIATION_MODEL` (not `OPENROUTER_MODEL`). Calibrate bands against real learner audio during build.

**Files:**
- `src/lib/speaking/grade.ts` (new — band schema + `gradeSpeaking({transcript, audioRefs})`)
- `src/actions/speaking.ts` (modify — add `gradeSpeakingAction`)

**Approach:**
- Define a Zod `speakingFeedbackSchema` with four `0–5` bands (Grammar & Vocabulary, Discourse Management, Pronunciation, Interactive Communication) + `overall` + per-criterion `notes` + `accepted` (mirror [aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts)).
- Transcript criteria: `chatJson` with FCE Speaking band descriptors.
- Pronunciation: per KTD7 spike — holistic band from an audio-capable model (likely a direct Gemini API call) over the candidate recordings, OR a pronunciation-assessment API. On failure, set Pronunciation `accepted:false`/unavailable and grade the other three (R9).
- `gradeSpeakingAction`: auth + quota gates → `gradeSpeaking` → insert `history` row (`part`, `exam`, `title`, `topic`, `exercise` seed, `user_answers`={transcript, audioPaths}, `speaking_feedback`, `score`=total band, `max_score`) → `revalidatePath`. Mirror [submitWritingAction](../../src/actions/writing.ts).

**Patterns to follow:** [aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts) (band schema, placeholder feedback, timeout signal), [submitWritingAction](../../src/actions/writing.ts) (insert shape, revalidate).

**Verification:**
- Grading a transcript yields four bands + notes; total persisted to `history.score`.
- With the pronunciation model unavailable, the other three criteria still grade and Pronunciation is marked unavailable (no throw).
- Review route (U8) renders the persisted `speaking_feedback`.

---

### U8. Client orchestration component + renderer/selector/review route

**Goal:** The stateful UI that runs the loop: plays examiner audio, records the candidate, shows Part 2 photos and the 1-minute timer, displays the transcript, and triggers grading.

**Requirements:** R1, R2, R5, R7, R9.

**Dependencies:** U3, U6, U7.

**Files:**
- `src/components/exercises/Speaking.tsx` (new, client component)
- `src/components/ExerciseRenderer.tsx` (modify — register `speaking_part1`/`speaking_part2`)
- `src/components/PracticeSelectorForm.tsx` (modify — add Speaking rows to `PART_OPTIONS`)
- `src/components/exercises/shared.ts` (review — Speaking needs active mode + a review mode for the graded attempt)
- `src/app/(app)/dashboard/speaking/[id]/page.tsx` (new — review route mirroring writing)
- `src/app/(app)/practice/[exam]/[part]/page.tsx` (already `maxDuration=200`; reuse)

**Approach:**
- `MediaRecorder` capture with a mic-permission prompt and a clear record/stop control (push-to-talk, KTD1).
- **Autoplay each examiner turn from inside a user-gesture handler**, never a bare effect (documented Chrome autoplay rule from Listening — `audio.play()` in the click/`onEnded` chain, not a `useEffect`).
- States: warming → examiner-speaking → awaiting-record → recording → examiner-thinking → … → grading → done. Show an "examiner is thinking…" indicator during the STT+LLM+TTS gap (KTD2).
- Part 2: render the two photos (or text fallback), play the instruction, run a ~60s long-turn timer for one recording, then the follow-up turn.
- On finish, call `gradeSpeakingAction` and route to `/dashboard/speaking/[id]`.
- Degradation: if `examinerAudioUrl` is missing, show `examinerText`; if Part 2 `degraded`, show text scene descriptions (R9).

**Patterns to follow:** the audio playback + gesture-activation pattern in [src/components/exercises/Listening.tsx](../../src/components/exercises/Listening.tsx); the `ExerciseProps` contract in [shared.ts](../../src/components/exercises/shared.ts); the writing review route under `src/app/(app)/dashboard/writing/`.

**Verification:**
- End-to-end Part 1 on the Vercel preview: examiner speaks, candidate records, examiner reacts, completes, grade shows.
- End-to-end Part 2: two photos render, instruction plays, 60s long turn records, follow-up runs, grade shows.
- Mic-denied path shows a clear message, not a silent dead button.
- TTS-missing and image-missing paths degrade to text.
- Review route renders the four-criterion feedback.

---

## Scope Boundaries

### Deferred to Follow-Up Work
- **Speaking Parts 3 (collaborative task) & 4 (discussion)** — Part 3 needs a simulated second candidate and a shared visual prompt; larger interaction design.
- **Other CEFR levels** (KET, PET, CAE, CPE) — replicate FCE once the loop is proven; calibration + persona per level.
- **Streaming / voice-activity turn detection and barge-in** — KTD1 ships push-to-talk first.
- **Candidate-recording retention/cleanup policy** — define TTL + deletion job for `speaking-recordings` (privacy/cost) once usage exists.
- **Pronunciation phoneme-level breakdown** — if v1 ships the holistic band (KTD7a), a dedicated assessment API can add per-phoneme detail later.

### Outside this product's identity
- A live two-human Speaking test (peer-to-peer). This is an AI-examiner *simulator*, not a proctoring/exam-delivery tool.

---

## Risks & Dependencies

- **(Resolved) Pronunciation-from-audio availability (KTD7).** Verified 2026-06-19: Gemini via OpenRouter grades pronunciation from an `input_audio` part on the existing key. Residual: band calibration against real learner audio (not synthetic TTS) + the documented three-criterion fallback (R9).
- **(Med) Per-turn latency (KTD2).** 3–9s gaps can feel slow; the spike measured ~6s for an audio call and ~7s for image gen. Image gen happens at seed time and pronunciation at grading time (not inside the live loop), so the loop's gap is STT+turn-LLM+TTS. Mitigation: short examiner turns, fast default model, "thinking" indicator; measure on preview.
- **(Med) Image-gen cost & appropriateness (KTD6, U5).** Availability resolved; cost/appropriateness remain. Mitigation: constrained prompts, content bans, prompt-hash cache (regenerate rarely), text fallback.
- **(Med) ElevenLabs concurrency cap.** Free tier = 2 concurrent ([CLAUDE.md](../../CLAUDE.md)). The loop is sequential per turn (one STT, then one TTS) so it rarely overlaps, but the existing backoff/retry in [client.ts](../../src/lib/elevenlabs/client.ts) covers bursts. The TTS key is scoped (subscription endpoint returned 401), so tier can't be read programmatically — assume the documented cap.
- **(Med) Cost per session.** STT minutes + multiple LLM turns + TTS + image gen. Mitigation: `consumeAiQuota()` per turn and at grading; audio byte cap.
- **(Med) Privacy of candidate voice (R10).** Mitigation: private `speaking-recordings` bucket, per-user RLS, deferred retention policy. For a jury project, note consent/storage in the UI.
- **(Low) Browser `MediaRecorder` quirks** (Safari MIME differences). Mitigation: feature-detect and surface a clear unsupported-browser message; confirm Scribe accepts the produced MIME (Open Question).
- **(Low) Migrations not applied to live DB.** Documented repo failure mode — verify via Supabase MCP `list_migrations` after U1.

**External dependencies (no new keys required):** `ELEVENLABS_API_KEY` (TTS + Scribe STT), `OPENROUTER_API_KEY` (examiner turns + transcript grading + **image gen** + **pronunciation-from-audio** — all verified on this key), `SUPABASE_SERVICE_ROLE_KEY` (cache + recording uploads). New **non-secret config** to add in Vercel: `SPEAKING_IMAGE_MODEL` (default `google/gemini-2.5-flash-image`) and `SPEAKING_PRONUNCIATION_MODEL` (default a Gemini flash slug, e.g. `google/gemini-3.5-flash`) — both default in code, so they only need setting to override. No new API key is needed; the `GEMINI_API_KEY`/`OPENAI_API_KEY` present in local `.env.local` are not used by this plan.

---

## Open Questions (deferred to implementation)

- ~~**OQ1 (U5/KTD6):** image provider/model.~~ **RESOLVED 2026-06-19** — `google/gemini-2.5-flash-image` via OpenRouter (`modalities:["image","text"]`) returns a base64 PNG. See KTD6.
- ~~**OQ2 (U7/KTD7):** pronunciation model.~~ **RESOLVED 2026-06-19** — Gemini via OpenRouter accepts an `input_audio` part and grades pronunciation; no separate key. See KTD7.
- **OQ3 (U4):** Does ElevenLabs Scribe accept the browser's `audio/webm;codecs=opus` directly, or is a transcode/container needed? Verify with one real blob.
- **OQ4 (U6):** Turn-budget tuning — exact exchange counts per part for an authentic-feeling FCE timing.
- **OQ5 (U8):** Whether to upload candidate audio inside the server action payload (base64/multipart size limits on server actions) or via a pre-signed direct-to-Storage upload then pass the path. Likely the latter for larger answers.

---

## Sources & Research

- Reused patterns: [src/lib/elevenlabs/client.ts](../../src/lib/elevenlabs/client.ts), [src/lib/listening/audioCache.ts](../../src/lib/listening/audioCache.ts), [src/actions/listening.ts](../../src/actions/listening.ts), [src/actions/writing.ts](../../src/actions/writing.ts), [src/lib/exercises/aiWritingFeedback.ts](../../src/lib/exercises/aiWritingFeedback.ts), [src/lib/exercises/types.ts](../../src/lib/exercises/types.ts), migrations [0013](../../supabase/migrations/0013_listening_audio_cache.sql)/[0014](../../supabase/migrations/0014_listening_parts_234.sql).
- Verified live: ElevenLabs `POST /v1/speech-to-text` exists (422 without body); TTS works; subscription endpoint 401 under the scoped key.
- Architecture rules honored: 11-step "add exercise type" checklist, gesture-activated audio playback, always-degrade-to-fallback, CSP `*-src` for new cross-origin asset types, "migration files ≠ applied" ([CLAUDE.md](../../CLAUDE.md)).
