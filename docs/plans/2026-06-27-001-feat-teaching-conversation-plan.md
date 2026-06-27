---
title: "feat: Teaching Mode Phase E — the live 'Talk about this' conversation"
type: feat
status: active
date: 2026-06-27
plan_depth: standard
origin: docs/plans/2026-06-26-004-feat-teaching-mode-functional-plan.md
---

# feat: Teaching Mode Phase E — the live conversation (U9)

## Summary

Make **"Talk about this"** real: after reading a leveled article, the learner has a short spoken conversation **about that article** on the existing Azure speaking stack, ending in a **recast** (one gentle correction) and a **reward reveal** (real streak + praise). This is the OUTPUT block of the acquisition loop (read → talk → consolidate) and the last big interactive surface of Teaching Mode.

The seam foundation already shipped (`feat/teaching-mode` commit `bfa087e`, local): every exam-prep aggregate read filters `mode='exam'`, so a teaching conversation persisted to `history` can never pollute exam analytics. This plan adds the conversation itself.

Two grounding findings that right-size the work:
- **No migration.** Persist the conversation as `part='speaking_part1'` + **`mode='teaching'`**. `history_part_check` already admits `speaking_part1`; the shipped seam filter isolates it from exam analytics. (Supersedes the earlier note that assumed a `teaching_conversation` part + migration.)
- **The live loop is 100% reusable.** [Speaking.tsx](../../src/components/exercises/Speaking.tsx) already runs the whole continuous-conversation loop (VAD, `MediaRecorder`, `speakingOpeningAction` → `speakingTurnAction` per turn) for any `SpeakingExercise`. Feeding it a **synthesized `speaking_part1` seed** built from the article makes the examiner a conversation partner about that story — zero changes to the turn loop or the turn/opening actions. Only the GRADE step differs (it must persist `mode='teaching'` + produce a recast), which we inject.

---

## Problem Frame

`/learn/read/[id]`'s "Talk about this" links to the stub `/learn/session` (a faked `SessionFlow`/`Conversation`). Nothing real happens: no mic, no grading, no persistence, no recast, no reward. Phase A built the engagement engine (`recordSessionAction` → real streak + reward payload) and Phase D built the graph (saved/due words). This phase wires the live conversation between them.

Reused (do not rebuild):
- **The entire speaking runtime** — `Speaking.tsx` (VAD via `VoiceTurnDetector`, `createRecorder`, the phase machine), `speakingOpeningAction`, `speakingTurnAction` (transcribe + plan next turn + Azure TTS + upload recording). All operate on a `SpeakingExercise`; a synthesized `speaking_part1` is one.
- **The speaking grader** `gradeSpeaking()` (transcript + audio → bands) — reused for the conversation's grade + reward inputs.
- **`recordSessionAction`** ([teachingEngagement.ts](../../src/actions/teachingEngagement.ts)) — already returns the real `RewardPayload` (streak event, milestone, praise). Just needs calling on completion.
- **The graph** — `getDueReviews`/`getGraphStats` ([knownWords.ts](../../src/lib/teaching/graph/knownWords.ts)) to seed a due word into the conversation and to compute reward inputs.
- **The stub components** `Conversation.tsx`, `RecastDiff.tsx`, `RewardReveal.tsx` — keep their shapes (KTD10), feed real data.

---

## Key Technical Decisions

