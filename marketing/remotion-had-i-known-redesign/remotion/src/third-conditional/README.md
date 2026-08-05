# Nexas Work third conditional short

`ThirdConditionalVideo.tsx` is the 9.9-second, 1080 x 1920 composition. It uses six overlapping Remotion sequences so the sentence tracks transform into the test mechanism, answer, rule, and final takeaway without generic slideshow cuts.

## Replace the exercise

1. Edit the learner-facing words in `content.ts`.
2. Keep `conditionLead`, `resultSubject`, `resultAuxiliary`, and `resultParticiple` separate. The scenes recombine them with the correct punctuation.
3. Update the two formula rows when changing to a different conditional type.
4. Preview the safe-area composition `NexasThirdConditionalTimelineSafeArea` before exporting.

Reusable pieces live in `components/LanguageBlock.tsx` and `components/GrammarTimeline.tsx`. `LanguageBlock` creates the paper sentence pieces; `ParallelSentenceTrack` and `GrammarTimeline` arrange them into choice and cause-to-result tracks.

## Export

```console
npm run sfx:third-conditional
npm run lint
npm run render:third-conditional
npm run finalize:third-conditional
npm run thumbnail:third-conditional
```

The final files are `renders/nexas-third-conditional-final.mp4` and `renders/nexas-third-conditional-first-frame.png`.
