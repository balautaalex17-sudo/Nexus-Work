---
title: "feat: Phase 4 — Speaking & pronunciation depth"
type: feat
status: completed
date: 2026-06-21
origin: docs/roadmap.md (Phase 4)
---

# feat: Phase 4 — Speaking & pronunciation depth

## Summary

Go deep on the hardest skill. One new integration — **Azure Pronunciation Assessment**, on the
same Speech key/region and the same per-turn audio clips already persisted — unlocks the whole
cluster: a per-word/phoneme pronunciation heatmap (tap a word to hear the model), fluency & pacing
metrics (WPM, pause ratio, filler rate) that fall out of the same detailed response for free, a
word-stress micro-drill, a shadowing loop (hear → record → compare), and an end-to-end interview
that chains the existing Speaking Parts 1-4 with an annotated transcript and per-criterion scores.

The risk-killer is the documented one: the browser records `webm/opus` and Azure assessment may
reject it. Every assessment-dependent feature **degrades gracefully** — grading already falls back
to the OpenRouter Gemini-audio pronunciation band, so the score never breaks; only the heatmap goes
quiet on rejection.

---

## Problem Frame

The speaking simulator already runs Parts 1-4: it records the candidate over a continuous open mic
(VAD), persists each turn's clip to the private `speaking-recordings` bucket, transcribes via Azure
short-audio STT ([src/lib/azure/stt.ts](src/lib/azure/stt.ts)), and grades four Cambridge bands —
three from the transcript and Pronunciation from the audio via an OpenRouter Gemini-audio pass
([src/lib/speaking/grade.ts](src/lib/speaking/grade.ts), `gradeSpeakingAction` in
[src/actions/speaking.ts](src/actions/speaking.ts)). What it can't do: tell the learner *which
words/sounds* were mispronounced, how fluent their pacing was, or let them drill stress and shadow a
model. Azure Pronunciation Assessment returns exactly that per-word/phoneme detail — and it runs on
the same endpoint, key, and clips already in hand.

---

## What already exists (reused, not rebuilt)

| Capability | Existing seam | Phase 4 use |
|---|---|---|
| Candidate audio per turn | persisted to private `speaking-recordings` bucket; `audioPaths` passed to grading ([speaking.ts](src/actions/speaking.ts)) | Source clips for assessment |
| Azure short-audio STT | [src/lib/azure/stt.ts](src/lib/azure/stt.ts) (`AZURE_SPEECH_KEY`/`REGION`, `cognitiveservices/v1`) | Same endpoint + assessment header |
| Speaking grader | `gradeSpeaking`/`gradePronunciation` ([grade.ts](src/lib/speaking/grade.ts)) | Assessment runs alongside; Gemini band stays the fallback |
| Feedback shape | `speakingFeedbackSchema` (defaulted Zod) ([grade.ts](src/lib/speaking/grade.ts)) | Extend with heatmap + fluency, defaulted (no migration) |
| TTS | `synthesizeSpeech` + `mediaCache` ([src/lib/speaking/mediaCache.ts](src/lib/speaking/mediaCache.ts)) | "Tap a word to hear the model"; shadowing model audio |
| VAD recorder | [src/lib/speaking/voiceActivity.ts](src/lib/speaking/voiceActivity.ts) + [Speaking.tsx](src/components/exercises/Speaking.tsx) | Word-stress + shadowing recording |
| Speaking turn flow | `speakingTurnAction`/`speakingOpeningAction` ([speaking.ts](src/actions/speaking.ts)) | Chained for the full interview |
| Review page | [src/app/(app)/dashboard/speaking/[id]/page.tsx](<src/app/(app)/dashboard/speaking/[id]/page.tsx>) | Hosts the heatmap + fluency panels |

---

## Key Technical Decisions

1. **Pronunciation assessment = the existing STT call + two extras.** POST the clip to the same
   `…/cognitiveservices/v1` endpoint with `?format=detailed` and a `Pronunciation-Assessment`
   header (base64-encoded JSON config: `GradingSystem: HundredMark`, `Granularity: Phoneme`,
   `Dimension: Comprehensive`). The response's `NBest[0]` carries overall accuracy/fluency/
   completeness/pronunciation scores plus `Words[]` with per-word accuracy, error type, phonemes,
   and **offsets/durations** (the timestamps fluency needs). Same key/region — no new secret.

