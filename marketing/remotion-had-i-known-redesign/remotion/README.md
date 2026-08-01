# Nexas Work: Had I Known TikTok

A 10-second, 1080 x 1920 Remotion composition for a C1 third-conditional lesson.

## How it is built

`HadIKnownVideo.tsx` keeps one editorial canvas alive for the full timeline. The answer phrase and grammar tokens are persistent React elements, so `would have studied` travels from option B into the sentence and `Had I known` physically reorders into `If I had known`.

The requested reusable parts live in `src/components/`:

- `Hook`
- `GrammarQuestion`
- `AnswerOption`
- `Countdown`
- `AnswerReveal`
- `RuleTransformation`
- `CTA`
- `LoopTransition`
- `AudioDesign`

## Timeline

| Time | Beat |
| --- | --- |
| 0.00-0.95 | Challenge is readable immediately |
| 0.95-3.00 | Options and compact countdown |
| 3.00-4.50 | B travels into the sentence and holds |
| 4.50-7.15 | Clause transformation and reusable rule |
| 7.15-9.20 | Save prompt with secondary branding |
| 9.20-10.00 | `If` returns to the opening hook |

## Commands

```console
npm install
npm run sfx
npm run lint
npm run render
npm run finalize
```

`npm run render` creates the high-bitrate Remotion master. `npm run finalize` normalizes it to -16 LUFS, caps true peak at -1.5 dBFS, trims the container to 10 seconds, and writes `renders/had-i-known-remotion-redesign-final.mp4`.