- **KTD1 — Persist as `speaking_part1` + `mode='teaching'`; NO migration.** The conversation row carries `exam` = the learner's target exam (a valid existing code, to satisfy `history_exam_check`), `part='speaking_part1'`, `mode='teaching'`, the synthesized exercise, the transcript, the band score, and the recast in `mistake_log` (teaching-only, isolated by the seam). The shipped `mode='exam'` filters keep it out of every exam aggregate; the by-id speaking review route is never linked from teaching, so it can't surface there.
- **KTD2 — Synthesize the seed DETERMINISTICALLY (no AI call).** `buildConversationSeed(article, dueWords, exam)` templates a `speaking_part1`: `examinerPersona` = a warm, curious friend discussing this story who gently invites the learner to use the due words; `openingQuestion` = references the article title; `questionThemes` = the article's key points + "invite the word '<dueWord>'". The turn model already generates natural follow-ups from persona + themes, so no generation cost at seed time. (`title`/`topic` from the article.)
- **KTD3 — Inject the grade step into `Speaking.tsx` via one optional prop** `gradeAction?` (defaults to `gradeSpeakingAction`, so exam speaking is byte-identical). Teaching passes `gradeTeachingConversationAction` (same `{exercise, transcript, audioPaths}` → `{id,total,max}` contract) which grades, persists `mode='teaching'`, computes + stores the recast, and returns the id. This reuses the proven loop without forking ~150 lines. (Alternative considered: a parallel `Conversation` component reusing the low-level seams — rejected as duplication; injection is smaller and keeps one source of truth for the loop. The risk is touching the exam component, mitigated by the default-prop being behavior-preserving + a `tsc`/build check that exam speaking is unchanged.)
- **KTD4 — The recast is a grade-time AI artifact, not a per-turn behavior.** After grading, one cheap `chatJson` over the candidate turns picks the single most useful correction and returns `{ said: RecastSpan[], natural, note }` (the existing stub shape). Stored on the row (`mistake_log`) and read back for the reveal. Best-effort: an empty recast (error-free turn, or model failure) degrades to praise-only.
- **KTD5 — Reward via the real engine.** On completion the teaching wrapper calls `recordSessionAction({ wordsLearned, wordsKnownAfter })` where `wordsLearned` = count of due/saved words the learner actually produced in the transcript and `wordsKnownAfter` = current graph known count. `RewardReveal` shows the returned real payload; the milestone fires once. No fabricated numbers (R16).
- **KTD6 — Degrade like exam speaking.** Azure TTS/STT failures already degrade to text in `Speaking.tsx` (examiner text shown, loop continues). A grading failure shows an error but the attempt isn't lost. A recast/reward failure still shows the conversation completed. The whole feature is RUNTIME-UNVERIFIED until a live-mic preview test (same caveat as every speaking feature).

---

## Requirements

- R1. "Talk about this" on `/learn/read/[id]` starts a real spoken conversation **about that article** (mic, examiner voice, continuous turns) on the existing speaking stack.
- R2. The examiner is a warm conversation partner (not an exam examiner) and steers toward the article + invites a due/saved word.
- R3. The conversation ends in a **recast**: one natural correction of the learner's English, shown as a said→natural diff with a one-line note (or praise-only if there was nothing to correct).
- R4. A **reward reveal** shows the real streak + praise from `recordSessionAction`; a milestone fires at most once.
- R5. The attempt persists to `history` with `mode='teaching'` (and `part='speaking_part1'`); it never appears in any exam analytic, list, or mistake hub.
- R6. Every failure degrades gracefully (Azure down → text; grade fails → error, retryable; recast/reward fails → still completes).

---

## Implementation Units

### U1 — Conversation seed + launch
- Goal: turn an article + the learner's due words into a `speaking_part1` seed and a launch surface.
- Requirements: R1, R2.
- Files: `src/lib/teaching/conversation/seed.ts` (`buildConversationSeed(article, dueWords, exam): SpeakingExercise`), `src/actions/teachingConversation.ts` (`startConversationAction(articleId)` → loads the article via the existing reader path + due words via `getDueReviews`/saved words + the profile exam, returns `{ seed }`), `src/app/(app)/learn/talk/[id]/page.tsx` (server: calls `startConversationAction`, renders the client wrapper), `src/components/learn/ArticleReader.tsx` ("Talk about this" → `/learn/talk/${articleId}` instead of `/learn/session`).
- Approach: deterministic templating (KTD2). The exam comes from `profiles.target_exam` (fallback FCE); it only sets the grader's rubric + a valid `history.exam` value. Due words = up to ~3 from `getDueReviews` (else recently saved); the seed asks the learner to use one.
- Test scenarios: probe — `buildConversationSeed` returns a schema-valid `speaking_part1` (parses against `speakingPart1Zod`) for a sample article + due words; `tsc` green.
- Verification: opening `/learn/talk/[id]` shows the conversation intro seeded with the article.