2. **Reference text by context.** Scripted drills pass a real reference: shadowing → the model
   answer; word-stress → the target word. Open Part 1-4 answers have no script, so assessment uses
   the recognized transcript as a self-reference with miscue off — yielding per-word pronunciation
   scores without penalising word choice.

3. **Graceful degrade is mandatory (risk-killer).** Assessment is attempted on the recorded
   `webm/opus` as-is. On any non-2xx / format rejection / empty result, `assessPronunciation`
   returns `null`; grading keeps the existing Gemini-audio Pronunciation band and the heatmap/
   fluency panels simply don't render. The score is never blocked. **Fallback if webm proves
   unsupported at runtime:** a client-side WAV (16 kHz mono PCM) re-encode of the clip before
   upload — noted, not built up front.

4. **No migration.** Heatmap + fluency extend `speakingFeedbackSchema` as **defaulted** optional
   fields (same pattern as Phase 1's `WritingFeedback` extension), so old JSONB feedback rows still
   parse; the existing storage column already holds the JSONB. Drills and the interview reuse the
   existing speaking attempt storage; no new table.

5. **Assessment runs in parallel with the existing passes** in `gradeSpeakingAction`, so grading
   wall-time stays max(transcript, gemini-pron, azure-assess), not the sum (same concurrency posture
   as the Phase-1 grading fix). Azure F0 is the free tier — keep per-grade assessment calls bounded
   (sample turns, as the Gemini pass already does).

---

## High-Level Technical Design

One assessment seam feeds every surface; the open-answer path degrades, the scripted drills compare
against a reference.

```mermaid
flowchart TD
  CLIP[(per-turn webm clip<br/>speaking-recordings bucket)] --> ASSESS[assessPronunciation<br/>STT endpoint + Pronunciation-Assessment header]
  ASSESS -->|ok| DETAIL[per-word accuracy + phonemes + offsets]
  ASSESS -->|reject / null| DEGRADE[no heatmap; keep Gemini pron band]

  DETAIL --> HEAT[Heatmap UI - colour per word]
  DETAIL --> FLU[fluency.ts: WPM, pause ratio, fillers]
  HEAT -. tap word .-> TTS[synthesizeSpeech - hear the model]

  REF[reference text] --> ASSESS
  MODEL[TTS model answer] --> SHADOW[Shadowing: record vs model]
  WORD[target stress word] --> STRESS[Word-stress drill: syllable score]
  SHADOW --> ASSESS
  STRESS --> ASSESS

  TURNS[Speaking Parts 1-4 turns] --> INTERVIEW[Full interview: chained sitting]
  INTERVIEW --> GRADE[aggregate transcript + per-criterion scores]
```

The grader composes assessment into the speaking feedback JSONB; the review page reads the heatmap
and fluency off that. The two drills and the interview are new flows that reuse the recorder, TTS,
and the same `assessPronunciation` seam.

---

## Scope Boundaries

### In scope (all 5 roadmap items)
- Per-word/phoneme pronunciation heatmap with tap-to-hear-model.
- Fluency & pacing metrics (WPM, pause ratio, filler rate) from the detailed timestamps.
- Word-stress & intonation micro-drill (curated commonly-mis-stressed words).
- Shadowing loop (hear model → record → compare scores).
- End-to-end interview simulation chaining Parts 1-4 with annotated transcript + per-criterion scores.

### Deferred to Follow-Up Work
- **Client-side WAV re-encode** — only if runtime proves webm/opus unsupported by Azure assessment.
- **Intonation contour graph** (pitch curve over time) — beyond the per-word stress score.

### Out of scope (non-goals)
- New STT/TTS providers or a new speaking pipeline.
- Changing the four Cambridge bands or the existing transcript-based grading.
- Real-time (mid-utterance) assessment — assessment is post-turn, like grading today.

---

## Implementation Units

### U1. Azure Pronunciation Assessment client

**Goal:** A server-side `assessPronunciation` that returns per-word/phoneme scores + timestamps, or
`null` on any failure.

**Dependencies:** none.

**Files:**
- `src/lib/azure/pronunciation.ts` (create)

**Approach:** Mirror [stt.ts](src/lib/azure/stt.ts) (same auth, endpoint, retry/backoff, `toBlob`
normalisation). Add `?format=detailed` and a `Pronunciation-Assessment` header built from a JSON
config (reference text optional). Parse `NBest[0]`: overall `{ AccuracyScore, FluencyScore,
CompletenessScore, PronScore }` and `Words[]` `{ Word, PronunciationAssessment.AccuracyScore,
ErrorType, Offset, Duration, Phonemes[] }`. Return a typed result; return `null` on non-2xx,
`RecognitionStatus !== "Success"`, or parse failure (never throw to the caller).

**Patterns to follow:** [src/lib/azure/stt.ts](src/lib/azure/stt.ts) auth + retry; the `null`-on-fail
posture of [src/lib/exercises/aiCheck.ts](src/lib/exercises/aiCheck.ts).

**Test scenarios (verify):**
- A clear WAV/ogg clip → result with per-word accuracy + at least one phoneme + offsets.
- Unsupported/garbled audio or non-2xx → `null`, no throw.
- Reference text supplied → completeness reflects coverage; omitted → self-reference path returns
  per-word scores without word-choice penalty.

**Verification:** `tsc` green; a manual probe with a sample clip returns word scores on the preview.

---

### U2. Wire assessment into speaking grading + persist

**Goal:** Grading produces a heatmap + fluency alongside the bands, degrading cleanly.

**Dependencies:** U1, U4 (fluency compute).

**Files:**
- `src/lib/speaking/grade.ts` (modify — extend `speakingFeedbackSchema` with defaulted
  `pronunciationDetail?` + `fluency?`)
- `src/actions/speaking.ts` (modify — `gradeSpeakingAction` runs `assessPronunciation` on the sampled
  clips in parallel with the existing passes)

**Approach:** Add defaulted optional fields to the feedback schema (so old rows parse). In
`gradeSpeakingAction`, download the same sampled clips already used for the Gemini pass and run
`assessPronunciation` concurrently (`Promise.all`); merge per-word detail + computed fluency into the
stored feedback. When assessment is `null`, keep `pronunciationAvailable` semantics as today and omit
the detail/fluency. Optionally derive the Pronunciation band from Azure's `PronScore` when present,
else keep the Gemini band.

**Patterns to follow:** the parallel-pass grading in [grade.ts](src/lib/speaking/grade.ts) (Phase-1
concurrency fix); defaulted-schema extension from
[src/lib/exercises/aiWritingFeedback.ts](src/lib/exercises/aiWritingFeedback.ts).

**Test scenarios (verify):**
- Assessment ok → feedback carries per-word detail + fluency; old attempts (no detail) still render.
- Assessment `null` → bands still computed, no detail, no crash.
- Grading wall-time ≈ max of the passes, not the sum.

**Verification:** build green; a graded speaking attempt shows pronunciation detail on the preview.

---

### U3. Pronunciation heatmap UI (tap to hear model)

**Goal:** Show colour-coded per-word accuracy in the speaking review; tap a word to hear it.

**Dependencies:** U2.

**Files:**
- `src/components/speaking/PronunciationHeatmap.tsx` (create)
- `src/app/(app)/dashboard/speaking/[id]/page.tsx` (modify — render the heatmap when detail exists)
- `src/actions/speaking.ts` (modify — a small `speakWordAction(word)` returning a cached TTS URL, or
  reuse the examiner-audio TTS path)

**Approach:** Render each word as a chip tinted by accuracy (green→amber→red), error type as a small
note (mispronunciation / omission / insertion). Tapping a word plays its model pronunciation via the
existing TTS + `mediaCache` (content-hash cached). Renders nothing when no detail (degrade).

**Patterns to follow:** the inline review styling on
[dashboard/speaking/[id]/page.tsx](<src/app/(app)/dashboard/speaking/[id]/page.tsx>); `synthesizeSpeech`
+ cache in [mediaCache.ts](src/lib/speaking/mediaCache.ts); the play-in-gesture rule from the
listening player.

**Test scenarios (verify):**
- Words tint by score; a low word reads red with its error type.
- Tap a word → model audio plays (gesture-activated).
- No detail → panel absent, page still renders.

**Verification:** build green; visual check on a graded attempt.

---

### U4. Fluency & pacing metrics

**Goal:** WPM, pause ratio, and filler rate from the assessment timestamps — no extra API.

**Dependencies:** U1 (timestamps).

**Files:**
- `src/lib/speaking/fluency.ts` (create — pure compute)
- `src/components/speaking/FluencyPanel.tsx` (create)

**Approach:** From `Words[]` offsets/durations: WPM = words / spoken-minutes; pause ratio = summed
inter-word gaps over total span; filler rate = count of a filler list (`um`, `uh`, `er`, `like`, `you
know`) over total words. Pure functions over the word array; the panel shows the three with a short
plain-English read ("a few long pauses"). Surfaced in the speaking review.

**Patterns to follow:** pure-compute + readout style of
[src/lib/diagnostics/readiness.ts](src/lib/diagnostics/readiness.ts).

**Test scenarios (verify):**
- Known word array with gaps → expected WPM, pause ratio, filler count.
- Empty/one-word input → zeroed metrics, no divide-by-zero.
- Fillers detected case-insensitively.

**Verification:** `tsc` green; values cross-checked against a hand calc.

---

### U5. Word-stress & intonation micro-drill

**Goal:** Drill commonly mis-stressed exam words, scored by syllable/stress.

**Dependencies:** U1 (assessment with reference word).

**Files:**
- `src/lib/speaking/stressBank.ts` (create — curated words + correct stress)
- `src/actions/speaking.ts` (modify — `assessWordStressAction(word, audio)`)
- `src/app/(app)/practice/speaking-stress/page.tsx` (create)
- `src/components/speaking/StressDrill.tsx` (create — `"use client"`, records one word)

**Approach:** A curated list (e.g. `photograph`/`photography`, `develop`, `comfortable`). The drill
shows a word, records one short utterance (reuse the VAD recorder / a simple record button), and
calls `assessPronunciation` with `ReferenceText = word`, `Granularity: Phoneme`. Score from the
word's phoneme/stress accuracy; highlight the syllable that was off. Audio-free fallback: if
assessment is unavailable, show the correct stress pattern + a "hear it" TTS button only.

**Patterns to follow:** the curated-bank shape of [src/lib/placement/bank.ts](src/lib/placement/bank.ts);
recorder usage in [Speaking.tsx](src/components/exercises/Speaking.tsx).

**Test scenarios (verify):**
- Correct stress on a known word → high score; wrong stress → flagged syllable.
- Assessment unavailable → degrades to "see + hear the pattern", no crash.
- Invalid/over-long word rejected by the action guard.

**Verification:** build green; a stress drill scores a real recording on the preview.

---

### U6. Shadowing loop

**Goal:** Hear a model answer, record yourself, compare scores side by side.

**Dependencies:** U1, U3 (heatmap reuse), U4 (fluency reuse).

**Files:**
- `src/app/(app)/practice/speaking-shadow/page.tsx` (create)
- `src/components/speaking/ShadowingLoop.tsx` (create — `"use client"`)
- `src/lib/speaking/shadowBank.ts` (create — model answers per exam/topic, or reuse exemplars)

**Approach:** Play a model answer via TTS (cached), then record the learner; assess with
`ReferenceText = model answer`. Show the learner's pronunciation/fluency next to the model's target
and a per-word heatmap (reuse U3) of where they diverged. Loopable (try again). Reuses TTS, the VAD
recorder, `assessPronunciation`, and the U3/U4 components.

**Patterns to follow:** TTS playback + record loop in [Speaking.tsx](src/components/exercises/Speaking.tsx);
exemplars in [src/lib/speaking/exemplars.ts](src/lib/speaking/exemplars.ts).

**Test scenarios (verify):**
- Play model → record → side-by-side scores + heatmap render.
- "Try again" re-runs cleanly without leaking the mic stream.
- Assessment unavailable → still plays model + records; comparison shows "scoring unavailable".

**Verification:** build green; a full shadow loop works on the preview mic.

---

### U7. End-to-end interview simulation

**Goal:** Run Speaking Parts 1-4 in sequence as one sitting with an annotated transcript + per-criterion scores.

**Dependencies:** U2 (assessment-enriched grading).

**Files:**
- `src/app/(app)/practice/speaking-interview/page.tsx` (create)
- `src/components/speaking/InterviewSession.tsx` (create — `"use client"`, sequences the parts)
- `src/actions/speaking.ts` (modify — an aggregate grade across the chained parts, or grade per part
  then combine)

**Approach:** Chain the existing per-part speaking flow (`speakingOpeningAction` → `speakingTurnAction`
loop) across Parts 1→2→3→4 in one session, collecting all turns. At the end, produce one annotated
transcript (per-turn notes, reusing the existing turn-feedback) and aggregated per-criterion scores
(average/weight the four bands across parts; include the heatmap/fluency from U2). Stores as a
speaking attempt via the existing path.

**Patterns to follow:** the phase-loop orchestration in [Speaking.tsx](src/components/exercises/Speaking.tsx);
`speakingTurnAction` sequencing in [speaking.ts](src/actions/speaking.ts); the per-turn annotation
render in [dashboard/speaking/[id]/page.tsx](<src/app/(app)/dashboard/speaking/[id]/page.tsx>).

**Test scenarios (verify):**
- Full run through Parts 1-4 produces one transcript + four aggregated bands.
- Mid-interview a degraded turn (STT/assessment fail) still advances; final grade computes.
- A single mic stream spans the whole sitting and is released on exit (no mic-light leak).

**Verification:** build green; an end-to-end interview completes and grades on the preview.

---

## System-Wide Impact

- **Auth/RLS/secrets:** assessment reuses `AZURE_SPEECH_KEY`/`REGION` (no new secret); clips stay in
  the private RLS-scoped `speaking-recordings` bucket; no new policy.
- **Cost/latency:** one extra Azure F0 call per graded turn (sampled, parallel). F0 is free but
  rate-limited — keep the per-grade sample bounded (as the Gemini pass already does).
- **No migration**, no grading-contract change (bands unchanged; detail is additive).
- **Browser:** mic already authorised (`Permissions-Policy: microphone=(self)`); no header change.

---

## Risks & Mitigations

- **webm/opus rejected by Azure assessment (the risk-killer).** Mitigation: `assessPronunciation`
  returns `null` and everything degrades to the existing Gemini band; client-side WAV re-encode is
  the deferred fallback if runtime confirms rejection.
- **Open-answer assessment with no script over-/under-scores.** Mitigation: self-reference with
  miscue off; present pronunciation as guidance, and keep the Cambridge band from the existing pass.
- **F0 rate limits under back-to-back turns.** Mitigation: sample turns for assessment; reuse the
  existing clip sampling; retry/backoff in the client.
- **Interview length / mic-stream lifetime.** Mitigation: one persistent stream with explicit
  teardown (the documented Speaking.tsx cleanup pattern).

---

## Testing note

No test runner (project CLAUDE.md). Verification per unit is `npx tsc --noEmit`, `npm run build`, and
a manual preview mic test. Pure modules (`fluency.ts`, `stressBank.ts`) have input → output cases
enumerated above. The webm-acceptance and mic-comparison checks are **runtime-only** — confirm on the
preview with a real recording (the Azure key must be set in Vercel, already done for the migration).

---

## Sequencing

Phase A: U1 (assessment client) → U4 (fluency compute) → U2 (wire into grading) → U3 (heatmap UI).
Phase B: U5 (word-stress drill) and U6 (shadowing) — both depend only on U1 (+ U3/U4 reuse), can be
parallel. Phase C: U7 (interview) depends on U2. U1 is the keystone; build and runtime-verify it
(webm acceptance) before the rest.
