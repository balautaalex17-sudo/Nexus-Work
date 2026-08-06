import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const outputDirectory = resolve("public/audio");
const sourcePath = resolve(
  outputDirectory,
  "economic-economical-jessica-voiceover-source.mp3",
);
const outputPath = resolve(
  outputDirectory,
  "economic-economical-jessica-voiceover.wav",
);
const compactedPath = resolve(
  outputDirectory,
  ".economic-economical-jessica-voiceover-full.wav",
);
const metadataPath = resolve(
  outputDirectory,
  "economic-economical-jessica-voiceover.json",
);

const voiceId = "cgSgspJ2msm6clMCkdW9";
const voiceName = "Jessica - Playful, Bright, Warm";
const modelId = "eleven_multilingual_v2";
const sourceScript = [
  "These words are not the same.",
  "Economic... or economical?",
  "Economic relates to the economy: economic problems.",
  "Economical means using resources carefully: an economical car.",
  "Economic: the economy.",
  "Economical: efficiency.",
].join(" ");
const script = [
  "These words are not the same.",
  "Economic... or economical?",
  "Economic relates to the economy.",
  "Economical means using resources carefully.",
  "Economic: the economy.",
  "Economical: efficiency.",
].join(" ");
const voiceSettings = {
  stability: 0.42,
  similarity_boost: 0.82,
  style: 0.3,
  use_speaker_boost: true,
  speed: 0.82,
};
const silenceTreatment = {
  threshold: "-34dB",
  minimumSilenceSeconds: 0.12,
  retainedSilenceSeconds: 0.32,
};
const editedSourceSegmentsSeconds = [
  [0, 7.169],
  [8.877, 12.215],
  [14.082, 19.04],
];

const readEnvFile = (path) => {
  if (!existsSync(path)) {
    return {};
  }

  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const separator = line.indexOf("=");
        const key = line.slice(0, separator).trim();
        const rawValue = line.slice(separator + 1).trim();
        return [key, rawValue.replace(/^(["'])(.*)\1$/u, "$2")];
      }),
  );
};

const probeDuration = (path) => {
  const probe = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      path,
    ],
    { encoding: "utf8" },
  );
  const durationSeconds = Number(probe.stdout.trim());

  if (probe.status !== 0 || !Number.isFinite(durationSeconds)) {
    throw new Error(probe.stderr || "Could not measure the Jessica narration.");
  }

  return durationSeconds;
};

const detectSilences = (path) => {
  const detection = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      path,
      "-af",
      "loudnorm=I=-16:TP=-1:LRA=11,silencedetect=noise=-34dB:d=0.12",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  );

  if (detection.status !== 0) {
    throw new Error(detection.stderr || "Could not detect narration pauses.");
  }

  const starts = [...detection.stderr.matchAll(/silence_start: ([\d.]+)/gu)].map(
    (match) => Number(match[1]),
  );
  const ends = [...detection.stderr.matchAll(/silence_end: ([\d.]+)/gu)].map(
    (match) => Number(match[1]),
  );

  return starts.map((start, index) => ({
    startSeconds: start,
    endSeconds: ends[index] ?? null,
    durationSeconds:
      ends[index] === undefined ? null : Number((ends[index] - start).toFixed(3)),
  }));
};

const compactLongPauses = (inputPath, resultPath) => {
  const compact = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-i",
      inputPath,
      "-af",
      [
        "silenceremove=start_periods=1",
        "start_duration=0.02",
        "start_threshold=-50dB",
        "start_silence=0.08",
        "stop_periods=-1",
        `stop_duration=${silenceTreatment.minimumSilenceSeconds}`,
        `stop_threshold=${silenceTreatment.threshold}`,
        `stop_silence=${silenceTreatment.retainedSilenceSeconds}`,
        "detection=rms",
      ].join(":"),
      "-ar",
      "48000",
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      resultPath,
    ],
    { encoding: "utf8" },
  );

  if (compact.status !== 0) {
    throw new Error(compact.stderr || "Could not tighten the narration pauses.");
  }
};

