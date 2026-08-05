import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const input = resolve("renders/nexas-third-conditional-master.mp4");
const output = resolve("renders/nexas-third-conditional-final.mp4");
const loudnessTarget = "I=-20:TP=-2:LRA=8";

const analysis = spawnSync(
  "ffmpeg",
  ["-hide_banner", "-i", input, "-af", `loudnorm=${loudnessTarget}:print_format=json`, "-f", "null", "-"],
  { encoding: "utf8" },
);

if (analysis.status !== 0) {
  throw new Error(analysis.stderr || "The loudness analysis failed.");
}

const match = analysis.stderr.match(/\{[\s\S]*?"target_offset"[\s\S]*?\}/);
if (!match) {
  throw new Error("FFmpeg did not return loudness measurements.");
}

const measured = JSON.parse(match[0]);
const filter = [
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
    "libx264",
    "-preset",
    "slow",
    "-profile:v",
    "high",
    "-level:v",
    "4.1",
    "-pix_fmt",
    "yuv420p",
    "-b:v",
    "8M",
    "-maxrate",
    "12M",
    "-bufsize",
    "16M",
    "-g",
    "60",
    "-x264-params",
    "force-cfr=1",
    "-af",
    filter,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-t",
    "13.200",
    "-movflags",
    "+faststart",
    output,
  ],
  { encoding: "utf8" },
);

if (encode.status !== 0) {
  throw new Error(encode.stderr || "The final TikTok encode failed.");
}

const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_type,width,height,r_frame_rate,nb_frames",
    "-of",
    "json",
    output,
  ],
  { encoding: "utf8" },
);

if (probe.status !== 0) {
  throw new Error(probe.stderr || "The final technical probe failed.");
}

const metadata = JSON.parse(probe.stdout);
const video = metadata.streams.find((stream) => stream.codec_type === "video");
const audio = metadata.streams.find((stream) => stream.codec_type === "audio");
const duration = Number(metadata.format.duration);

if (
  !video ||
  !audio ||
  video.width !== 1080 ||
  video.height !== 1920 ||
  video.r_frame_rate !== "30/1" ||
  Number(video.nb_frames) !== 396 ||
  Math.abs(duration - 13.2) > 0.011
) {
  throw new Error(`Final export failed validation: ${probe.stdout}`);
}

console.log(`Created and verified ${output}`);
