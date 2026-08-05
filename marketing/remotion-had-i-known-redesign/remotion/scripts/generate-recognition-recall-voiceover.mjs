import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const outputDirectory = resolve("public/audio");
const outputPath = resolve(
  outputDirectory,
  "recognition-recall-jessica-voiceover.mp3",
);
const metadataPath = resolve(
  outputDirectory,
  "recognition-recall-jessica-voiceover.json",
);

const voiceId = "cgSgspJ2msm6clMCkdW9";
const voiceName = "Jessica - Playful, Bright, Warm";
const modelId = "eleven_multilingual_v2";
const script = [
  "Why can you recognise a word... but not produce it?",
  "Equivocal means unclear.",
  "Seeing it is recognition. Producing it is recall.",
  "Recognition is not recall.",
  "Build the path: unclear... avoiding a definite answer... equivocal response.",
  "Use it. Retrieve it. Revisit it.",
].join(" ");
const voiceSettings = {
  stability: 0.38,
  similarity_boost: 0.75,
  style: 0.34,
  use_speaker_boost: true,
  speed: 0.82,
};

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
    throw new Error(probe.stderr || "Could not measure the Jessica voice-over.");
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
      JSON.stringify(cached.settings) === JSON.stringify(voiceSettings) &&
      cached.playbackRate === 1 &&
      Math.abs(cachedDuration - Number(cached.durationSeconds)) < 0.02
    );
  } catch {
    return false;
  }
};

if (
  process.env.FORCE_RECOGNITION_RECALL_VOICEOVER !== "1" &&
  hasMatchingCache()
) {
  console.log(
    "Recognition-recall Jessica voice-over already exists; generation skipped.",
  );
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
      text: script,
      model_id: modelId,
      voice_settings: voiceSettings,
      seed: 2026080521,
    }),
  },
);

if (!response.ok) {
  const errorText = await response.text();
  throw new Error(
    `ElevenLabs recognition-recall voice-over generation failed (${response.status}): ${errorText}`,
  );
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));

const durationSeconds = probeDuration(outputPath);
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
      settings: voiceSettings,
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      durationSeconds,
      detectedSilences,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Created Jessica recognition-recall voice-over (${durationSeconds.toFixed(3)}s, ${detectedSilences.length} measured pauses).`,
);
