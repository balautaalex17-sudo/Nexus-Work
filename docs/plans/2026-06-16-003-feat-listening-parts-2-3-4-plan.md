---
title: "feat: Complete the Listening paper — Parts 2, 3, 4"
status: active
date: 2026-06-16
depth: deep
type: feat
origin: docs/research/cambridge-format-dossier.md (research reference, not a brainstorm doc)
---

# feat: Complete the Listening paper — Parts 2, 3, 4

## Summary

Listening Part 1 (eight short 3-option multiple-choice extracts) already ships with ElevenLabs audio. This plan adds the three remaining Cambridge B2 First Listening parts so the Listening paper is complete:

- **Part 2 — Sentence completion**: one ~3-4 minute monologue, 10 gaps filled with words/short phrases heard verbatim in the recording (questions 64-73).
- **Part 3 — Multiple matching**: five themed monologues each matched to one of eight statement options, three of which are distractors (questions 74-78).
- **Part 4 — Multiple choice**: one interview/discussion, seven 3-option multiple-choice questions (questions 79-85).

Each part is a new entry in the existing exercise discriminated union and follows the established 11-touchpoint "add an exercise type" pattern. All three reuse the existing audio system (ElevenLabs synthesis → content-addressed Supabase Storage cache → CDN URL → per-line sequential player) and the British-voice assignment baked at generation time. The audio warm action and the React audio player are generalized once (shared foundation) so the three parts plug in without copy-pasting the playback logic.

After this work the Listening paper covers questions 56-85 (30 questions), matching the real B2 First exam.

---

## Problem Frame

The app models a full Cambridge paper as a set of exercise "parts", each a member of the `Exercise` discriminated union in `src/lib/exercises/types.ts`. Listening currently has only `listening_part1`. The product goal (per `CLAUDE.md` "About": Reading, Writing, Listening, Speaking) and the format research (`docs/research/cambridge-format-dossier.md` §4) require the full four-part Listening paper.

The three missing parts each have a **distinct task type** (sentence completion / multiple matching / 3-option MC over a long recording), so they cannot be parameterizations of Part 1 — each needs its own schema, prompt, scoring, and renderer. The non-trivial design work is: (a) defining clean data shapes for a long single monologue (Part 2/4) versus five short monologues (Part 3), and (b) generalizing the Part-1-specific audio warm action and player so all four parts share one synthesis/cache/playback path instead of four copies.

### What exists to build on

- **Exercise-type pattern** — the canonical 11-step guide in `CLAUDE.md` ("Adding a new exercise type"): Zod (`types.ts`) → JSON contract (`schemas.ts`) → prompt (`prompts.ts`) → generator normalize (`generate.ts` / `listening/generate.ts`) → action `partMap` (`actions/practice.ts`) → scoring (`validators.ts` + `aiCheck.ts`) → item shape (`itemDetails.ts`) → display ranges (`questionNumbers.ts`) → component + `ExerciseRenderer.tsx` → selector (`PracticeSelectorForm.tsx`) → migration.
- **Listening generator** — `src/lib/listening/generate.ts` (`generateListening`): two-attempt generate → tolerant normalize → raw-Zod parse → `assignBritishVoices` bakes a `voiceId` per speaker → final `exerciseSchema.parse`.
- **Audio system** — `src/actions/listening.ts` (`ensureListeningAudioAction`: auth + quota + char cap + concurrency-limited synthesis), `src/lib/listening/audioCache.ts` (`getOrCreateAudioUrl`, content hash → CDN URL), `src/lib/listening/voices.ts` (`assignBritishVoices`, `voiceForSpeaker`, `genderBucket`), `src/lib/elevenlabs/client.ts` (retry/backoff), `src/components/exercises/Listening.tsx` (warm-on-mount + per-line `ExtractPlayer`).
- **CSP** — `next.config.js` already allows `media-src 'self' https://*.supabase.co`; no CSP change needed for new parts.

---

## Scope Boundaries

### In scope

