# Needn’t have vs didn’t need to

A 27-second, 1080 × 1920 editorial grammar explainer at 30 fps. The measured Eliza narration uses speed `0.97`, plays at native `1.00x`, and includes a spoken participation cue plus a real decision hold.

## Educational contract

- `needn’t have + past participle`: the action happened, but it was unnecessary.
- `didn’t need to + verb`: there was no necessity; the sentence alone does not specify whether the action happened.
- Never simplify the second form to “the action did not happen.”

## Adapt the lesson

1. Edit the sentences and context in `content.ts`.
2. Reuse `NecessityActionBoard` for any contrast built from a necessity state plus an action state.
3. Update the eight scene files only when the teaching sequence changes.
4. Export the approved Eliza base and pause cue, then use `scripts/generate-neednt-have-voiceover.mjs` to assemble and verify the timed narration before changing scene windows.
5. Move sound cues in `scripts/generate-neednt-have-audio.mjs` if scene timing changes.
6. Run `npm run deliver:neednt-have` for the final video and thumbnail.

The `SafeArea` composition overlays the platform exclusion zone for review. It is never used for the final export.
