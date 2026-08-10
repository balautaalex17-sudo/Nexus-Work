# Needn’t have vs didn’t need to

A 23.2-second, 1080 × 1920 editorial grammar explainer at 30 fps. The measured Eliza narration is generated at speed `1.00` and always plays at native `1.00x` playback.

## Educational contract

- `needn’t have + past participle`: the action happened, but it was unnecessary.
- `didn’t need to + verb`: there was no necessity; the sentence alone does not specify whether the action happened.
- Never simplify the second form to “the action did not happen.”

## Adapt the lesson

1. Edit the sentences and context in `content.ts`.
2. Reuse `NecessityActionBoard` for any contrast built from a necessity state plus an action state.
3. Update the eight scene files only when the teaching sequence changes.
4. Update the continuous Eliza script in `scripts/generate-neednt-have-voiceover.mjs`, export the approved take, then verify it before changing the scene windows.
5. Move sound cues in `scripts/generate-neednt-have-audio.mjs` if scene timing changes.
6. Run `npm run deliver:neednt-have` for the final video and thumbnail.

The `SafeArea` composition overlays the platform exclusion zone for review. It is never used for the final export.
