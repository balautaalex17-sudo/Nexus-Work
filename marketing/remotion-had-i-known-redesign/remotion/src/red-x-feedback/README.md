# Nexas Work: A Red X Is Not Feedback

A 10.2-second, 1080 × 1920 Remotion product demonstration built only from real Nexas Work screens captured on 6 August 2026.

## Authentic workflow used

1. `The Resurrection of Handwriting`, FCE Part 1, Q8: the learner chose `matched`; Nexas marked `replaced` as correct.
2. The stored review explains why the two words are not interchangeable in this sentence.
3. Nexas Pattern Analysis classifies the stored mistake as `Collocations`.
4. The real Mistakes page recommends `Practice similar for this part`.
5. The generated follow-up is labelled `Lexical collocation / Synonyms` and asks for `replaced` in a new oil-painting context.

No application text, controls, scores, or feedback were recreated in Remotion. Code adds only crops, camera motion, focus brackets, short editorial labels, and tap feedback.

The five scene-used captures live beside `review-page-full.png`, an uncropped provenance reference kept for future reframing.

## Replace this mistake with another real workflow

1. In the real app, complete one exercise incorrectly and wait for the stored explanation.
2. Capture the wrong state, explanation, Pattern Analysis result, matching Mistakes action, and the generated follow-up.
3. Replace the five files in `public/ui/red-x-feedback/` while preserving their filenames, or update the paths in the scene files.
4. Update the inline composition props in `src/Root.tsx`.
5. Reposition only the `focusX`, `focusY`, `scale`, and bracket coordinates. Never recreate missing product UI in React.
6. Run the authenticity, visual-motion, and educational review loops again before export.

## Commands

```console
npm run sfx:red-x-feedback
npm run lint
npm run render:red-x-feedback
npm run finalize:red-x-feedback
npm run thumbnail:red-x-feedback
```

The final files are `renders/nexas-red-x-feedback-final.mp4` and `renders/nexas-red-x-feedback-thumbnail.png`.
