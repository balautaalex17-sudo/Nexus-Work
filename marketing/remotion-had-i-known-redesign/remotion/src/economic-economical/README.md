# Confusing-word contrast template

This 1080 × 1920 Remotion composition turns two similar-looking words into two separate meaning systems. It is exactly 300 frames long, so at 30 fps the final video lasts 10.0 seconds.

## Replace the lesson

Open `src/Root.tsx`, find `NexasEconomicEconomicalContrast`, and update its `defaultProps`:

- `firstWord` and `secondWord`: the confusing pair;
- `sharedStem`: the letters that should align;
- `contrastingEnding`: the extra ending highlighted on the second card;
- `firstDefinition`, `secondDefinition`, and `secondDetail`: the learner-safe explanations;
- `firstSentenceLead` / `firstSentenceTail`: the sentence around the first answer;
- `secondSentenceLead` / `secondSentenceTail`: the sentence around the second answer;
- `firstMeaningLabel` and `secondMeaningLabel`: the short placement labels.

Apply the same values to the safe-area and thumbnail compositions. The Zod schema in `content.ts` rejects missing text before Remotion renders.

The `-AL` highlight is only a visual comparison for this pair. It does not teach a general suffix rule. For a different topic, also replace `EconomySymbol` and `EfficiencyGauge` with one simple symbol for each new meaning.

## Reusable pieces

`ConfusingWordCard` aligns shared letters and supports neutral, correct, contrasting, and failed states. `SentenceGap` renders a stable answer slot and a restrained failed-fit state. Both live in `components/ComparisonSystem.tsx` and accept props, so other confusing-word lessons can reuse them without copying scene code.

## Build the deliverables

Run `npm run deliver:economic-economical` from this Remotion directory. It creates the sound design, checks the source, renders the master, normalizes and validates the final MP4, and exports the thumbnail.
