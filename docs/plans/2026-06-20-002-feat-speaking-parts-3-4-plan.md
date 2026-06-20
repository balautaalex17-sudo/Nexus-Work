---
title: "feat: Speaking simulator — FCE Parts 3 (collaborative, AI peer) & 4 (discussion)"
type: feat
status: active
date: 2026-06-20
depth: standard
---

# feat: Speaking simulator — FCE Parts 3 & 4

## Summary

Extend the existing Speaking simulator (currently **FCE Parts 1 & 2**) with the two remaining FCE Speaking parts:

- **Part 3 — Collaborative task.** The examiner presents a central question plus **five written prompts** (the spider diagram), then the candidate discusses them **with a simulated second candidate (an AI peer)** for ~2 minutes, after which the examiner asks them to **agree a decision** (~1 minute). The AI peer is a new third role in the live loop with its own voice; only the human candidate's turns are graded.
- **Part 4 — Discussion.** The examiner asks broader, more abstract opinion questions related to the Part 3 topic. Mechanically this is the **Part 1 interview loop with deeper questions** — it reuses the existing examiner turn-taking almost verbatim.

Before generation is wired, **one real Cambridge FCE Speaking exemplar per part is sourced via Firecrawl** (the same gold-exemplar approach used for the written/listening parts in the bake-off) and injected into the generation prompt so the generated tasks match the authentic format. This is the **first time the app's own generation prompt carries a one-shot exemplar** (until now exemplars lived only in `active/cambridge-bakeoff/`).

Scope is **FCE only** and **the existing 4-criterion audio grading is reused unchanged**. The genuinely new work is the **AI-peer turn-taking mechanic** for Part 3; everything else follows the documented "add an exercise type" slice.

---

## Problem Frame

The Speaking skill shipped Parts 1 & 2 ([src/components/exercises/Speaking.tsx](src/components/exercises/Speaking.tsx), [src/actions/speaking.ts](src/actions/speaking.ts), [src/lib/speaking/](src/lib/speaking/)) as a continuous open-mic conversation: an AI examiner speaks (Azure TTS), a voice-activity detector segments the candidate's turns, each answer is transcribed (Azure STT) and the examiner reacts, and the completed session is graded on four Cambridge criteria including pronunciation-from-audio. The original plan ([docs/plans/2026-06-19-001-feat-speaking-simulator-plan.md](docs/plans/2026-06-19-001-feat-speaking-simulator-plan.md)) **explicitly deferred Parts 3 & 4** because Part 3 "needs a simulated second candidate."

This plan removes that deferral for FCE. The hard part is Part 3: the real exam is a **two-candidate** collaborative task, but the simulator has one human. We close the gap by having the AI play a peer candidate the human discusses *with* (decision confirmed with the user), which is what makes Interactive Communication assessable. Part 4 is a low-risk reuse of the Part 1 loop.

**In scope:** FCE `speaking_part3` (collaborative task with 5 prompts + AI peer + decision step) and `speaking_part4` (examiner-led discussion); one-shot real-exemplar sourcing + prompt injection for both; reuse of the existing TTS/STT/grading/private-recording infrastructure.

**Out of scope:** other CEFR levels (KET/PET/CAE/CPE speaking — different formats); a 5th "Global Achievement" grading criterion; streaming/barge-in changes to the loop; retrofitting exemplars onto Parts 1 & 2.

---

## Requirements

Traceability IDs (`R<n>`) are referenced by the implementation units.

