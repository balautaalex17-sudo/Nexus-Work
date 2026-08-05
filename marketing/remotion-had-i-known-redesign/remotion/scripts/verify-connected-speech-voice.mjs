import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, resolve } from "node:path";

const projectRoot = resolve("../../..");
const envPath = resolve(projectRoot, ".env.local");
const audioPath = resolve("public/audio/connected-speech-jessica-full.mp3");
const metadataPath = resolve("public/audio/connected-speech-jessica.json");
const transcript = "I should've told you earlier.";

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

if (!existsSync(audioPath)) {
  throw new Error(`Missing generated voice file: ${audioPath}`);
}

const env = { ...readEnvFile(envPath), ...process.env };
const apiKey = env.ELEVENLABS_API_KEY;

if (!apiKey) {
  throw new Error("ELEVENLABS_API_KEY is required for voice verification.");
}

const audioBytes = readFileSync(audioPath);
const makeAudioForm = () => {
  const form = new FormData();
  form.append(
    "file",
    new Blob([audioBytes], { type: "audio/mpeg" }),
    basename(audioPath),
  );
  return form;
};

const alignmentForm = makeAudioForm();
alignmentForm.append("text", transcript);

const alignmentResponse = await fetch(
  "https://api.elevenlabs.io/v1/forced-alignment",
  {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: alignmentForm,
  },
);

if (!alignmentResponse.ok) {
  throw new Error(
    `Forced alignment failed (${alignmentResponse.status}): ${await alignmentResponse.text()}`,
  );
}

const transcriptionForm = makeAudioForm();
transcriptionForm.append("model_id", "scribe_v2");
transcriptionForm.append("language_code", "eng");
transcriptionForm.append("tag_audio_events", "false");
transcriptionForm.append("diarize", "false");

const transcriptionResponse = await fetch(
  "https://api.elevenlabs.io/v1/speech-to-text",
  {
    method: "POST",
    headers: { "xi-api-key": apiKey },
    body: transcriptionForm,
  },
);

if (!transcriptionResponse.ok) {
  throw new Error(
    `Speech recognition failed (${transcriptionResponse.status}): ${await transcriptionResponse.text()}`,
  );
}

const alignment = await alignmentResponse.json();
const transcriptionResult = await transcriptionResponse.json();
const normalize = (value) =>
  value
    .toLowerCase()
    .replace(/[\u2019']/gu, "")
    .replace(/[^a-z]+/gu, " ")
    .trim();
const recognized = normalize(transcriptionResult.text ?? "");
const acceptedTranscripts = new Set([
  "i shouldve told you earlier",
  "i should have told you earlier",
]);

if (!acceptedTranscripts.has(recognized)) {
  throw new Error(
    `Speech recognition did not match the lesson transcript: ${JSON.stringify(transcriptionResult.text)}`,
  );
}

const words = alignment.words ?? [];
const normalizedWord = (word) => normalize(word.text).replaceAll(" ", "");
const shouldIndex = words.findIndex((word) =>
  ["shouldve", "shouldhave"].includes(normalizedWord(word)),
);
const toldIndex = words.findIndex(
  (word, index) => index > shouldIndex && normalizedWord(word) === "told",
);

if (shouldIndex < 0 || toldIndex < 0) {
  throw new Error("Could not locate should've told in the forced alignment.");
}

const shouldWord = words[shouldIndex];
const toldWord = words[toldIndex];
const durationSeconds = alignment.characters?.at(-1)?.end ?? toldWord.end;
const targetStartSeconds = Math.max(0, shouldWord.start - 0.035);
const targetEndSeconds = Math.min(durationSeconds, toldWord.end + 0.075);
const targetDurationSeconds = targetEndSeconds - targetStartSeconds;
const connectionGapSeconds = Math.max(0, toldWord.start - shouldWord.end);

if (durationSeconds < 1.05 || durationSeconds > 1.8) {
  throw new Error(
    `The ${durationSeconds.toFixed(3)}s take falls outside the 1.05-1.80s conversational review range.`,
  );
}

if (connectionGapSeconds > 0.09) {
  throw new Error(
    `Should've and told are separated by ${connectionGapSeconds.toFixed(3)}s; the delivery is not connected enough.`,
  );
}

mkdirSync(dirname(metadataPath), { recursive: true });
writeFileSync(
  metadataPath,
  `${JSON.stringify(
    {
      provider: "ElevenLabs API",
      voiceId: "cgSgspJ2msm6clMCkdW9",
      voiceName: "Jessica - Playful, Bright, Warm",
      model: "eleven_multilingual_v2",
      text: "I should\u2019ve told you earlier.",
      requestText: transcript,
      isolatedText: "should\u2019ve told",
      settings: {
        speed: 1.08,
        stability: 0.38,
        similarity: 0.78,
        styleExaggeration: 0.18,
        speakerBoost: true,
      },
      outputFormat: "MP3 44.1 kHz 128kbps",
      playbackRate: 1,
      durationSeconds,
      targetStartSeconds,
      targetEndSeconds,
      targetDurationSeconds,
      connectionGapSeconds,
      recognition: {
        model: "scribe_v2",
        transcript: transcriptionResult.text,
        languageCode: transcriptionResult.language_code,
        languageProbability: transcriptionResult.language_probability,
      },
      alignmentLoss: alignment.loss,
      wordRanges: words,
    },
    null,
    2,
  )}\n`,
);

console.log(
  JSON.stringify({
    durationSeconds,
    targetStartSeconds,
    targetDurationSeconds,
    connectionGapSeconds,
    recognized: transcriptionResult.text,
    alignmentLoss: alignment.loss,
  }),
);
