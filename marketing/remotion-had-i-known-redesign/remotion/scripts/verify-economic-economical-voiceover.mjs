import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const audioPath = resolve(
  "public/audio/economic-economical-jessica-voiceover.wav",
);
const metadataPath = resolve(
  "public/audio/economic-economical-jessica-voiceover.json",
);
const expectedScript = [
  "These words are not the same.",
  "Economic... or economical?",
  "Economic relates to the economy.",
  "Economical means using resources carefully.",
  "Economic: the economy.",
  "Economical: efficiency.",
].join(" ");

if (!existsSync(audioPath) || !existsSync(metadataPath)) {
  throw new Error(
    "The cached Jessica narration and its settings file must both exist before rendering.",
  );
}

const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_name,sample_rate,channels",
    "-of",
    "json",
    audioPath,
  ],
  { encoding: "utf8" },
);

if (probe.status !== 0) {
  throw new Error(probe.stderr || "Could not inspect the Jessica narration.");
}

const media = JSON.parse(probe.stdout);
const stream = media.streams[0];
const durationSeconds = Number(media.format.duration);

if (
  stream?.codec_name !== "pcm_s16le" ||
  stream?.sample_rate !== "48000" ||
  stream?.channels !== 1 ||
  durationSeconds < 14.5 ||
  durationSeconds > 16.5 ||
  metadata.voiceId !== "cgSgspJ2msm6clMCkdW9" ||
  metadata.model !== "eleven_multilingual_v2" ||
  metadata.script !== expectedScript ||
  metadata.settings?.speed !== 0.82 ||
  metadata.playbackRate !== 1 ||
  Math.abs(durationSeconds - Number(metadata.durationSeconds)) > 0.02
) {
  throw new Error(
    `Economic/economical narration failed validation: ${JSON.stringify({ media, metadata })}`,
  );
}

console.log(
  `Verified Jessica narration (${durationSeconds.toFixed(3)}s, native 1.00x playback, generation speed 0.82).`,
);
