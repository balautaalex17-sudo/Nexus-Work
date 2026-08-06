# Nexas Work third conditional short

`ThirdConditionalVideo.tsx` is the 14.4-second, 1080 x 1920 composition. It uses six overlapping Remotion sequences so the sentence tracks transform into the test mechanism, answer, rule, and final takeaway without generic slideshow cuts.

The narration uses one unsped Eliza take, split at its silent A-or-B decision boundary to create a longer participation hold. A separate 1.52-second Eliza cue says “Pause to choose.” during that hold without changing the 14.4-second runtime. The exact scripts and settings live beside both MP3 files in `public/audio`; `scripts/verify-third-conditional-voiceover.mjs` checks the cached takes before every export, so normal renders do not spend more TTS credits.

## Replace the exercise

1. Edit the learner-facing words in `content.ts`.
2. Keep `conditionLead`, `resultSubject`, `resultAuxiliary`, and `resultParticiple` separate. The scenes recombine them with the correct punctuation.
3. Update the two formula rows when changing to a different conditional type.
4. Preview the safe-area composition `NexasThirdConditionalTimelineSafeArea` before exporting.
5. For new narration, use ElevenLabs `Eliza - Conversational Podcast Host` with Multilingual v2, UI speed `0.82`, stability `0.45`, similarity `0.75`, style `0.34`, and speaker boost. Keep the Remotion playback rate at `1.00x` so the native pauses remain intact. The pause-cue export was labelled with speed code `0.81` by ElevenLabs despite the verified UI value of `0.82`.

Reusable pieces live in `components/LanguageBlock.tsx` and `components/GrammarTimeline.tsx`. `LanguageBlock` creates the paper sentence pieces; `ParallelSentenceTrack` and `GrammarTimeline` arrange them into choice and cause-to-result tracks.

## Export

```console
npm run voice:third-conditional
npm run sfx:third-conditional
npm run lint
npm run render:third-conditional
npm run finalize:third-conditional
npm run thumbnail:third-conditional
```

The final files are `renders/nexas-third-conditional-final.mp4` and `renders/nexas-third-conditional-first-frame.png`.