- Three new exercise types: `listening_part2`, `listening_part3`, `listening_part4`, generated for any selected exam using the **B2 First shape** (same approach Part 1 already uses — the shape is fixed, the topic/level calibration varies by exam).
- Cambridge B2 First item counts: Part 2 = 10 gaps, Part 3 = 5 speakers / 8 options, Part 4 = 7 questions.
- One shared audio foundation refactor so all four listening parts reuse the synthesis/cache/voice/player path.
- One DB migration extending the `history_part_check` constraint.
- Full integration with existing scoring, mistake-hub, history, and dashboard machinery via the standard per-type wiring.

### Deferred to Follow-Up Work

- Refactoring the Part 1 `Listening.tsx` component onto the shared audio hook is included as an explicit unit (U2) but is regression-sensitive; if it proves risky it can ship after Parts 2-4 without blocking them.
- Raising `ELEVENLABS_TTS_MAX_CHARS` only if a real generated monologue exceeds the current 6000-char cap in practice (implementation-time check — see Risks).

### Outside this product's identity (non-goals)

- **Per-exam-level listening variants** (e.g., C1/C2 Part 4 dual-task matching, KET/PET 5-part listening structures). The dossier (§10) notes real papers differ in part count and task type per level; building authentic per-level listening is a separate, much larger effort. This plan applies the B2 shape across all exams, exactly as Part 1 does today.
- A continuous single-clip player. Audio reuses the existing **per-line sequential** player (one cached clip per transcript line, played in order). The transcript stays visible alongside, degrading to transcript-only on any synthesis failure.
- Any new audio storage column on `history` (audio lives in the `listening-audio` bucket, keyed by content hash — a standing rule in `CLAUDE.md`).
- Speaking part. Out of scope.

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | A user can generate and complete a `listening_part2` sentence-completion exercise: a single monologue with audio, and 10 on-screen sentences each missing a word/phrase heard in the recording. |
| R2 | A user can generate and complete a `listening_part3` multiple-matching exercise: five short monologues (distinct speakers/voices) each matched to one of eight statement options (three unused distractors). |
| R3 | A user can generate and complete a `listening_part4` multiple-choice exercise: one interview/discussion with seven 3-option questions. |
| R4 | All three parts synthesize and play audio through the existing ElevenLabs → Storage-cache → CDN path, with British voices baked per speaker at generation time, and degrade gracefully to transcript-only on failure. |
| R5 | Scoring, the mistake hub, history detail pages, and the dashboard summary work for all three parts with no special-casing beyond the standard per-type wiring. Part 2 gaps accept examiner-equivalent alternative answers via the existing AI check; Parts 3 and 4 use exact match. |
| R6 | Question numbering continues unbroken: Part 2 = 64-73, Part 3 = 74-78, Part 4 = 79-85. |
| R7 | The three new part values are accepted by the `history.part` check constraint. |
| R8 | The practice selector lists all three new parts under the Listening group, and each is reachable end-to-end (`/practice/{exam}/{listening_partN}`). |

---

## Key Technical Decisions

**KTD1 — B2 shape across all exams, not per-level variants.** Part 1 already applies the B2 First listening shape to every exam code, varying only topic/difficulty calibration. Parts 2-4 follow the same approach: a fixed task shape per part, with `calibration(exam)` in `prompts.ts` adjusting level. Per-level structural authenticity is an explicit non-goal (see Scope Boundaries). Rationale: consistency with the shipped Part 1, and the dossier flags per-level listening as a separate large effort.

**KTD2 — Exact Cambridge item counts.** Part 2 = 10 gaps (`gap1`-`gap10`), Part 3 = 5 prompts / 8 options, Part 4 = 7 questions (`q1`-`q7`). Rationale: authenticity is the project's stated value (jury evaluation), and the keys round-trip cleanly through scoring/mistake-log/render.

**KTD3 — Reuse the per-line sequential player.** Each transcript line becomes one cached audio clip keyed by content hash; the player chains them via `onEnded`. A long Part 2/4 monologue is simply more lines. Rationale: zero new playback code, reuses the autoplay-gesture fix and the content-addressed cache; a continuous single clip would break the cache granularity and re-introduce the gesture/CSP risks already solved.

