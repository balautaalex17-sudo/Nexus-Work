import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const outputDirectory = resolve("public/audio");
const metadataPath = resolve(
  outputDirectory,
  "neednt-have-jessica-voiceover.json",
);

const voiceId = "cgSgspJ2msm6clMCkdW9";
const voiceName = "Jessica - Playful, Bright, Warm";
const modelId = "eleven_multilingual_v2";
const voiceSettings = {
  stability: 0.38,
  similarity_boost: 0.8,
  style: 0.32,
  use_speaker_boost: true,
  speed: 0.78,
};
const clips = [
  {
    id: "hook",
    text: "These look almost the same. They aren't.",
    file: "neednt-have-jessica-vo-hook.mp3",
  },
  {
    id: "setup",
    text: "Dinner was already covered.",
    file: "neednt-have-jessica-vo-setup.mp3",
  },
  {
    id: "needntHave",
    text: "You needn't have bought any food. You bought it, but it was unnecessary.",
    file: "neednt-have-jessica-vo-neednt-have.mp3",
  },
  {
    id: "didntNeedTo",
    text: "You didn't need to buy any food. There was no need. The action is not specified.",
    file: "neednt-have-jessica-vo-didnt-need-to.mp3",
  },
  {
    id: "comparison",
    text: "Same necessity. Different information about the action.",
    file: "neednt-have-jessica-vo-comparison.mp3",
  },
  {
    id: "quickCheckQuestion",
    text: "Which one proves food was bought?",
    file: "neednt-have-jessica-vo-check-question.mp3",
  },
  {
    id: "quickCheckAnswer",
    text: "A. Needn't have bought.",
    file: "neednt-have-jessica-vo-check-answer.mp3",
  },
  {
    id: "takeaway",
    text: "Needn't have: it happened. Didn't need to: we don't know.",
    file: "neednt-have-jessica-vo-takeaway.mp3",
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
    throw new Error(probe.stderr || `Could not measure ${path}.`);
  }

  return durationSeconds;
};

const readCache = () => {
  if (!existsSync(metadataPath)) {
    return null;
  }

  try {
    const cached = JSON.parse(readFileSync(metadataPath, "utf8"));
    if (
      cached.voiceId !== voiceId ||
      cached.model !== modelId ||
      JSON.stringify(cached.settings) !== JSON.stringify(voiceSettings) ||
      cached.playbackRate !== 1
    ) {
      return null;
    }

    return cached;
  } catch {
    return null;
  }
};

const writeMetadata = (generatedClips) => {
  mkdirSync(dirname(metadataPath), { recursive: true });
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
};

const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;

if (!apiKey) {
  throw new Error(
    "ELEVENLABS_API_KEY is missing from the repository .env.local file.",
  );
}

mkdirSync(outputDirectory, { recursive: true });
const cached = readCache();
const generatedClips = [];
const forceGeneration = process.env.FORCE_NEEDNT_HAVE_VOICEOVER === "1";

for (const [index, clip] of clips.entries()) {
  const outputPath = resolve(outputDirectory, clip.file);
  const cachedClip = cached?.clips?.find(
    (item) => item.id === clip.id && item.text === clip.text,
  );
  const canReuse =
    !forceGeneration &&
    cachedClip &&
    existsSync(outputPath) &&
    Math.abs(probeDuration(outputPath) - cachedClip.durationSeconds) < 0.02;

  if (!canReuse) {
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
          seed: 2026081010 + index,
        }),
      },
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `ElevenLabs needn't-have voice generation failed for ${clip.id} (${response.status}): ${errorText}`,
      );
    }

    writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));
  }

  const durationSeconds = probeDuration(outputPath);
  generatedClips.push({
    id: clip.id,
    text: clip.text,
    file: `audio/${clip.file}`,
    durationSeconds,
  });
  writeMetadata(generatedClips);
}

console.log(
  `Created or verified ${generatedClips.length} slow Jessica cues (${generatedClips
    .map((clip) => `${clip.id} ${clip.durationSeconds.toFixed(3)}s`)
    .join(", ")}).`,
);