const assembleNarration = (inputPath, resultPath) => {
  const segmentFilters = editedSourceSegmentsSeconds
    .map(
      ([start, end], index) =>
        `[source${index}]atrim=start=${start}:end=${end},asetpts=PTS-STARTPTS[clip${index}]`,
    )
    .join(";");
  const splitOutputs = editedSourceSegmentsSeconds
    .map((_, index) => `[source${index}]`)
    .join("");
  const clipInputs = editedSourceSegmentsSeconds
    .map((_, index) => `[clip${index}]`)
    .join("");
  const assemble = spawnSync(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-i",
      inputPath,
      "-filter_complex",
      `[0:a]asplit=${editedSourceSegmentsSeconds.length}${splitOutputs};${segmentFilters};${clipInputs}concat=n=${editedSourceSegmentsSeconds.length}:v=0:a=1[out]`,
      "-map",
      "[out]",
      "-ar",
      "48000",
      "-ac",
      "1",
      "-c:a",
      "pcm_s16le",
      resultPath,
    ],
    { encoding: "utf8" },
  );

  if (assemble.status !== 0) {
    throw new Error(assemble.stderr || "Could not assemble the final narration.");
  }
};

const hasMatchingCache = () => {
  if (!existsSync(outputPath) || !existsSync(metadataPath)) {
    return false;
  }

  try {
    const cached = JSON.parse(readFileSync(metadataPath, "utf8"));
    const cachedDuration = probeDuration(outputPath);

    return (
      cached.voiceId === voiceId &&
      cached.model === modelId &&
      cached.script === script &&
      cached.sourceScript === sourceScript &&
      JSON.stringify(cached.settings) === JSON.stringify(voiceSettings) &&
      cached.playbackRate === 1 &&
      Math.abs(cachedDuration - Number(cached.durationSeconds)) < 0.02
    );
  } catch {
    return false;
  }
};

if (
  process.env.FORCE_ECONOMIC_ECONOMICAL_VOICEOVER !== "1" &&
  hasMatchingCache()
) {
  console.log("Economic/economical Jessica narration already exists; generation skipped.");
  process.exit(0);
}

const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;

if (!apiKey) {
  throw new Error(
    "ELEVENLABS_API_KEY is missing from the repository .env.local file.",
  );
}

const response = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: {
      Accept: "audio/mpeg",
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text: sourceScript,
      model_id: modelId,
      voice_settings: voiceSettings,
      seed: 2026080624,
    }),
  },
);

if (!response.ok) {
  const errorText = await response.text();
  throw new Error(
    `ElevenLabs economic/economical narration failed (${response.status}): ${errorText}`,
  );
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(sourcePath, Buffer.from(await response.arrayBuffer()));
compactLongPauses(sourcePath, compactedPath);
assembleNarration(compactedPath, outputPath);
rmSync(compactedPath, { force: true });

const sourceDurationSeconds = probeDuration(sourcePath);
const durationSeconds = probeDuration(outputPath);
if (durationSeconds < 14.5 || durationSeconds > 16.5) {
  throw new Error(
    `Narration must stay between 14.5 and 16.5 seconds after editing; received ${durationSeconds.toFixed(3)} seconds.`,
  );
}

const detectedSilences = detectSilences(outputPath);

writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs API",
      voiceId,
      voiceName,
      model: modelId,
      script,
      sourceScript,
      settings: voiceSettings,
      outputFormat: "WAV 48 kHz mono PCM",
      playbackRate: 1,
      sourceDurationSeconds,
      durationSeconds,
      silenceTreatment,
      editedSourceSegmentsSeconds,
      detectedSilences,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Created Jessica economic/economical narration (${durationSeconds.toFixed(3)}s, ${detectedSilences.length} measured pauses).`,
);