**KTD4 — One generalized audio warm path.** Replace the Part-1-specific `ensureListeningAudioAction` body with a shared `collectListeningAudioJobs(exercise)` that switches on listening type and returns a flat `{ lineKey, text, voiceId }[]`. A pure key-builder module (`audioKeys.ts`) is shared by the server action and the client components so line keys round-trip. Rationale: the "altitude"-correct fix — generalize the mechanism once rather than fork the action three times.

**KTD5 — Part 2 separates the spoken monologue from the on-screen sentences.** The exercise carries both the monologue (`speaker` + `lines[]`, used for audio + transcript) and a separate `sentences[]` array of 10 gapped notes (`textBefore` / `textAfter` / `answer`), where each answer appears verbatim in the monologue. The candidate hears the monologue and fills the on-screen sentences. Rationale: this mirrors the real task (sentence completion is a notes-style summary, not gaps inside the transcript) and keeps the gap keys (`gap1`-`gap10`) independent of transcript wording for clean scoring.

**KTD6 — Part 2 scoring = exact match + AI alternative check; Parts 3 & 4 = exact match.** Part 2 extends `collectVerifyItems` (like open cloze) so examiner-equivalent answers are accepted; Parts 3/4 are pure exact-match in `scoreExercise` (like `reading_part7` and `listening_part1`). Rationale: sentence-completion answers have spelling/article tolerance; matching and MC do not.

**KTD7 — One migration adds all three part values up front.** A single `0014` migration extends `history_part_check` to include all three new parts. A constraint value with no UI yet is harmless, and it unblocks shipping the parts in any order. Rationale: simpler than three migrations; avoids a migration becoming a per-part dependency.

---

## High-Level Technical Design

### Per-part data shapes (Zod, conceptual)

```
listening_part2 (sentence completion)
  exam, title, topic
  speaker:   { id, role, voiceId? }            // single monologue speaker
  lines:     [{ speakerId, text }]             // the spoken monologue (audio + transcript)
  sentences: [{ id: "gap1".."gap10",           // 10 on-screen gapped notes
               textBefore, textAfter, answer }] // answer appears verbatim in lines[]

listening_part3 (multiple matching)
  exam, title, topic
  options:  [ "A".."H" statements ]            // exactly 8
  extracts: [{ id, speaker{id,role,voiceId?},  // exactly 5 short monologues
               lines:[{speakerId,text}],
               correctOption }]                 // index/id into options

listening_part4 (multiple choice over interview)
  exam, title, topic
  speakers:  [{ id, role, voiceId? }]          // 2 (interviewer + guest)
  lines:     [{ speakerId, text }]             // the interview (audio + transcript)
  questions: [{ id: "q1".."q7",                // exactly 7
               question, options:[3], correctAnswer }]
```

### Shared audio flow (all four listening parts)

```mermaid
flowchart TD
  Comp["Listening component (mounts)"] -->|ensureListeningAudioAction(exercise)| Act["src/actions/listening.ts"]
  Act --> Val["exerciseSchema.parse + isListeningType guard"]
  Val --> Jobs["collectListeningAudioJobs(exercise)\nswitch by type -> {lineKey,text,voiceId}[]"]
  Jobs --> Cache["getOrCreateAudioUrl (per job, concurrency=2)"]
  Cache -->|hit| CDN[("listening-audio bucket / CDN URL")]
  Cache -->|miss| EL["ElevenLabs synth -> upload -> URL"]
  EL --> CDN
  Act -->|urls: Record<lineKey,url>| Comp
  Comp --> Player["SequencePlayer: play clip per lineKey via onEnded"]
  subgraph keys ["audioKeys.ts (pure, shared)"]
    K["lineKey(exercise, ...) — identical scheme on server + client"]
  end
  Jobs -.uses.-> K
  Player -.uses.-> K
```

The line-key scheme must be identical on the server (job builder) and client (player lookup). Putting it in a pure `audioKeys.ts` (no `server-only` imports) lets both import it — this is the round-trip-key rule from `CLAUDE.md` applied to audio.

### Voice assignment per part

