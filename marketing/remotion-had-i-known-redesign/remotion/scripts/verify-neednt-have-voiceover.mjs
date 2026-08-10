import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const audioPath = resolve("public/audio/neednt-have-eliza-voiceover.mp3");
const metadataPath = resolve("public/audio/neednt-have-eliza-voiceover.json");

const readEnvFile = (path) =>
  Object.fromEntries(
    (existsSync(path) ? readFileSync(path, "utf8") : "")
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

const normalize = (value) =>
  value
    .toLowerCase()
    .replace(/[\u2019']/gu, "")
    .replace(/[^a-z]+/gu, " ")
    .trim()
    .replace(/\bneed not\b/gu, "neednt")
    .replace(/\bdid not\b/gu, "didnt")
    .replace(/\bdoes not\b/gu, "doesnt");

if (!existsSync(audioPath) || !existsSync(metadataPath)) {
  throw new Error("The assembled Eliza voice-over and metadata are required.");
}

const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
if (
  metadata.voiceId !== "ut2XM2wJyIZLTtW6lFzZ" ||
  metadata.model !== "eleven_multilingual_v2" ||
  metadata.settings?.speed !== 0.97 ||
  metadata.sourceScripts?.pauseCue !== "Pause and choose." ||
  metadata.playbackRate !== 1 ||
  metadata.compositionDurationFrames !== 810
) {
  throw new Error("Needn't-have voice-over does not match the approved Eliza profile.");
}

const probe = spawnSync(
  "ffprobe",
  [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_name,sample_rate,channels",
    "-of",
    "json",
    audioPath,
  ],
  { encoding: "utf8" },
);
if (probe.status !== 0) {
  throw new Error(probe.stderr || "Could not inspect the Eliza voice-over.");
}

const media = JSON.parse(probe.stdout);
const stream = media.streams[0];
const durationSeconds = Number(media.format.duration);
if (
  stream?.codec_name !== "mp3" ||
  stream?.sample_rate !== "44100" ||
  stream?.channels !== 1 ||
  Math.abs(durationSeconds - metadata.durationSeconds) > 0.02 ||
  durationSeconds < 26.45 ||
  durationSeconds > 26.6
) {
  throw new Error(`Eliza voice-over failed media validation: ${probe.stdout}`);
}

const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;
if (!apiKey) {
  throw new Error("ELEVENLABS_API_KEY is required for voice-over verification.");
}

const form = new FormData();
form.append(
  "file",
  new Blob([readFileSync(audioPath)], { type: "audio/mpeg" }),
  basename(audioPath),
);
form.append("model_id", "scribe_v2");
form.append("language_code", "eng");
form.append("tag_audio_events", "false");
form.append("diarize", "false");
form.append("timestamps_granularity", "word");

const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
  method: "POST",
  headers: { "xi-api-key": apiKey },
  body: form,
});
if (!response.ok) {
  throw new Error(
    `Voice-over recognition failed (${response.status}): ${await response.text()}`,
  );
}

const recognition = await response.json();
if (normalize(recognition.text ?? "") !== normalize(metadata.script)) {
  throw new Error(
    `Eliza voice-over mismatch: received ${JSON.stringify(recognition.text)}`,
  );
}

const words = (recognition.words ?? []).filter((word) => word.type === "word");
const pauseWordIndex = words.findIndex((word) => normalize(word.text) === "pause");
const chooseWord = words
  .slice(pauseWordIndex + 1)
  .find((word) => normalize(word.text) === "choose");
const answerWord = words
  .slice(pauseWordIndex + 1)
  .find((word) => normalize(word.text) === "a");
const decisionHoldSeconds = Number(answerWord?.start) - Number(chooseWord?.end);

if (
  pauseWordIndex < 0 ||
  !chooseWord ||
  !answerWord ||
  !Number.isFinite(decisionHoldSeconds) ||
  decisionHoldSeconds < 3.1 ||
  decisionHoldSeconds > 3.6
) {
  throw new Error(
    `The spoken participation cue or decision hold is invalid: ${JSON.stringify({
      pauseWordIndex,
      chooseWord,
      answerWord,
      decisionHoldSeconds,
    })}`,
  );
}

console.log(
  JSON.stringify({
    durationSeconds,
    decisionHoldSeconds,
    recognized: recognition.text,
    voice: metadata.voiceName,
  }),
);
