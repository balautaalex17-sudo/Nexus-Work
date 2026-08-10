import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const baseAudioPath = resolve(
  "public/audio/neednt-have-eliza-base-voiceover.mp3",
);
const pauseCuePath = resolve(
  "public/audio/neednt-have-eliza-pause-cue.mp3",
);
const audioPath = resolve("public/audio/neednt-have-eliza-voiceover.mp3");
const metadataPath = resolve("public/audio/neednt-have-eliza-voiceover.json");

const baseScript =
  "They look alike. They aren't. Dinner was already covered. You needn't have bought food. You bought it unnecessarily. You didn't need to buy food. Whether you did is unstated. One confirms the action. The other doesn't. Which one proves food was bought? A. Needn't have bought. Needn't have: it happened. Didn't need to: unknown.";
const pauseCueScript = "Pause and choose.";
const script = baseScript.replace(
  "A. Needn't have bought.",
  `${pauseCueScript} A. Needn't have bought.`,
);

const edit = {
  prefixEndSeconds: 17.15,
  cueTrimStartSeconds: 0.05,
  cueTrimEndSeconds: 1.08,
  decisionSilenceSeconds: 2.97,
  suffixStartSeconds: 17.35,
};

for (const path of [baseAudioPath, pauseCuePath]) {
  if (!existsSync(path)) {
    throw new Error(`Missing approved Eliza source: ${path}`);
  }
}

const filter = [
  `[0:a]atrim=start=0:end=${edit.prefixEndSeconds},asetpts=PTS-STARTPTS[prefix]`,
  `[1:a]atrim=start=${edit.cueTrimStartSeconds}:end=${edit.cueTrimEndSeconds},asetpts=PTS-STARTPTS[cue]`,
  `anullsrc=r=44100:cl=mono:d=${edit.decisionSilenceSeconds}[hold]`,
  `[0:a]atrim=start=${edit.suffixStartSeconds},asetpts=PTS-STARTPTS[suffix]`,
  "[prefix][cue][hold][suffix]concat=n=4:v=0:a=1[out]",
].join(";");

const assemble = spawnSync(
  "ffmpeg",
  [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    baseAudioPath,
    "-i",
    pauseCuePath,
    "-filter_complex",
    filter,
    "-map",
    "[out]",
    "-ac",
    "1",
    "-ar",
    "44100",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "128k",
    audioPath,
  ],
  { encoding: "utf8" },
);

if (assemble.status !== 0) {
  throw new Error(assemble.stderr || "Could not assemble the Eliza voice-over.");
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
  durationSeconds < 26.45 ||
  durationSeconds > 26.6
) {
  throw new Error(
    probe.stderr || `The assembled Eliza take must be about 26.5 seconds; received ${durationSeconds}.`,
  );
}

writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs manual web exports, assembled with FFmpeg",
      voiceId: "ut2XM2wJyIZLTtW6lFzZ",
      voiceName: "Eliza - Conversational Podcast Host",
      model: "eleven_multilingual_v2",
      script,
      sourceScripts: {
        base: baseScript,
        pauseCue: pauseCueScript,
      },
      settings: {
        speed: 0.97,
        stability: 0.45,
        similarityBoost: 0.75,
        styleExaggeration: 0.34,
        speakerBoost: true,
      },
      edit,
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      durationSeconds,
      compositionDurationSeconds: 27,
      compositionDurationFrames: 810,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Assembled the Eliza take (${durationSeconds.toFixed(3)}s, native 1.00x playback).`,
);
