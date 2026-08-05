import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const metadataPath = resolve(
  "public/audio/connected-speech-jessica-voiceover.json",
);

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
    .replace(/\bshouldve\b/gu, "should have")
    .replace(/\bbee\b/gu, "b");

if (!existsSync(metadataPath)) {
  throw new Error(`Missing voice-over metadata: ${metadataPath}`);
}

const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;

if (!apiKey) {
  throw new Error("ELEVENLABS_API_KEY is required for voice-over verification.");
}

const results = [];

for (const clip of metadata.clips) {
  const audioPath = resolve("public", clip.file);
  if (!existsSync(audioPath)) {
    throw new Error(`Missing voice-over clip: ${audioPath}`);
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

  const response = await fetch(
    "https://api.elevenlabs.io/v1/speech-to-text",
    {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: form,
    },
  );

  if (!response.ok) {
    throw new Error(
      `Voice-over recognition failed for ${clip.id} (${response.status}): ${await response.text()}`,
    );
  }

  const recognition = await response.json();
  const expected = normalize(clip.text);
  const recognized = normalize(recognition.text ?? "");

  if (recognized !== expected) {
    throw new Error(
      `${clip.id} voice-over mismatch: expected ${JSON.stringify(expected)}, received ${JSON.stringify(recognition.text)}`,
    );
  }

  results.push({
    id: clip.id,
    expected: clip.text,
    recognized: recognition.text,
    durationSeconds: clip.durationSeconds,
  });
}

console.log(JSON.stringify(results));