- **R1** — A candidate can start an FCE Speaking Part 3 or Part 4 session from the practice selector.
- **R2** — Part 3 displays the central question and the five written prompts on screen for the whole task (the candidate must be able to see the prompts while discussing, as in the real exam).
- **R3** — Part 3 runs as a three-role conversation: the **examiner** frames the task and later asks for the decision; an **AI peer** discusses the prompts collaboratively with the candidate; the **candidate** speaks aloud. The peer and examiner have **distinct synthesized voices**.
- **R4** — Part 3 has a two-phase shape: a collaborative discussion phase, then a decision phase the examiner triggers; the session ends after the decision is reached.
- **R5** — Part 4 runs as an examiner-led discussion of broader questions related to the Part 3 topic, reusing the existing reacting-examiner loop.
- **R6** — Generation for both parts is grounded by **one real Cambridge FCE Speaking exemplar per part** injected into the prompt; generated tasks carry no question numbers/labels in JSON strings (the app renders framing).
- **R7** — The completed session is graded on the existing four FCE Speaking criteria; **only the human candidate's contributions are scored** (peer/examiner turns are context, not graded). The attempt persists to `history` and renders at the existing speaking review route.
- **R8** — All new/changed server actions keep the existing auth + AI-quota gates; candidate recordings stay in the private per-user bucket; secrets stay server-side.
- **R9** — Every new external dependency degrades gracefully: TTS failure → show speaker text; STT failure → empty transcript, loop still advances; pronunciation-model failure → grade the other three criteria (existing behavior).
- **R10** — `npx tsc --noEmit` stays green only once every exhaustive `Record<PartId, …>` map and `switch (exercise.type)` handles the two new parts (the compiler is the completeness checker).

---

## Key Technical Decisions

**KTD1 — Part 3 uses a simulated AI peer; Part 4 reuses the examiner loop.** (User-confirmed.) Part 3 introduces a third conversational role, `peer`, generated by the same `chatCompletion` path as the examiner but with a peer persona and a **different Azure voice**. Only the candidate is graded. Rationale: the collaborative task is meaningless without a partner; an examiner-only "solo discussion" would gut Interactive Communication. Part 4 needs no new mechanic — it is the Part 1 loop with deeper question themes.

**KTD2 — Turn-taking is driven by a per-part phase model in `persona.ts`, not by new client logic.** The client stays a thin phase loop; the server decides *who speaks next* (examiner vs peer) and *whether the part is done*, based on the running candidate-turn count. Part 1/2/4 always answer with the examiner. Part 3: the **examiner** opens (reads the instruction), the **peer** carries the collaborative phase, the **examiner** interjects the decision question after the collaborative budget, and closes after the decision. This keeps the "continuous open-mic" UX identical; only the speaker label/voice changes per turn.

**KTD3 — Add a `peer` role to the conversation transcript, not a parallel structure.** The turn/grade history element role enum widens from `"examiner" | "candidate"` to `"examiner" | "candidate" | "peer"`. The grader already assesses *only* the candidate; peer turns become labeled context the grader is told to ignore. This is the smallest change that makes Part 3 representable end-to-end (client state, server action, grading, persisted `history.user_answers`).

**KTD4 — Reuse the 4-criterion grader unchanged (no Global Achievement).** The FCE handbook lists 5 speaking criteria, but Parts 1 & 2 already grade on 4 ([src/lib/speaking/grade.ts](src/lib/speaking/grade.ts)). Adding a 5th criterion only for Parts 3 & 4 would make grading non-uniform across speaking parts and rescale the max. Out of scope; keep `gradeSpeaking` as-is and only extend `partLabel` + the role-aware transcript builder.

**KTD5 — One-shot exemplars sourced via Firecrawl, injected app-side for the first time.** Scrape one real FCE Speaking Part 3 (central question + 5 prompts + decision) and one Part 4 (discussion questions) from a publisher that reproduces full Cambridge speaking tests (test-english.com / engxam.com — same scrape pattern as the bake-off gold exemplars). Store them in a new `src/lib/speaking/exemplars.ts` and inject the matching exemplar into the speaking generation prompt. The app's `buildPrompt` currently skips paper-framing for speaking and injects **no** exemplar; this adds a speaking-only exemplar block. Scope the exemplars to the **new** parts (retrofitting 1 & 2 is deferred). Zero extra LLM cost at generation time.

