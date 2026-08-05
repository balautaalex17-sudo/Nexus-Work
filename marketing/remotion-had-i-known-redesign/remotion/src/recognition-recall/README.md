# Recognition vs recall vocabulary template

This 1080 × 1920 Remotion composition uses one editable vocabulary record to drive the archive card, definition, recall sentence, contextual example, and retrieval cues.

## Replace the vocabulary content

Open `src/Root.tsx` and find `NexasRecognitionRecallArchive`. Replace these `defaultProps` values:

- `word`: the target vocabulary item;
- `definition`: a complete, learner-safe definition;
- `primarySentenceLead`: the recall sentence before the missing word;
- `secondarySentenceLead`: the second sentence before its highlighted collocation;
- `secondaryCollocation`: the natural word partnership to highlight;
- `retrievalCues`: three cues ordered from broad meaning to a near-complete phrase.

Keep the same values in the safe-area review composition. Update the thumbnail `word` prop separately. The Zod schema in `content.ts` rejects missing or empty text before Remotion renders.

## Reusable pieces

`VocabularyCard` renders visible, hidden, definition, and successful states. `MemoryArchive` renders the paper storage mechanism. `MemoryPathway` draws failed, completed, and branching access routes. They live in `components/EditorialSystem.tsx` and can be reused without copying scene logic.

## Build the deliverables

Run `npm run deliver:recognition-recall` from this Remotion directory. It generates the sound design, checks the source, renders the master, normalizes and validates the final MP4, and exports the thumbnail.
