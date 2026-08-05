# Nexas editorial writing upgrade

This composition turns a weak but grammatical sentence into a more precise C1-style sentence. It uses a 294-frame timeline at 30 fps, so the final video is 9.8 seconds long.

## Replace the example

Open `src/Root.tsx` and edit the inline `defaultProps` for `NexasEditorialWritingUpgrade`:

- `filler`: removable opening phrase
- `subject`: main subject in lowercase while the filler is present
- `weakVerb`: generic connector
- `article`: article before the noun phrase
- `vagueModifier`: wording that will be compressed
- `noun`: stable core noun
- `preciseVerb`: stronger replacement verb
- `preciseModifier`: stronger replacement modifier

Keep the replacement phrases similar in length, then render the review composition to check line fit and platform safety. `WordBlock.tsx` owns the reusable physical word blocks, and `BeforeAfterSentence.tsx` owns the reusable comparison layout.

Keep essential words inside the centered x=220–860 column. If a future phrase is longer, rebalance it across the two editorial baselines before reducing the type size.

## Preview and export

```bash
node scripts/generate-writing-upgrade-sfx.mjs
npx remotion studio --no-open
npx remotion render src/index.ts NexasEditorialWritingUpgrade renders/nexas-editorial-writing-upgrade-master.mp4 --codec=h264 --video-bitrate=10M --max-rate=14M --buffer-size=20M --x264-preset=slow --audio-codec=aac --audio-bitrate=192k
npx remotion still src/index.ts NexasEditorialWritingUpgradeThumbnail renders/nexas-editorial-writing-upgrade-thumbnail.png --image-format=png
```

Use `NexasEditorialWritingUpgradeSafeArea` for platform-overlay review. The caption is in `EDITORIAL_WRITING_UPGRADE_CAPTION.txt`.