**KTD6 — The peer voice is configured but defaults in code.** Add `SPEAKING_PEER_VOICE` (default a distinct en-GB Azure neural voice, different from `AZURE_VOICE_NARRATOR`'s default `en-GB-SoniaNeural`, e.g. `en-GB-RyanNeural`). Defaulting in code means **no new required Vercel env var**; it only needs setting to override. Same posture as `SPEAKING_PRONUNCIATION_MODEL`.

**KTD7 — No automated test runner exists** (`No test runner configured`, [CLAUDE.md](CLAUDE.md)). Each unit's Verification lists `npx tsc --noEmit`, Vercel-preview behavioral checks, and explicit manual checks (mic, two-voice playback, grading) rather than test files — a truthful reflection of the toolchain.

---

## High-Level Technical Design

### Part 3 turn-taking (three roles, two phases)

The server decides the next speaker and the done flag from the candidate-turn count; the client just plays the returned turn with the right voice/label and re-opens the mic.

```mermaid
stateDiagram-v2
    [*] --> ExaminerOpen
    ExaminerOpen: Examiner reads collaborative instruction (5 prompts shown)
    ExaminerOpen --> CandidateSpeaks

    CandidateSpeaks: Candidate turn (recorded, transcribed)
    CandidateSpeaks --> PeerReply: collaborative budget not reached
    CandidateSpeaks --> ExaminerDecision: collaborative budget reached

    PeerReply: AI peer turn (peer voice) — react + offer/ask
    PeerReply --> CandidateSpeaks

    ExaminerDecision: Examiner asks for the decision (examiner voice)
    ExaminerDecision --> CandidateDecides
    CandidateDecides: Candidate (+ peer) agree a choice
    CandidateDecides --> ExaminerClose: decision budget reached
    ExaminerClose: Examiner closes the part (done=true)
    ExaminerClose --> [*]
```

### Per-turn flow (unchanged from Parts 1/2, with a speaker field added)

```mermaid
sequenceDiagram
    participant U as Candidate (browser)
    participant C as Speaking.tsx
    participant A as speakingTurnAction
    participant L as OpenRouter (next-speaker turn)
    participant T as Azure TTS + speaking-media cache

    U->>C: speak → VAD detects end → blob
    C->>A: seed + history(+peer roles) + answer blob
    A->>A: store audio (private) → STT → decide speaker(examiner|peer) + done
    A->>L: build speaker prompt (examiner OR peer persona) → text
    A->>T: synth with the chosen role's voice
    T-->>A: audio URL
    A-->>C: {speaker, text, audioUrl, candidateTranscript, done}
    C->>U: play with role label/voice, then re-open mic (unless done)
```

Diagrams are authoritative for the intended control flow; prose governs on any disagreement.

---

## Output Structure

New files (repo-relative):

```
src/lib/speaking/
└── exemplars.ts        # one-shot real FCE Part 3 + Part 4 exemplars (Firecrawl-sourced)
supabase/migrations/
└── 0016_speaking_parts_34.sql   # add speaking_part3 / speaking_part4 to history_part_check
```

Everything else is a modification to an existing file (per-unit **Files** lists are authoritative). No new buckets, actions files, components, or routes — Part 3/4 reuse `speaking-media`, `speaking-recordings`, [src/actions/speaking.ts](src/actions/speaking.ts), [src/components/exercises/Speaking.tsx](src/components/exercises/Speaking.tsx), and the existing `/dashboard/speaking/[id]` review route.

---

## Implementation Units

> Speaking already exists, so this is a partial re-run of the documented 11-step "Adding a new exercise type" checklist ([CLAUDE.md](CLAUDE.md) Architecture) for two new part slugs, plus the Part 3 peer mechanic. Add **one part slug at a time** so `tsc` stays the completeness checker (the documented vertical-slice pattern).

### U1. Migration — add `speaking_part3` / `speaking_part4` part values

**Goal:** Allow `history` rows for the two new parts before any code references them. (Repo lesson: "local migration *files* existing ≠ applied" — must be applied to the live DB and verified via the Supabase MCP `list_migrations`.)

**Requirements:** R7.

**Dependencies:** none.

**Files:**
- `supabase/migrations/0016_speaking_parts_34.sql` (new)

**Approach:**
- Extend the `history_part_check` constraint to add `'speaking_part3'`, `'speaking_part4'` (pattern: [supabase/migrations/0015_speaking.sql](supabase/migrations/0015_speaking.sql) and [supabase/migrations/0014_listening_parts_234.sql](supabase/migrations/0014_listening_parts_234.sql)).
- No new column or bucket — `speaking_feedback`, `speaking-media`, and `speaking-recordings` already exist from 0015.
- End with `notify pgrst, 'reload schema';`.

**Patterns to follow:** [supabase/migrations/0015_speaking.sql](supabase/migrations/0015_speaking.sql).

**Test expectation: none — pure schema/constraint change.** Verify by behavior below.

**Verification:**
- Migration applies cleanly; `list_migrations` (Supabase MCP) shows 0016.
- Inserting a `history` row with `part='speaking_part3'` succeeds; an unknown `speaking_partX` is rejected by the constraint.

---

### U2. Source + wire one-shot exemplars (Firecrawl)

**Goal:** Capture one real FCE Speaking Part 3 task (central question + exactly 5 prompts + the decision question) and one real Part 4 discussion-question set, and expose them for prompt injection.

**Requirements:** R6.

**Dependencies:** none (can run first; U4 consumes it).

**Files:**
- `src/lib/speaking/exemplars.ts` (new)

**Approach:**
- Firecrawl `scrape --only-main-content` a publisher that reproduces a full FCE Speaking test (test-english.com B2 First Speaking, or engxam.com handbook) — same method as the bake-off gold exemplars ([CLAUDE.md](CLAUDE.md) lesson: "Firecrawl bypassed copyright refusal; returned clean markdown"). WebFetch will refuse to reproduce the copyrighted text; use Firecrawl.
- Export `SPEAKING_EXEMPLARS: Partial<Record<SpeakingPartId, string>>` containing one formatted example per new part. Each exemplar is a short labeled block: Part 3 = the central instruction + the 5 prompts + the decision question; Part 4 = ~6 discussion questions on one topic. Keep them small (a dozen lines each).
- Add a helper `speakingExemplarBlock(part)` returning a header ("Here is one real Cambridge example. Copy its FORMAT, register, and structure but write a COMPLETELY NEW task on a different topic.") + the exemplar, or `""` for parts without one (Parts 1 & 2).

**Patterns to follow:** `active/cambridge-bakeoff/gold_exemplars.py` exemplar-block shape + the `build_prompt` injection header (replicated app-side).

**Test expectation: none — static data module.** Correctness is verified through U4's generation output.

**Verification:**
- `SPEAKING_EXEMPLARS.speaking_part3` contains exactly 5 prompts and a decision question; `speaking_part4` contains multiple discussion questions.
- No question numbers / option letters embedded; content is plain task text.

---

### U3. Types + part registry (compiler-enforced completeness) + `peer` role

**Goal:** Add `speaking_part3`/`speaking_part4` seed schemas, register the parts across every exhaustive map and switch, and widen the conversation role enum to include `peer` — so `npx tsc --noEmit` becomes the completeness checker.

**Requirements:** R1, R2, R3, R10.

**Dependencies:** U1.

**Files:**
- `src/lib/exercises/types.ts` (modify — `partSchema`, new `speakingPart3Zod`/`speakingPart4Zod`, `exerciseSchema` union, `SpeakingExercise`)
- `src/lib/gemini/schemas.ts` (modify — `schemaByPart` JSON contract for each seed)
- `src/lib/gemini/prompts.ts` (modify — `partInstructions` branches, both maps, and the `speaking` skip-framing predicate must include the new parts)
- `src/lib/exercises/generate.ts` (modify — second `exerciseTypeByPart`; keep speaking routed away from the generic normalizer)
- `src/lib/exercises/questionNumbers.ts` (modify — `PART_QUESTION_RANGE` 88/89, `PART_INSTRUCTIONS` headings + rubrics)
- `src/lib/exercises/itemDetails.ts` (modify — `PART_NAMES`, `PART_RANGE`, `formatPartLabel`, and the two `switch` exclusion blocks `itemKeysForExercise`/`describeExerciseItem`)
- `src/lib/exercises/validators.ts` (modify — add the new parts to the speaking no-op `scoreExercise` case)
- `src/actions/practice.ts` (modify — `submitAttemptAction` rejects the new speaking parts like writing; generate branch in U4)

**Approach:**
- Seed shapes:
  - `speakingPart3Zod`: `{ type, exam, title, topic, examinerPersona, peerPersona, centralQuestion, collaborativeInstruction, prompts: string[5], decisionQuestion }`.
  - `speakingPart4Zod`: `{ type, exam, title, topic, examinerPersona, openingQuestion, questionThemes: string[] }` (same shape as Part 1; the *content* is deeper/abstract, enforced by the prompt + exemplar, not the schema).
- Widen `SpeakingExercise` to the 4-member union.
- The role enum lives in [src/actions/speaking.ts](src/actions/speaking.ts) (turn + grade schemas) and the `Turn` type in [Speaking.tsx](src/components/exercises/Speaking.tsx) — widen all three to include `"peer"` here so later units compile.
- **Two** `exerciseTypeByPart` maps (prompts.ts + generate.ts) must both be updated (documented gotcha).

**Patterns to follow:** the listening type-system slice in [src/lib/exercises/types.ts](src/lib/exercises/types.ts); the existing `speaking_part1`/`speaking_part2` registrations in every file above (copy each adjacent speaking case).

**Test scenarios:**
- `exerciseSchema.parse` round-trips a hand-written Part 3 seed (5 prompts) and a Part 4 seed.
- A Part 3 seed with ≠5 prompts fails Zod parse.
- `submitAttemptAction` returns an error for a `speaking_part3` exercise (must use the speaking path).

**Verification:**
- `npx tsc --noEmit` passes only after every `Record<PartId,…>` map and `switch (exercise.type)` handles both new parts.

---

### U4. Seed generation (`generateSpeakingPart3` / `generateSpeakingPart4`)

**Goal:** Produce a valid Part 3 or Part 4 seed via OpenRouter, grounded by the U2 exemplar; Part 3 emits the 5 prompts + decision, Part 4 emits deeper discussion themes. No images for either part.

**Requirements:** R1, R6.

**Dependencies:** U2, U3.

**Files:**
- `src/lib/speaking/generate.ts` (modify — add `rawSpeakingPart3Zod`/`rawSpeakingPart4Zod`, `normalizeSpeakingPart3/4`, `generateSpeakingPart3/4`, and the dispatcher `switch` cases)
- `src/actions/practice.ts` (modify — confirm `generateExerciseAction` routes `speaking_part3`/`speaking_part4` through `generateSpeaking` exactly like parts 1/2)

**Approach:**
- Mirror `generateSpeakingPart1` (the closest shape): `buildPrompt(exam, part, …)` + the U2 exemplar block appended + the strict-JSON reminder; `chatJson` with the same temperature/topP/maxTokens; two-attempt retry; `OpenRouterError` 401/403 rethrow.
- `normalizeSpeakingPart3`: coerce `prompts` to a 5-item string array (trim/filter; if the model returns ≠5, retry then fail — do not silently pad), default personas.
- `generateSpeakingPart4` ≈ `generateSpeakingPart1` with the Part 4 frame/exemplar (deeper, opinion-led themes); no images.
- Add both to the `generateSpeaking` dispatcher `switch`.

**Patterns to follow:** `generateSpeakingPart1` and the Part 2 dispatcher in [src/lib/speaking/generate.ts](src/lib/speaking/generate.ts).

**Test scenarios:**
- `generateExerciseAction("FCE","speaking_part3")` returns a seed with exactly 5 prompts, a central question, and a decision question.
- `generateExerciseAction("FCE","speaking_part4")` returns a seed with an opening question + multiple themes.
- Auth + quota gates fire (unauth → error; quota exhausted → quota message).
- Spot-check: no question numbers/labels baked into JSON strings.

**Verification:**
- Generated Part 3/4 seeds parse against `exerciseSchema` and read as authentic FCE tasks (manual eyeball against the exemplar).

---

### U5. Live turn action — peer/examiner turn-taking (Part 3) + examiner loop (Part 4)

**Goal:** Extend the live server loop so a turn can come from the examiner *or* the peer (Part 3), each with its own voice and prompt; Part 4 always answers as the examiner.

**Requirements:** R3, R4, R5, R8, R9.

**Dependencies:** U3, U4.

**Files:**
- `src/lib/speaking/persona.ts` (modify — add `speaking_part3`/`speaking_part4` frames; for Part 3 add `peerFrame`, a `collaborativeTurns` budget, and a `nextSpeaker(candidateTurns)` helper or phase fields)
- `src/actions/speaking.ts` (modify — `isSpeaking` accepts the new parts; `buildExaminerPrompt` generalized to `buildSpeakerPrompt(role, …)`; `SpeakingTurnResult` gains `speaker: "examiner" | "peer"`; choose voice by role; `speakingOpeningAction` returns the Part 3 collaborative instruction / Part 4 opening question as the examiner)

**Approach:**
- `SPEAKING_FRAMES` gains entries for both parts. Part 4 = a Part-1-style `examinerFrame` (deeper discussion, react then ask the next opinion question), `maxCandidateTurns` ~5. Part 3 = a `nextSpeaker` rule: examiner opens (turn 0 via `speakingOpeningAction`); while `candidateTurns < collaborativeTurns` the responder is the **peer** (uses `peerFrame` + `peerPersona`, references the 5 prompts, reacts and offers/asks an opinion, never evaluates); at `candidateTurns == collaborativeTurns` the **examiner** asks the `decisionQuestion`; after one more candidate turn the part is **done** and the examiner closes.
- `buildSpeakerPrompt(role, exercise, history, candidateTranscript)`: select the examiner vs peer frame/persona and the relevant seed context (Part 3: central question + the 5 prompts + decision question).
- Voice selection: examiner → `examinerVoiceId()`; peer → `peerVoiceId()` (new, reads `SPEAKING_PEER_VOICE`, default a distinct en-GB neural voice — KTD6).
- `speakingTurnAction` returns the new `speaker` field; the deterministic closing turn is the examiner. All existing gates (auth, quota-per-turn, audio size cap, private upload, STT-failure-degrades) are unchanged.
- `speakingOpeningAction`: Part 3 opening text = `collaborativeInstruction`; Part 4 opening = `openingQuestion`; both spoken by the examiner voice.

**Patterns to follow:** the existing `speakingTurnAction`/`buildExaminerPrompt`/`speakingOpeningAction` in [src/actions/speaking.ts](src/actions/speaking.ts); voice resolution via `examinerVoiceId()`.

**Test scenarios:**
- Part 3: with `collaborativeTurns=3`, turns 1–3 return `speaker:"peer"`; turn 4 returns `speaker:"examiner"` with the decision question; the following turn sets `done:true`.
- Part 3 peer turns reference the prompts and stay in-character (no grading/correcting language).
- Part 4: every turn returns `speaker:"examiner"`; `done` flips at the budget.
- Unauth → error; quota-exhausted → quota message; oversized audio → rejected (regression of existing gates).
- TTS failure on a peer turn still returns the peer text (R9).

**Verification:**
- A full Part 3 run on the preview alternates candidate↔peer, then the examiner asks for and gets a decision, then closes.
- Candidate audio still lands under `speaking-recordings/<uid>/...` (private) — regression check.

---

### U6. Grading — Part 3/4 transcript handling (candidate-only, peer as context)

**Goal:** Grade Parts 3 & 4 on the existing four criteria, scoring only the human candidate and treating peer/examiner turns as context.

**Requirements:** R7, R8, R9.

**Dependencies:** U3, U5.

**Files:**
- `src/lib/speaking/grade.ts` (modify — `partLabel` covers part3/part4; the transcript builder labels `peer` turns and the prompt instructs "assess ONLY the Candidate; the Peer and Examiner are context")
- `src/actions/speaking.ts` (modify — `gradeSpeakingAction`/`gradeSchema` already widened to the `peer` role in U3; confirm `isSpeaking` accepts the new parts and the persisted `user_answers.transcript` includes peer turns)

**Approach:**
- `partLabel`: add "Speaking Part 3 (collaborative task)" and "Speaking Part 4 (discussion)".
- In `gradeTranscript`, the conversation string already prefixes each line with its role; extend the role label map to include `Peer:` and add one sentence to the prompt so the model ignores Peer/Examiner lines when scoring (the grader already targets the candidate, so this is a clarification, not a rescale).
- No change to the pronunciation pass, the band schema, `speakingTotalBand`/`speakingMaxBand`, or the review route — peer turns are not recorded as candidate audio, so only candidate clips are sampled (existing `path.startsWith(user.id)` + last-N sampling already does the right thing).

**Patterns to follow:** existing `gradeTranscript`/`partLabel` in [src/lib/speaking/grade.ts](src/lib/speaking/grade.ts).

**Test scenarios:**
- Grading a Part 3 transcript with peer turns returns four bands and notes that reference only candidate wording.
- Pronunciation-model-unavailable path still grades the other three (graded /15) without throwing (regression).
- The persisted `history` row for `speaking_part3` renders at `/dashboard/speaking/[id]`.

**Verification:**
- End-to-end Part 3 grade shows on the review route; total persisted to `history.score`.

---

### U7. Client — Part 3 prompts UI + role-aware turn rendering; Part 4 reuse; selector/renderer

**Goal:** Show the Part 3 central question + 5 prompts throughout the task, render each turn with the correct speaker label/voice (Examiner vs Other candidate), reuse the Part 1 UI for Part 4, and surface both parts in the selector.

**Requirements:** R1, R2, R3, R9.

**Dependencies:** U4, U5, U6.

**Files:**
- `src/components/exercises/Speaking.tsx` (modify — render Part 3 prompt panel; track the current speaker from the turn result; label/style examiner vs peer turns)
- `src/components/ExerciseRenderer.tsx` (modify — add `speaking_part3`/`speaking_part4` to the `<Speaking />` case)
- `src/components/PracticeSelectorForm.tsx` (modify — add the two Speaking rows to `PART_OPTIONS`)

**Approach:**
- Part 3: render a panel with the central question and the five prompts (a simple titled list/card, always visible during the session — R2). Reuse `isPart2`-style branching with an `isPart3` flag.
- The turn result now carries `speaker`; store it and show "Examiner" or "Other candidate" with distinct styling (reuse the existing examiner card; add a peer variant color). The opening turn is always the examiner.
- Part 4 needs **no** special UI — it falls through to the same examiner/listening loop as Part 1 (no images, no prompts panel).
- Degradation unchanged: missing audio URL → show the turn text; the VAD loop, "Done speaking", and "End conversation" controls are reused as-is.

**Patterns to follow:** the existing phase loop, examiner card, and Part 2 image branch in [src/components/exercises/Speaking.tsx](src/components/exercises/Speaking.tsx); the speaking rows already in [src/components/PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx) and [src/components/ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx).

**Test scenarios:**
- Part 3: the central question + 5 prompts render and stay visible; peer turns show "Other candidate", examiner turns show "Examiner"; the decision turn is examiner-styled.
- Part 4: photos and prompt panel are absent; the interview-style loop runs.
- Mic-denied path shows the existing clear message (regression).
- Selector lists Speaking Part 3 and Part 4 under the Speaking group.

**Verification:**
- End-to-end on the Vercel preview: Part 3 (peer discussion → decision → grade) and Part 4 (discussion → grade) both complete and show feedback; examiner and peer use audibly different voices.

---

## Scope Boundaries

### Deferred to Follow-Up Work
- **Other CEFR levels (KET/PET/CAE/CPE) speaking** — different part structures and per-level calibration/exemplars.
- **A 5th "Global Achievement" grading criterion** — keep the uniform 4-criterion grader (KTD4).
- **One-shot exemplars for Parts 1 & 2** — retrofit later for consistency; not required to ship 3 & 4.
- **Tuning the Part 3 collaborative/decision turn budgets** for authentic timing — first-guess values, tune against real mic runs (OQ1).
- **A visible Part 3 "spider diagram" graphic** — v1 renders the prompts as a list; a radial diagram is a later visual polish.

### Outside this product's identity
- A live two-human peer-to-peer Speaking test. This stays an AI-examiner *simulator* (the peer is simulated), not a proctoring/exam-delivery tool.

---

## Risks & Dependencies

- **(Med) Peer realism / role bleed.** The peer model could slip into examiner behavior (correcting the candidate) or dominate the discussion. Mitigation: a tight `peerFrame` (collaborate, react, offer/ask — never evaluate; keep turns short), and the exemplar shows authentic peer register. Verify on the preview.
- **(Med) Two-voice cost + latency.** Part 3 adds peer TTS turns on top of examiner turns, so a session has more TTS calls. The Azure speech path is the configured TTS (migrated off ElevenLabs); each turn is sequential, so concurrency isn't an issue, but total per-session audio cost rises. Mitigation: short peer turns; the `speaking-media` content-hash cache dedupes repeated phrasings.
- **(Med) Turn-budget feel.** Too few collaborative turns feels abrupt; too many drags. OQ1 — tune on real runs; the "End conversation" control is the safety net.
- **(Low) Migrations not applied to live DB.** Documented repo failure mode — verify via Supabase MCP `list_migrations` after U1.
- **(Low) Firecrawl exemplar copyright/availability.** WebFetch refuses verbatim Cambridge text; Firecrawl returns it (documented). If a source is unavailable, fall back to another publisher reproducing a full FCE Speaking test.
- **(Low) `peer` role breaking older speaking history rows.** Existing Parts 1/2 rows only contain examiner/candidate roles; the widened enum is a superset, so parsing old rows still succeeds. No backfill needed.

**External dependencies (no new keys):** `OPENROUTER_API_KEY` (examiner + peer turns + transcript/pronunciation grading), Azure Speech (`AZURE_SPEECH_*` for TTS + STT), `SUPABASE_SERVICE_ROLE_KEY` (cache + private recordings). New **non-secret** config: `SPEAKING_PEER_VOICE` (defaults in code, KTD6).

---

## Open Questions (deferred to implementation)

- **OQ1 (U5):** Exact Part 3 collaborative/decision turn budgets (e.g. 3 collaborative exchanges + 1 decision) for authentic timing. Tune on the preview.
- **OQ2 (U5):** Who speaks first in the collaborative phase after the examiner opens — the candidate or the peer? Default: the candidate (the mic opens right after the examiner instruction); a peer-opens variant is a one-line change if it feels more natural.
- **OQ3 (U7):** Part 3 prompts as a plain list vs a styled radial/spider layout. Default to a list for v1 (deferred polish).
- **OQ4 (U2):** Which publisher to scrape for the canonical exemplar (test-english.com vs engxam.com) — pick whichever yields the cleanest full Part 3 + Part 4 in one scrape.

---

## Sources & Research

- Current speaking implementation: [src/actions/speaking.ts](src/actions/speaking.ts), [src/lib/speaking/generate.ts](src/lib/speaking/generate.ts), [src/lib/speaking/persona.ts](src/lib/speaking/persona.ts), [src/lib/speaking/grade.ts](src/lib/speaking/grade.ts), [src/components/exercises/Speaking.tsx](src/components/exercises/Speaking.tsx); type system in [src/lib/exercises/types.ts](src/lib/exercises/types.ts).
- Original speaking plan (deferred 3 & 4): [docs/plans/2026-06-19-001-feat-speaking-simulator-plan.md](docs/plans/2026-06-19-001-feat-speaking-simulator-plan.md).
- FCE Speaking format: [docs/research/cambridge-format-dossier.md](docs/research/cambridge-format-dossier.md) §B2 Paper 4 (Part 3 = 5 written prompts, 2 min + 1 min decision; Part 4 = ~4 min discussion).
- Exemplar pattern: `active/cambridge-bakeoff/gold_exemplars.py` + the Firecrawl scrape lesson ([CLAUDE.md](CLAUDE.md)).
- Part 3 format confirmation (web): [engxam.com — What's in Speaking Part 3](https://engxam.com/handbook/whats-in-speaking-part-3-collaborative-b2-first-fce/), [test-english.com — B2 First Speaking](https://test-english.com/exams/b2-first/b2-first-fce-exam-1-speaking/3/).
- Architecture rules honored: 11-step add-exercise-type checklist, gesture-activated audio playback, always-degrade-to-text, "migration files ≠ applied" ([CLAUDE.md](CLAUDE.md)).
