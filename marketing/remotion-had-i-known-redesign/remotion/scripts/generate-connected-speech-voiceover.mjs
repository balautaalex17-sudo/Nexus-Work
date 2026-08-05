import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const outputDirectory = resolve("public/audio");
const metadataPath = resolve(
  outputDirectory,
  "connected-speech-jessica-voiceover.json",
);

const voiceId = "cgSgspJ2msm6clMCkdW9";
const voiceName = "Jessica - Playful, Bright, Warm";
const modelId = "eleven_multilingual_v2";
const voiceSettings = {
  stability: 0.28,
  similarity_boost: 0.8,
  style: 0.36,
  use_speaker_boost: true,
  speed: 0.93,
};
const clips = [
  {
    id: "listen",
    text: "Ready?",
    file: "connected-speech-jessica-vo-listen.mp3",
    maxDurationSeconds: 0.83,
  },
  {
    id: "choice",
    text: "A, or B?",
    file: "connected-speech-jessica-vo-choice.mp3",
    maxDurationSeconds: 1.5,
  },
  {
    id: "decode",
    text: "Hear it?",
    file: "connected-speech-jessica-vo-decode.mp3",
    maxDurationSeconds: 1,
  },
  {
    id: "explanation",
    text: "B! Should have... should've.",
    file: "connected-speech-jessica-vo-explanation.mp3",
    maxDurationSeconds: 2.8,
  },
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
        const value = rawValue.replace(/^(["'])(.*)\1$/u, "$2");
        return [key, value];
      }),
  );
};

const outputPaths = clips.map((clip) => resolve(outputDirectory, clip.file));

if (
  process.env.FORCE_CONNECTED_SPEECH_VOICEOVER !== "1" &&
  existsSync(metadataPath) &&
  outputPaths.every((path) => existsSync(path))
) {
  console.log("Connected-speech voice-over files already exist; generation skipped.");
  process.exit(0);
}

const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;

if (!apiKey) {
  throw new Error(
    "ELEVENLABS_API_KEY is missing from the repository .env.local file.",
  );
}

mkdirSync(dirname(metadataPath), { recursive: true });
const generatedClips = [];
const forceGeneration = process.env.FORCE_CONNECTED_SPEECH_VOICEOVER === "1";

for (const [index, clip] of clips.entries()) {
  const outputPath = resolve(outputDirectory, clip.file);

  if (forceGeneration || !existsSync(outputPath)) {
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
          text: clip.text,
          model_id: modelId,
          voice_settings: voiceSettings,
          seed: 2026080517 + index,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `ElevenLabs voice-over generation failed for ${clip.id} (${response.status}): ${errorText}`,
      );
    }

    writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));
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
      outputPath,
    ],
    { encoding: "utf8" },
  );

  const durationSeconds = Number(probe.stdout.trim());
  if (probe.status !== 0 || !Number.isFinite(durationSeconds)) {
    throw new Error(probe.stderr || `Could not measure ${clip.id} voice-over.`);
  }

  if (durationSeconds > clip.maxDurationSeconds) {
    throw new Error(
      `${clip.id} voice-over is ${durationSeconds.toFixed(3)}s, longer than its ${clip.maxDurationSeconds.toFixed(2)}s timeline window.`,
    );
  }

  generatedClips.push({
    id: clip.id,
    text: clip.text,
    file: `audio/${clip.file}`,
    durationSeconds,
    maxDurationSeconds: clip.maxDurationSeconds,
  });
}

writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs API",
      voiceId,
      voiceName,
      model: modelId,
      settings: voiceSettings,
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      clips: generatedClips,
    },
    null,
    2,
  )}\n`,
);

console.log(
  `Created ${generatedClips.length} Jessica voice-over clips (${generatedClips.map((clip) => `${clip.id} ${clip.durationSeconds.toFixed(3)}s`).join(", ")}).`,
);