`assignBritishVoices(extracts)` already takes `{ speakers }[]` and bakes a distinct `voiceId` per speaker. Each part adapts to that input:

- Part 2: wrap the single monologue as a one-element array → one voice.
- Part 3: pass the five extracts → five distinct (gender-varied) voices.
- Part 4: wrap the single interview (2 speakers) as a one-element array → two distinct voices.

`genderBucket` (female-first, word-boundary) already routes `role` strings to the right pool, so the existing fix covers the new parts.

### Question-number registry (after this work)

| Part | Slug | Questions | Count | Marks |
|------|------|-----------|-------|-------|
| Listening 1 | `listening_part1` | 56-63 | 8 | 1 each |
| Listening 2 | `listening_part2` | 64-73 | 10 | 1 each |
| Listening 3 | `listening_part3` | 74-78 | 5 | 1 each |
| Listening 4 | `listening_part4` | 79-85 | 7 | 1 each |

---

## Output Structure

New files created by this plan (existing files modified in place are listed per unit):

```
src/
  lib/listening/
    audioKeys.ts          # pure line-key scheme (shared server+client)        [U1]
    audioJobs.ts          # collectListeningAudioJobs(exercise) switch         [U1]
  components/exercises/
    listeningAudio.tsx    # useListeningAudio hook + SequencePlayer (client)   [U2]
    ListeningSentenceCompletion.tsx   # Part 2 renderer                        [U4]
    ListeningMultipleMatching.tsx     # Part 3 renderer                        [U5]
    ListeningInterview.tsx            # Part 4 renderer                        [U6]
supabase/migrations/
  0014_listening_parts_234.sql        # history_part_check += parts 2/3/4      [U3]
```

> The per-unit **Files** sections are authoritative; the implementer may adjust names/locations if a better layout appears.

---

## Implementation Units

> **Testing note:** the repo has **no test runner configured** (`CLAUDE.md` Tech stack). "Test scenarios" below are therefore **manual verification scenarios** run against a dev/preview build. The canonical post-change check for this repo is the Vercel preview deployment (`CLAUDE.md` "After every change, push to Vercel"). Each feature unit lists concrete manual checks; the standing build gate is `npx tsc --noEmit` then `npm run build`.

### Phase A — Shared foundation

#### U1. Generalize the audio warm action to any listening type

- **Goal:** Replace the Part-1-specific job building in `ensureListeningAudioAction` with a shared, type-switched collector plus a pure line-key module, so Parts 2-4 plug in without forking the action.
- **Requirements:** R4 (and prerequisite for R1-R3).
- **Dependencies:** none.
- **Files:**
  - Create `src/lib/listening/audioKeys.ts` — pure `lineKey(...)` helpers (no `server-only`).
  - Create `src/lib/listening/audioJobs.ts` — `collectListeningAudioJobs(exercise): { lineKey, text, voiceId }[]` switching on `exercise.type` (case `listening_part1` migrated from the current inline logic; cases for 2/3/4 added by U4-U6).
  - Modify `src/actions/listening.ts` — validate input with `exerciseSchema` (full union), guard `type.startsWith("listening_")`, build jobs via `collectListeningAudioJobs`, keep the existing auth → quota → char-cap → `runWithConcurrency` flow and `{ ok, urls } | { ok:false, reason }` contract.
- **Approach:** Keep the char-cap computed over the flattened job texts (works for any part). Keep `CONCURRENCY` (env-configurable, default 2). The collector resolves each speaker's voice as `("voiceId" in speaker && speaker.voiceId) || voiceForSpeaker(...)`, preserving the legacy fallback. The line-key scheme stays stable per part (Part 1 keeps `${extractId}:${i}`; the new parts get their own prefixes, defined in `audioKeys.ts`).
- **Patterns to follow:** the existing `jobs`/`runWithConcurrency`/`urls` block in `src/actions/listening.ts`; the voice-resolution expression already there.
- **Test scenarios (manual):**
  - Generate an existing `listening_part1` exercise → audio still warms and plays (no regression).
  - `npx tsc --noEmit` passes with the action typed against the union.
  - Unauthorized / over-cap / invalid input still return the existing `{ ok:false, reason }` shapes.