### U2 — Teaching grade + recast persistence
- Goal: grade the conversation, persist `mode='teaching'`, produce + store the recast.
- Requirements: R3, R5.
- Files: `src/actions/teachingConversation.ts` (`gradeTeachingConversationAction({exercise, transcript, audioPaths})` → `{id,total,max}`; `getConversationResultAction(id)` → `{ recast, total, max, transcript }`), `src/lib/teaching/conversation/recast.ts` (`buildRecast(candidateTurns): Promise<Recast | null>` via `chatJson`).
- Approach: mirror `gradeSpeakingAction` (reuse `gradeSpeaking()` for the band + the pronunciation sample download) but the INSERT sets `mode: "teaching"` and writes the recast into `mistake_log`. `getConversationResultAction` reads the row **by id + user** (owned, no seam filter needed). `buildRecast` returns the `{ said, natural, note }` stub shape; null on no-correction/failure.
- Test scenarios: probe (throwaway OpenRouter) — `buildRecast` on a transcript with "I never seen" returns a diff highlighting the fix; an error-free transcript returns null. Probe/SQL — a graded conversation row has `mode='teaching'` and is ABSENT from `getDiagnostics`/`getMistakeLog` for that user. `tsc` green.
- Verification: completing a conversation stores a `mode='teaching'` row with a recast; exam analytics unchanged.

### U3 — Wire the live conversation + recast + reward UI
- Goal: the real end-to-end surface.
- Requirements: R1, R3, R4, R6.
- Files: `src/components/exercises/Speaking.tsx` (add optional `gradeAction?` prop, default `gradeSpeakingAction` — behavior-preserving), `src/components/learn/Conversation.tsx` (rewrite the stub → renders `<Speaking exercise={seed} gradeAction={gradeTeachingConversationAction} onSpeakingComplete={...} />`; on completion fetch `getConversationResultAction` + call `recordSessionAction`, then show `RecastDiff` + `RewardReveal`), `src/components/learn/RecastDiff.tsx` + `RewardReveal.tsx` (feed real data; keep shapes), `src/components/learn/TalkRunner.tsx` (client wrapper holding the seed + phase: conversing → recast → reward).
- Approach: `onSpeakingComplete({id})` → `getConversationResultAction(id)` (recast) + `recordSessionAction({wordsLearned, wordsKnownAfter})` (reward) → render. `wordsLearned` = due/saved lemmas present in the candidate transcript (reuse `normalizeWord` + the saved set); `wordsKnownAfter` = `getGraphStats().known`.
- Test scenarios: manual (preview, live mic) — a multi-turn conversation about the read article runs, ends in a recast + a real reward; exam speaking still works unchanged (regression check). `tsc` + `build` + `i18n` green.
- Verification: the full read → talk → recast → reward loop on the preview.

---

## Scope Boundaries

### Deferred
- **Competence transfer into the EXAM mistake hub.** Teaching recasts stay teaching-only (isolation wins now). A future bridge could surface them in exam-prep; out of scope here.
- **A bespoke teaching turn model** (separate from the exam turn generator). The synthesized `speaking_part1` + persona is enough; a teaching-tuned `planTurn` is a refinement.
- **Localizing the teaching surfaces** (shell stays hardcoded English, consistent with C/D).
- **Streak/goal/words surfaces on the home** (that is Phase F/U10).

### Outside this plan's identity
- No teaching write may bypass the `mode='teaching'` tag, and no exam read may drop the `mode='exam'` filter (the isolation invariant — already shipped).
- No fabricated reward numbers (R16).

---

## Risks & Mitigations

- **Touching the exam `Speaking.tsx`.** Mitigation: the only change is one optional prop with a behavior-preserving default; verify exam speaking renders + grades unchanged (`tsc` + a manual exam-speaking smoke if possible).
- **A teaching row leaking into exam analytics.** Mitigation: the seam filter is shipped; U2's test asserts absence from `getDiagnostics`/`getMistakeLog`; `part='speaking_part1'` is only distinguished by `mode`, so the filter is the sole guard — keep it.
- **Mic/Azure/webm — RUNTIME-UNVERIFIED.** Mitigation: reuse the proven exam path (same mic/STT/TTS), degrade to text; a live-mic preview test is required before calling E done.
- **Recast quality.** Mitigation: anchor the recast prompt to the actual transcript, return null rather than invent a correction; praise-only is an acceptable outcome.

---

## Open Questions
- **Exam value for a teaching row.** Use `profiles.target_exam` (fallback FCE). Acceptable — it only picks the grader rubric + a valid `exam` column value, and the row is mode-isolated. (Resolved: yes.)
- **`wordsLearned` definition for the reward.** Due/saved lemmas the learner actually produced in the transcript. (Resolved in U3.)
