import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const voiceAssets = [
  {
    label: "Eliza voiceover",
    audioPath: resolve("public/audio/third-conditional-eliza-voiceover.mp3"),
    metadataPath: resolve("public/audio/third-conditional-eliza-voiceover.json"),
    minimumDuration: 9.5,
    maximumDuration: 11.2,
  },
  {
    label: "Eliza pause cue",
    audioPath: resolve("public/audio/third-conditional-eliza-pause.mp3"),
    metadataPath: resolve("public/audio/third-conditional-eliza-pause.json"),
    minimumDuration: 1.2,
    maximumDuration: 1.8,
  },
];

for (const asset of voiceAssets) {
  if (!existsSync(asset.audioPath) || !existsSync(asset.metadataPath)) {
    throw new Error(
      `The cached ${asset.label} and its settings file must both exist before rendering.`,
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
      asset.audioPath,
    ],
    { encoding: "utf8" },
  );

  if (probe.status !== 0) {
    throw new Error(probe.stderr || `Could not inspect the ${asset.label}.`);
  }

  const duration = Number(probe.stdout.trim());
  if (
    !Number.isFinite(duration) ||
    duration < asset.minimumDuration ||
    duration > asset.maximumDuration
  ) {
    throw new Error(
      `${asset.label} duration must stay between ${asset.minimumDuration} and ${asset.maximumDuration} seconds; received ${duration}.`,
    );
  }

  console.log(
    `Verified cached ${asset.label} (${duration.toFixed(3)}s, 1.00x playback).`,
  );
}
