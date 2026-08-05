import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const outputDirectory = resolve("public/audio");
const fullAudioPath = resolve(
  outputDirectory,
  "connected-speech-jessica-full.mp3",
);
const targetAudioPath = resolve(
  outputDirectory,
  "connected-speech-jessica-target.wav",
);
const metadataPath = resolve(
  outputDirectory,
  "connected-speech-jessica.json",
);

const voiceId = "cgSgspJ2msm6clMCkdW9";
const voiceName = "Jessica - Playful, Bright, Warm";
const modelId = "eleven_multilingual_v2";
const spokenText = "I should've told you earlier.";
const isolatedText = "should've told";
const voiceSettings = {
  stability: 0.38,
  similarity_boost: 0.78,
  style: 0.18,
  use_speaker_boost: true,
  speed: 1.08,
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
        const value = rawValue.replace(/^(["'])(.*)\1$/u, "$2");
        return [key, value];
      }),
  );
};

if (
  process.env.FORCE_LISTENING_VOICE !== "1" &&
  existsSync(fullAudioPath) &&
  existsSync(targetAudioPath) &&
  existsSync(metadataPath)
) {
  console.log("Connected-speech voice files already exist; generation skipped.");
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
  `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey,
    },
    body: JSON.stringify({
      text: spokenText,
      model_id: modelId,
      voice_settings: voiceSettings,
      seed: 20260805,
    }),
  },
);

if (!response.ok) {
  const errorText = await response.text();
  throw new Error(
    `ElevenLabs voice generation failed (${response.status}): ${errorText}`,
  );
}

const result = await response.json();
const alignment = result.alignment ?? result.normalized_alignment;

if (!result.audio_base64 || !alignment) {
  throw new Error("ElevenLabs returned no audio or character alignment.");
}

const alignedText = alignment.characters.join("");
const targetStartIndex = alignedText.toLowerCase().indexOf(isolatedText);
const targetEndIndex = targetStartIndex + isolatedText.length - 1;

if (targetStartIndex < 0 || targetEndIndex >= alignment.characters.length) {
  throw new Error(
    `Could not find ${JSON.stringify(isolatedText)} in the returned alignment.`,
  );
}

const durationSeconds =
  alignment.character_end_times_seconds.at(-1) ?? Number.NaN;
const rawTargetStart =
  alignment.character_start_times_seconds[targetStartIndex];
const rawTargetEnd = alignment.character_end_times_seconds[targetEndIndex];
const targetStartSeconds = Math.max(0, rawTargetStart - 0.035);
const targetEndSeconds = Math.min(durationSeconds, rawTargetEnd + 0.075);
const targetDurationSeconds = targetEndSeconds - targetStartSeconds;

if (!Number.isFinite(durationSeconds) || durationSeconds < 1.05 || durationSeconds > 2) {
  throw new Error(
    `The generated phrase duration (${durationSeconds}) is outside the natural 1.05-2.00 second review range.`,
  );
}

mkdirSync(dirname(fullAudioPath), { recursive: true });
writeFileSync(fullAudioPath, Buffer.from(result.audio_base64, "base64"));

const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
const trim = spawnSync(
  npxCommand,
  [
    "remotion",
    "ffmpeg",
    "-y",
    "-ss",
    targetStartSeconds.toFixed(6),
    "-i",
    fullAudioPath,
    "-t",
    targetDurationSeconds.toFixed(6),
    "-ar",
    "44100",
    "-ac",
    "1",
    "-c:a",
    "pcm_s16le",
    targetAudioPath,
  ],
  { encoding: "utf8", shell: process.platform === "win32" },
);

if (trim.status !== 0) {
  throw new Error(
    trim.error?.message || trim.stderr || "Could not isolate the target phrase.",
  );
}

const wordRanges = ["I", "should've", "told", "you", "earlier"].map(
  (word) => {
    const startIndex = alignedText.toLowerCase().indexOf(word.toLowerCase());
    const endIndex = startIndex + word.length - 1;
    return {
      word,
      startSeconds: alignment.character_start_times_seconds[startIndex],
      endSeconds: alignment.character_end_times_seconds[endIndex],
    };
  },
);

writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs API with character timing",
      voiceId,
      voiceName,
      model: modelId,
      text: "I should\u2019ve told you earlier.",
      requestText: spokenText,
      isolatedText: "should\u2019ve told",
      settings: voiceSettings,
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      durationSeconds,
      targetStartSeconds,
      targetEndSeconds,
      targetDurationSeconds,
      wordRanges,
      alignment,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Created a ${durationSeconds.toFixed(3)}s Jessica take and a ${targetDurationSeconds.toFixed(3)}s isolated replay.`,
);