- **Verification:** Part 1 audio behaves identically; the action no longer references `listeningPart1Zod` directly but the union.

#### U2. Shared React audio hook + sequence player

- **Goal:** Extract the warm-on-mount logic and the per-line `ExtractPlayer` from `Listening.tsx` into a reusable hook + component the new parts can drop in.
- **Requirements:** R4 (prerequisite for R1-R3).
- **Dependencies:** U1.
- **Files:**
  - Create `src/components/exercises/listeningAudio.tsx` (client) — `useListeningAudio(exercise)` returning `{ status: "warming"|"ready"|"failed", urls }`, and `<SequencePlayer lineKeys={string[]} urls={Record<string,string>} />` containing the gesture-safe `play()`-in-click-handler logic and `onEnded` chaining from `Listening.tsx`.
  - Modify `src/components/exercises/Listening.tsx` — consume the shared hook + player (behaviour-preserving refactor). **Regression-sensitive; see Scope Boundaries — may ship after U4-U6 if risky.**
- **Approach:** Preserve the exact autoplay fix (`audio.play()` called synchronously in the click handler, never in a `useEffect`) and the stop/cleanup (`pause(); removeAttribute("src"); load()`). `SequencePlayer` takes an ordered list of line keys so each part supplies its own (Part 1: one player per extract; Part 2/4: one player over the whole monologue; Part 3: one player per extract).
- **Patterns to follow:** the current `ExtractPlayer` and the warm `useEffect` in `Listening.tsx`; keep the `playLine`/`indexRef`/`handleEnded` design verbatim.
- **Test scenarios (manual):**
  - Part 1: Play plays line-by-line; Stop halts; status shows "Preparing audio…" then the player; failure shows "Audio unavailable — read the transcripts below."
  - Clicking Play triggers playback on first click (gesture preserved — no silent `NotAllowedError`).
- **Verification:** Part 1 plays exactly as before the refactor.

#### U3. Migration — accept the three new part values

- **Goal:** Allow `history.part` to store `listening_part2/3/4`.
- **Requirements:** R7.
- **Dependencies:** none.
- **Files:** Create `supabase/migrations/0014_listening_parts_234.sql`.
- **Approach:** Mirror `0012_listening_part1.sql`: drop + re-add `history_part_check` with the full part list including the three new values, then `notify pgrst, 'reload schema';`. Apply to the live DB (Supabase MCP `apply_migration`) — local migration files are not auto-applied (`CLAUDE.md` lesson: verify with `list_migrations`).
- **Patterns to follow:** `supabase/migrations/0012_listening_part1.sql`.
- **Test scenario (manual):** After applying, inserting a `history` row with `part='listening_part2'` succeeds; an invalid part still rejects.
- **Verification:** `list_migrations` shows 0014 applied; a Part 2 submit persists.
- **Execution note:** none. Pure DDL.

### Phase B — Part 2 (sentence completion)

#### U4. listening_part2 — sentence completion vertical slice

