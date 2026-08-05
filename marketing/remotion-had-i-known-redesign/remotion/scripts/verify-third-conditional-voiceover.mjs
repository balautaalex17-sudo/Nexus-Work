import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const audioPath = resolve("public/audio/third-conditional-eliza-voiceover.mp3");
const metadataPath = resolve("public/audio/third-conditional-eliza-voiceover.json");

if (!existsSync(audioPath) || !existsSync(metadataPath)) {
  throw new Error(
    "The cached Eliza voiceover and its settings file must both exist before rendering.",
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

if (probe.status !== 0) {
  throw new Error(probe.stderr || "Could not inspect the Eliza voiceover.");
}

const duration = Number(probe.stdout.trim());
if (!Number.isFinite(duration) || duration < 9.5 || duration > 11.2) {
  throw new Error(
    `Eliza voiceover duration must stay between 9.5 and 11.2 seconds; received ${duration}.`,
  );
}

console.log(`Verified cached Eliza voiceover (${duration.toFixed(3)}s, 1.00x playback).`);
