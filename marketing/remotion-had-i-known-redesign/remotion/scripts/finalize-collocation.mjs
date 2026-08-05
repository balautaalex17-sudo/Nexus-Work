import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const input = resolve("renders/make-a-mistake-collocation-anaya-master.mp4");
const output = resolve("renders/make-a-mistake-collocation-anaya-final.mp4");
const loudnessTarget = "I=-20:TP=-2:LRA=8";

const analysis = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-i",
    input,
    "-map",
    "0:a:0",
    "-af",
    `loudnorm=${loudnessTarget}:print_format=json`,
    "-f",
    "null",
    "-",
  ],
  { encoding: "utf8" },
);

if (analysis.status !== 0) {
  throw new Error(analysis.stderr || "The collocation loudness analysis failed.");
}

const analysisMatch = analysis.stderr.match(
  /\{[\s\S]*?"target_offset"[\s\S]*?\}/u,
);

if (!analysisMatch) {
  throw new Error("FFmpeg did not return collocation loudness data.");
}

const measured = JSON.parse(analysisMatch[0]);
const loudnessFilter = [
  `loudnorm=${loudnessTarget}`,
  `measured_I=${measured.input_i}`,
  `measured_LRA=${measured.input_lra}`,
  `measured_TP=${measured.input_tp}`,
  `measured_thresh=${measured.input_thresh}`,
  `offset=${measured.target_offset}`,
  "linear=true",
  "print_format=summary",
].join(":");

mkdirSync(dirname(output), { recursive: true });
const encode = spawnSync(
  "ffmpeg",
  [
    "-y",
    "-hide_banner",
    "-i",
    input,
    "-map",
    "0:v:0",
    "-map",
    "0:a:0",
    "-c:v",
    "copy",
    "-af",
    loudnessFilter,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-t",
    "13.500",
    "-movflags",
    "+faststart",
    output,
  ],
  { encoding: "utf8" },
);

if (encode.status !== 0) {
  throw new Error(encode.stderr || "The final collocation encode failed.");
}

const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_frames",
    "-of",
    "json",
    output,
  ],
  { encoding: "utf8" },
);

if (probe.status !== 0) {
  throw new Error(probe.stderr || "The final collocation probe failed.");
}

const metadata = JSON.parse(probe.stdout);
const video = metadata.streams.find((stream) => stream.codec_type === "video");
const audio = metadata.streams.find((stream) => stream.codec_type === "audio");
const duration = Number(metadata.format.duration);

if (
  !video ||
  !audio ||
  video.codec_name !== "h264" ||
  video.width !== 1080 ||
  video.height !== 1920 ||
  video.pix_fmt !== "yuv420p" ||
  video.r_frame_rate !== "30/1" ||
  Number(video.nb_frames) !== 405 ||
  Math.abs(duration - 13.5) > 0.011
) {
  throw new Error(`Final collocation export failed validation: ${probe.stdout}`);
}

const finalLoudness = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-i",
    output,
    "-map",
    "0:a:0",
    "-af",
    "loudnorm=print_format=json",
    "-f",
    "null",
    "-",
  ],
  { encoding: "utf8" },
);

const finalLoudnessMatch = finalLoudness.stderr.match(
  /\{[\s\S]*?"target_offset"[\s\S]*?\}/u,
);

if (finalLoudness.status !== 0 || !finalLoudnessMatch) {
  throw new Error(finalLoudness.stderr || "The final loudness check failed.");
}

const finalLevels = JSON.parse(finalLoudnessMatch[0]);
const integratedLoudness = Number(finalLevels.input_i);
const truePeak = Number(finalLevels.input_tp);

if (
  Math.abs(integratedLoudness - -20) > 0.7 ||
  !Number.isFinite(truePeak) ||
  truePeak > -1.5
) {
  throw new Error(
    `Final collocation loudness failed validation: ${finalLoudnessMatch[0]}`,
  );
}

console.log(
  `Created and verified ${output} (${duration.toFixed(3)}s, ${integratedLoudness.toFixed(1)} LUFS, ${truePeak.toFixed(1)} dBTP).`,
);