- **Goal:** Full `listening_part2` type: generation, audio, render, scoring (with AI alt-check), mistake-hub, numbering, selector.
- **Requirements:** R1, R4, R5, R6, R8.
- **Dependencies:** U1, U2, U3.
- **Files:**
  - `src/lib/exercises/types.ts` — add `listening_part2` to `partSchema`; add `listeningPart2Zod` (monologue `speaker`, `lines`, `sentences[10]` with `gap1`-`gap10`); add to `exerciseSchema` union.
  - `src/lib/gemini/schemas.ts` — add `listeningPart2Schema` and register in `schemaByPart`.
  - `src/lib/gemini/prompts.ts` — add `listening_part2` to `exerciseTypeByPart` and a `partInstructions` branch (one ~3-4 min monologue ≈ 500-600 words; 10 sentence-completion notes whose answers are 1-3 words appearing verbatim in the monologue; no stage directions; no speaker labels in line text; plain spoken sentences).
  - `src/lib/listening/generate.ts` — add a `generateListeningPart2` path (raw-Zod + tolerant normalize like Part 1) and bake voice via `assignBritishVoices` (single-element wrap); OR branch inside a generalized `generateListening(part, …)`.
  - `src/actions/practice.ts` — extend the listening branch (`part.startsWith("listening_part")`) to route Part 2; add `listening_part2` to `partMap`.
  - `src/lib/listening/audioJobs.ts` — add the `listening_part2` case (monologue `lines` → `lineKey`s).
  - `src/lib/exercises/validators.ts` — add `listening_part2` case to `scoreExercise` (10 gaps, `norm()` exact match like open cloze).
  - `src/lib/exercises/aiCheck.ts` — add `listening_part2` case to `collectVerifyItems` (gap context = the sentence + "heard in a recording"); the existing examiner prompt covers it.
  - `src/lib/exercises/itemDetails.ts` — add `listening_part2` to `itemKeysForExercise` (`gap1`-`gap10`), `describeExerciseItem` (prompt = the gapped sentence, correct = answer), `PART_NAMES`, `PART_RANGE` (64), `formatPartLabel`.
  - `src/lib/exercises/questionNumbers.ts` — add `listening_part2` to `PART_QUESTION_RANGE` (64-73) and `PART_INSTRUCTIONS`.
  - Create `src/components/exercises/ListeningSentenceCompletion.tsx` implementing `ExerciseProps`; register in `src/components/ExerciseRenderer.tsx`.
  - `src/components/PracticeSelectorForm.tsx` — add a Listening Part 2 row to `PART_OPTIONS`.
- **Approach:** Component shows the shared player over the whole monologue + the visible transcript, then the 10 sentences each rendered as `textBefore [input] textAfter`. Active mode = text inputs; review mode = correct/incorrect styling + per-gap "Try again" using the existing `onRetry`. Gap keys `gap1`-`gap10` round-trip through scoring, mistake-log, and render (the same-key rule). Generation max-tokens may need raising above Part 1's 12000 for the longer transcript — confirm at implementation.
- **Patterns to follow:** `OpenCloze.tsx` (text-input gap rendering + retry), `Listening.tsx` (audio + review/retry flow), the open-cloze cases in `validators.ts` / `aiCheck.ts` / `itemDetails.ts`.
- **Test scenarios (manual):**
  - Generate FCE Part 2 → 10 sentences, a playable monologue, each answer word present in the transcript.
  - Submit with all-correct → 10/10; submit with a near-miss (e.g., article/spelling variant) → AI check accepts examiner-equivalent answers.
  - A wrong gap appears in the mistake hub with the right sentence prompt and correct answer; "Try again" works on the history detail page.
  - Audio fails (simulate) → transcript-only fallback; sentences still answerable.
  - Question numbers render 64-73.
- **Verification:** End-to-end `/practice/FCE/listening_part2` generate → submit → history detail → mistake drill all function; `npm run build` passes.

### Phase C — Part 3 (multiple matching)

#### U5. listening_part3 — multiple matching vertical slice

