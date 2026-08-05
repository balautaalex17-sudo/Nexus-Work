# Nexas connected-speech challenge

A 15-second, 1080 x 1920 listening format that plays one natural phrase, hides its full transcript, compares two interpretations, and then decodes the connected speech.

## Replace the sentence

1. In `src/Root.tsx`, update the `NexasConnectedSpeechChallenge` default props: the two option fragments, five first-listen fragments, grammar blocks, contraction, and following word.
2. In `scripts/generate-connected-speech-voice.mjs`, replace `spokenText` and `isolatedText`. Keep `isolatedText` as an exact substring of `spokenText` so the replay comes from the same take.
3. In `scripts/generate-connected-speech-voiceover.mjs`, replace the four short narration cues. Keep each cue below its `maxDurationSeconds` value so it cannot overlap the listening or decision windows; the final 1.5 seconds intentionally stay quiet for reading. The default voice uses slower speed, low stability, and moderate style for deliberate pacing with natural pitch variation.
4. Set `FORCE_LISTENING_VOICE=1` and run `npm run voice:connected-speech`, then `npm run verify:connected-speech-voice`. Set `FORCE_CONNECTED_SPEECH_VOICEOVER=1` and run `npm run voiceover:connected-speech` when narration changes. Without the force flag, the voice-over generator reuses valid clips after an interrupted run instead of spending credits on them again.
5. If a new take is longer than this one, adjust the matching scene and audio `<Sequence>` values in `ConnectedSpeechVideo.tsx`.
6. Run `npm run deliver:connected-speech`. The finalizer verifies 1080 x 1920, 30 fps, exactly 450 frames, a 15.000-second container, H.264 video, AAC audio, and speech-led loudness.

Reusable visual components live in `components/DesignedWaveform.tsx`, `components/TranscriptStrip.tsx`, and `components/SpokenWrittenTransform.tsx`.

Final files are written to `renders/nexas-connected-speech-final.mp4` and `renders/nexas-connected-speech-thumbnail.png`. The ready-to-post caption is `CONNECTED_SPEECH_CAPTION.txt` at the Remotion project root.
