import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const input = resolve("renders/had-i-known-remotion-redesign.mp4");
const output = resolve("renders/had-i-known-remotion-redesign-final.mp4");
const target = "I=-16:TP=-1.5:LRA=11";

const analysis = spawnSync(
  "ffmpeg",
  [
    "-hide_banner",
    "-i",
    input,
    "-af",
    `loudnorm=${target}:print_format=json`,
    "-f",
    "null",
    "-",
  ],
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
  `loudnorm=${target}`,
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
    "-minrate",
    "8M",
    "-maxrate",
    "8M",
    "-bufsize",
    "16M",
    "-g",
    "60",
    "-x264-params",
    "nal-hrd=cbr:force-cfr=1",
    "-af",
    filter,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-ar",
    "48000",
    "-t",
    "10.000",
    "-movflags",
    "+faststart",
    output,
  ],
  { encoding: "utf8" },
);

if (encode.status !== 0) {
  throw new Error(encode.stderr || "The final TikTok encode failed.");
}

console.log(`Created ${output}`);