- **Goal:** Full `listening_part3` type: five monologues matched to eight options, with audio, scoring (exact match), and full wiring.
- **Requirements:** R2, R4, R5, R6, R8.
- **Dependencies:** U1, U2, U3.
- **Files:** same 11 touchpoints as U4, for `listening_part3`:
  - `types.ts` (partSchema + `listeningPart3Zod`: `options[8]`, `extracts[5]` each `{ id, speaker, lines, correctOption }` + union), `schemas.ts` (`listeningPart3Schema`, `schemaByPart`), `prompts.ts` (`exerciseTypeByPart` + instructions: 5 themed monologues on one theme, 8 statement options of which exactly 5 are used and 3 are distractors, ~20-30s each), `listening/generate.ts` (Part 3 path + `assignBritishVoices` over the 5 extracts for varied voices), `actions/practice.ts` (routing + `partMap`), `audioJobs.ts` (Part 3 case), `validators.ts` (5 `prompt`/`speaker` keys, exact match to `correctOption`), `itemDetails.ts` (keys `prompt1`-`prompt5`, describe = the speaker's role + options list, `PART_NAMES`, `PART_RANGE`=74, `formatPartLabel`), `questionNumbers.ts` (74-78 + instructions), new `src/components/exercises/ListeningMultipleMatching.tsx` + `ExerciseRenderer.tsx`, `PracticeSelectorForm.tsx` row.
- **Approach:** Component renders the eight options (A-H) once, then five speaker cards each with a player + transcript + a select/radio set of the eight options (option may be chosen once — but follow `reading_part7` UX; Cambridge Part 3 options are used at most once, so a single-select-per-speaker with no reuse enforcement is acceptable for MVP). Keys `prompt1`-`prompt5`; exact-match scoring like `reading_part7`. `correctOption` stored as the option id/letter to match the user's selection.
- **Patterns to follow:** `MultipleMatching.tsx` and the `reading_part7` cases in `validators.ts` / `itemDetails.ts`; `Listening.tsx` for the per-extract player.
- **Test scenarios (manual):**
  - Generate FCE Part 3 → 8 options, 5 speakers, each with playable audio; exactly 5 options are correct answers and 3 are never correct.
  - Submit correct mapping → 5/5; wrong mapping → mistake hub shows the speaker prompt + correct option.
  - Question numbers render 74-78; audio failure → transcript-only.
- **Verification:** End-to-end `/practice/FCE/listening_part3` works; `npm run build` passes.

### Phase D — Part 4 (multiple choice over an interview)

#### U6. listening_part4 — interview multiple choice vertical slice

- **Goal:** Full `listening_part4` type: one interview (2 speakers) with seven 3-option MC questions, audio, exact-match scoring, full wiring.
- **Requirements:** R3, R4, R5, R6, R8.
- **Dependencies:** U1, U2, U3.
- **Files:** same 11 touchpoints, for `listening_part4`:
  - `types.ts` (partSchema + `listeningPart4Zod`: `speakers[2]`, `lines[]`, `questions[7]` each `{ id, question, options[3], correctAnswer }` + union), `schemas.ts` (`listeningPart4Schema`, `schemaByPart`), `prompts.ts` (`exerciseTypeByPart` + instructions: one ~3-4 min interview/discussion between an interviewer and a guest; 7 questions testing opinion/attitude/detail/gist; 3 plausible options each, one correct; no letter labels in option text), `listening/generate.ts` (Part 4 path + `assignBritishVoices` single-element wrap → 2 voices), `actions/practice.ts` (routing + `partMap`), `audioJobs.ts` (Part 4 case over `lines`), `validators.ts` (7 `q` keys, exact match like `listening_part1`/`reading_part5`), `itemDetails.ts` (keys `q1`-`q7`, describe = question + options, `PART_NAMES`, `PART_RANGE`=79, `formatPartLabel`), `questionNumbers.ts` (79-85 + instructions), new `src/components/exercises/ListeningInterview.tsx` + `ExerciseRenderer.tsx`, `PracticeSelectorForm.tsx` row.
- **Approach:** Component renders the shared player over the whole interview + visible transcript, then 7 question cards each with three radio options (A/B/C). Exact-match scoring keyed `q1`-`q7`, mirroring `ReadingMultipleChoice.tsx` / `listening_part1`. Two distinct baked voices for interviewer and guest.
- **Patterns to follow:** `ReadingMultipleChoice.tsx` (multi-question MC) and the `Listening.tsx` audio + review flow; the `reading_part5` / `listening_part1` cases across scoring and item-detail files.
- **Test scenarios (manual):**
  - Generate FCE Part 4 → one interview with two voices, 7 questions of 3 options each.
  - Submit correct → 7/7; wrong question → mistake hub shows the question + correct option; "Try again" works.
  - Question numbers render 79-85; audio failure → transcript-only.
- **Verification:** End-to-end `/practice/FCE/listening_part4` works; `npm run build` passes.

---

## System-Wide Impact

- **`exerciseSchema` discriminated union** grows by three members — every exhaustive `switch (exercise.type)` must add cases. The known set: `validators.ts`, `itemDetails.ts` (×2 functions), `aiCheck.ts` (Part 2 only), `ExerciseRenderer.tsx`, `actions/practice.ts` `partMap`, plus the new `audioJobs.ts`. TypeScript's exhaustiveness on discriminated unions will flag any missed switch at `npx tsc --noEmit` — use the build as the completeness check.
- **`PartId` union** (`partSchema`) grows by three — `PART_QUESTION_RANGE`, `PART_INSTRUCTIONS`, `exerciseTypeByPart`, and `schemaByPart` are `Record<PartId, …>` / keyed maps and will fail to typecheck until all three keys are added. This is a feature: the compiler enforces the 11-step completeness.
- **Mistake hub / history / dashboard** consume `describeExerciseItem` + `itemKeysForExercise` + `PART_NAMES` generically, so once those have the new cases the hub, history detail (`/dashboard/history/[id]`), and dashboard summary work with no further change.
- **Audio cost** — three more parts means more first-time ElevenLabs synthesis, but the content-addressed cache means each unique line is synthesized once globally. Free-tier concurrency (2) and retry/backoff already handle cold synthesis.
- **No CSP, no env, no `history` schema change** beyond the one check-constraint migration.

---

## Risks & Mitigation

| Risk | Likelihood | Mitigation |
|------|-----------|------------|
| A long Part 2/4 monologue exceeds `ELEVENLABS_TTS_MAX_CHARS` (6000) → `char_cap` failure → transcript-only. | Medium | Implementation-time: measure a real generated monologue's total chars; if over, raise the env var (user sets it in Vercel) and/or cap monologue length in the prompt (~500-600 words ≈ 3000-3500 chars, comfortably under 6000). Graceful transcript-only fallback already exists. |
| Part 1 component refactor (U2) regresses playback (gesture/autoplay). | Medium | Preserve `play()`-in-click-handler verbatim; verify Part 1 manually before/after; U2 can ship after U4-U6 if needed. |
| Model emits sentence-completion answers that don't appear verbatim in the monologue (Part 2). | Medium | Prompt requires answers appear verbatim; tolerant normalize + the existing two-attempt retry; AI alt-check accepts examiner-equivalent answers so minor mismatches still score. |
| Generation token budget too low for the longer transcripts → truncated JSON → validation fail. | Medium | Raise `maxTokens` above Part 1's 12000 for Parts 2-4; two-attempt retry already in `generateListening`. |
| Migration files exist locally but aren't applied to the live DB (recurring lesson). | High | Apply 0014 via Supabase MCP `apply_migration` and confirm with `list_migrations` before testing submits. |

---

## Dependencies / Sequencing

```
U1 (audio action) ─┐
U2 (audio hook) ───┼─→ U4 (Part 2)
U3 (migration) ────┤    U5 (Part 3)   ← U4/U5/U6 independent of each other
                   └─→ U6 (Part 4)
```

U1, U2, U3 first (shared foundation). Then U4, U5, U6 in any order — each is an independently shippable vertical slice. Recommended ship order: U4 → U5 → U6 (Part 2 exercises the AI-alt-check path and the shared player over a long monologue first, surfacing the char-cap/token risks early).

---

## Deferred to Implementation (execution-time unknowns)

- Exact `maxTokens` per part (depends on observed transcript lengths).
- Whether `generateListening` becomes one `generate(part, …)` function with internal branches or three sibling functions — decide when touching `listening/generate.ts` (prefer one parameterized function to avoid duplication, but keep per-part normalize separate).
- Exact line-key prefixes in `audioKeys.ts` (any stable scheme works as long as server and client agree).
- Whether Part 3 enforces "each option used at most once" in the UI or leaves it to scoring (MVP: leave to scoring).
- Final voice count/variety tuning for Part 3's five speakers (uses the existing shuffle/cursor logic).

---

## Sources & Research

- `docs/research/cambridge-format-dossier.md` §4 (B2 First Listening structure), §10 (mapping to nexus-work).
- `CLAUDE.md` — "Adding a new exercise type" (11-step guide), the Listening/ElevenLabs lessons, and the same-key round-trip + audio rules.
- Existing Part 1 implementation across `src/lib/listening/*`, `src/actions/listening.ts`, `src/components/exercises/Listening.tsx`.
