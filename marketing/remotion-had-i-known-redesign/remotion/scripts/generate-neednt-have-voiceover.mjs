import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const audioPath = resolve("public/audio/neednt-have-eliza-voiceover.mp3");
const metadataPath = resolve("public/audio/neednt-have-eliza-voiceover.json");
const script =
  "They look alike. They aren't. Dinner was already covered. You needn't have bought food. You bought it unnecessarily. You didn't need to buy food. Whether you did is unstated. One confirms the action. The other doesn't. Which one proves food was bought? A. Needn't have bought. Needn't have: it happened. Didn't need to: unknown.";

if (!existsSync(audioPath)) {
  throw new Error(
    "Export the approved Eliza take from ElevenLabs to public/audio/neednt-have-eliza-voiceover.mp3 before rendering.",
  );
}

const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    audioPath,
  ],
  { encoding: "utf8" },
);
const durationSeconds = Number(probe.stdout.trim());

if (
  probe.status !== 0 ||
  !Number.isFinite(durationSeconds) ||
  durationSeconds < 20 ||
  durationSeconds > 25
) {
  throw new Error(
    probe.stderr || `The Eliza take must be 20–25 seconds; received ${durationSeconds}.`,
  );
}

writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs manual web export",
      voiceId: "ut2XM2wJyIZLTtW6lFzZ",
      voiceName: "Eliza - Conversational Podcast Host",
      model: "eleven_multilingual_v2",
      script,
      settings: {
        speed: 1,
        downloadedFileSpeedCode: 0.97,
        stability: 0.45,
        similarityBoost: 0.75,
        styleExaggeration: 0.34,
        speakerBoost: true,
      },
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      durationSeconds,
      compositionDurationSeconds: 23.2,
      compositionDurationFrames: 696,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Verified the cached Eliza take (${durationSeconds.toFixed(3)}s, native 1.00x playback).`,
);
