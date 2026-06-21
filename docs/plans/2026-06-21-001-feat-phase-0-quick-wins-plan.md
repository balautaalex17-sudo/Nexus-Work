---
title: "feat: Phase 0 quick wins — audio speed/replay + repeat drill"
type: feat
status: active
date: 2026-06-21
---

# feat: Phase 0 quick wins — audio speed/replay + repeat drill

## Summary

Ship the two Phase 0 "quick wins" from `docs/roadmap.md`: a playback-speed
control plus a "replay last 5 seconds" button on the listening audio player,
and an "Another like this" button that regenerates a fresh exercise of the
same exam + part in one click. Both are pure reuse of existing components and
routes — no schema, server-action contract, or audio-cache changes.

## Problem Frame

These are instant UX wins that reuse infrastructure already built. The
listening player ([listeningAudio.tsx](src/components/exercises/listeningAudio.tsx))
is already a seekable single-timeline player, so speed and replay are small
additions on top of it. Generation already runs through one route
(`/practice/[exam]/[part]` → `generateExerciseAction`) that excludes recent
titles/topics, so "give me another" is a navigation, not new backend work.

## Requirements

- R1. The listening audio player offers a playback-speed control (preset rates 0.75×, 1×, 1.25×, 1.5×) that applies across the whole combined timeline and persists across clip-block changes within a session.
- R2. The listening audio player offers a "replay last 5 seconds" control that seeks back 5s on the combined timeline and resumes playback (clamped to the start).
- R3. From an active practice exercise, the learner can request another exercise of the same exam + part with one click, reusing the existing generation route.
- R4. Both features reuse existing components/routes with no migration, server-action signature change, or audio-cache key change.

## Key Technical Decisions

- Speed + replay live inside `SequencePlayer`, not the four listening components. It is the single shared player for all listening parts, so one edit covers Parts 1-4. Playback rate is held in a `rate` state and pushed to the element via a `useEffect`, mirroring the existing `volume` sync (so it survives the `src` swaps `loadClip` performs between clip blocks).
- Replay reuses the existing global-timeline `seek()`. "Replay 5s" = `seek(Math.max(0, time - 5))` then force play. No new audio plumbing, no per-clip math — the player already maps global time to (clip index, offset).
- "Another like this" is a client-side navigation to `/practice/[exam]/[part]`, not a new server action. That route already calls `generateExerciseAction`, which excludes the user's recent titles/topics — so the result is a *fresh* same-part exercise. This honors the app's deliberate variety design rather than literally repeating the same topic (see Scope Boundaries).
- The exercise-type → `PartId` map moves to the client-safe `types.ts` (`partIdByType`), deduping the existing server-only `partMap` in [practice.ts](src/actions/practice.ts). The client needs the slug to build the URL but cannot import a `"use server"` module, so the shared source of truth lives in the schema module both already import.

## Implementation Units

### U1. Audio playback speed + 5s replay in SequencePlayer

- Goal: add a playback-speed control and a "replay last 5s" button to the listening player.
- Requirements: R1, R2, R4
- Dependencies: none
- Files:
  - `src/components/exercises/listeningAudio.tsx` (modify `SequencePlayer`)
  - `src/app/globals.css` (only if new control classes are needed; prefer reusing `.audio-player__*` + inline styles already in the file)
- Approach: add a `rate` state (default `1`) and a `useEffect` that sets `audio.playbackRate = rate` (same shape as the existing `volume` effect at lines ~178-180, so the rate persists when `loadClip` swaps `src`). Render a compact segmented control of the preset rates near the volume control. Add a "↺ 5s" button whose handler calls `seek(Math.max(0, time - 5))` and then forces playback (play even if currently paused, since replay implies "hear it again"). Do not change `durations`, `seek`, `onEnded`, or the timeline math.
- Patterns to follow: the `volume` state + its sync `useEffect`; the `togglePlay`/`seek` handlers; the existing `.audio-player`, `.audio-player__btn`, `.audio-player__time`, `.audio-player__vol` styling.
- Test scenarios (manual — repo has no automated test runner; verify on the preview):
  - Generate a listening exercise → when audio is ready, the player shows the speed control and the replay button.
  - Select 1.5× → audio plays faster; the rate stays 1.5× when playback auto-chains from one clip block to the next.
  - Mid-playback, click replay → position jumps back ~5s and keeps playing; clicking near the very start clamps to 0:00 without error.
  - When synthesis fails (transcript fallback) or there are no clips, the player still returns `null` / degrades exactly as before (controls never appear without audio).
- Verification: `npx tsc --noEmit` green; on the preview, the four behaviors above hold for at least one listening part.

### U2. "Another like this" repeat-drill button + shared part map

- Goal: one click regenerates a fresh exercise of the same exam + part from the active practice screen.
- Requirements: R3, R4
- Dependencies: none (independent of U1)
- Files:
  - `src/lib/exercises/types.ts` (add exported `partIdByType: Record<Exercise["type"], PartId>`)
  - `src/actions/practice.ts` (import the shared map; remove the local `partMap` duplicate)
  - `src/components/PracticeSession.tsx` (add the button)
- Approach: lift the body of the existing `partMap` into `types.ts` as an exported `partIdByType` and import it in `practice.ts` (behavior unchanged — pure dedupe). In `PracticeSession`, add an "Another like this" `Button` inside a `Link` next to the existing "Practice something else" link, pointing to `/practice/${exercise.exam}/${partIdByType[exercise.type]}`. For writing exercises that carry a `genre`, append `?genre=${encodeURIComponent(exercise.genre)}` so the regenerated task keeps the same genre. Listening/speaking/writing exercise types already equal their `PartId`; the map only remaps the use-of-english/reading types (`use_of_english_part1` → `part1`, `reading_part5` → `part5`, etc.).
- Patterns to follow: the "Practice something else" `Link` + `Button` block in `PracticeSession` (lines ~48-54); the `partMap` shape in `practice.ts` (lines ~38-56); the route's existing `genre` query handling in [practice/[exam]/[part]/page.tsx](src/app/(app)/practice/[exam]/[part]/page.tsx).
- Test scenarios (manual — repo has no automated test runner; verify on the preview):
  - Reading / use-of-english exercise → button links to `/practice/<exam>/partN` and loads a fresh same-part paper.
  - Listening / speaking exercise → correct slug; a fresh same-part exercise generates.
  - Writing exercise with a genre → URL carries `?genre=<genre>`; the regenerated task is the same genre.
  - Clicking it repeatedly yields different titles/topics (variety preserved by the action's recent-exclude logic).
- Verification: `npx tsc --noEmit` green (the dedupe is type-checked across both call sites); on the preview, the button regenerates the correct part for a reading, a listening, and a writing exercise.

## Scope Boundaries

- In scope: the two `docs/roadmap.md` Phase 0 items exactly.
- Deferred to follow-up: surfacing "Another like this" on the post-attempt review pages (`/dashboard/history/[id]`, `/dashboard/writing/[id]`) — natural but a separate edit to server components that already know `row.part`.
- Outside scope: a literal "same topic" repeat. The generator deliberately excludes recent topics for variety; reproducing an identical topic would fight that design and is not what the quick win needs.
