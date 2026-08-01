# Nexas Work: “Had I Known” Viral TikTok

A 14.7-second, 1080 × 1920 Remotion composition that turns one C1 exam mistake into a personalized Nexas practice loop.

## How it is built

`HadIKnownVideo.tsx` keeps one real study desk alive for the full timeline. Higgsfield supplies only the physical desk and hand motion. Remotion supplies all text, answers, annotations, captions, product UI, sound timing, and branding.

The requested reusable parts live in `src/components/`:

- `Hook`
- `GrammarQuestion`
- `AnswerOption`
- `Countdown`
- `AnswerReveal`
- `RuleTransformation`
- `CTA` with the full Mistake → Analysis → Weak skill → Next practice → Progress chain
- `LoopTransition`
- `AudioDesign`

## Timeline

| Time        | Beat                                                 |
| ----------- | ---------------------------------------------------- |
| 0.00–1.80   | Loss-aversion hook and complete exam task            |
| 1.80–4.80   | Three-option challenge with a real hesitant hand     |
| 4.80–6.60   | 0/1 reveal and answer B completing the sentence      |
| 6.60–10.80  | `Had I known` → `If I had known` and the result rule |
| 10.80–14.00 | Nexas personal mistake analysis and next practice    |
| 13.87–14.70 | Pixel-identical reconstruction of the first frame    |

## Commands

```console
npm install
npm run sfx
npm run lint
npm run render
npm run finalize
```

`npm run render` creates the high-bitrate Remotion master. `npm run finalize` targets -16 LUFS and -1.5 dBTP, trims the container to 14.7 seconds, and writes `renders/had-i-known-tiktok-viral-final.mp4`.

The complete storyboard, prompts, animation architecture, retention reasoning, and critique loops are in [REDESIGN_PLAN.md](REDESIGN_PLAN.md).
