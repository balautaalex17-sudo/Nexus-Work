import "server-only";

import { z } from "zod";
import { chatJson, OpenRouterError } from "@/lib/gemini/client";
import { buildPrompt } from "@/lib/gemini/prompts";
import { assignBritishVoices } from "@/lib/listening/voices";
import {
  exerciseSchema,
  examSchema,
  type Exam,
  type Exercise,
  type PartId,
} from "@/lib/exercises/types";

const rawSpeakerZod = z.object({
  id: z.string().min(1),
  role: z.string().min(1),
});

const rawLineZod = z.object({
  speakerId: z.string().min(1),
  text: z.string().min(1),
});

interface GenerateListeningParams {
  exam: Exam;
  excludeTitles: string[];
  excludeTopics: string[];
}

function generationSignal() {
  const timeoutMs = Number(process.env.AI_GENERATION_TIMEOUT_MS ?? "35000");
  return AbortSignal.timeout(Number.isFinite(timeoutMs) ? timeoutMs : 35000);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ── Part 1 — eight short multiple-choice extracts ──────────────────────────────

const rawExtractZod = z.object({
  id: z.string().min(1),
  contextPrompt: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(4),
  lines: z.array(rawLineZod).min(1),
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(3),
  correctAnswer: z.string().min(1),
});

const rawListeningPart1Zod = z.object({
  type: z.literal("listening_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  extracts: z.array(rawExtractZod).length(8),
});

function normalizeListeningPart1Payload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const extracts = Array.isArray(root.extracts) ? root.extracts : [];
  const cleanedExtracts = extracts.map((extract, index) => {
    if (!isRecord(extract)) return extract;
    const speakers = Array.isArray(extract.speakers) ? extract.speakers : [];
    const lines = Array.isArray(extract.lines) ? extract.lines : [];
    const options = Array.isArray(extract.options) ? extract.options : [];
    return {
      ...extract,
      id: typeof extract.id === "string" && extract.id.trim() ? extract.id : `extract${index + 1}`,
      speakers: speakers.filter(isRecord).map((s, sIndex) => ({
        id: typeof s.id === "string" && s.id.trim() ? s.id : `S${sIndex + 1}`,
        role: typeof s.role === "string" && s.role.trim() ? s.role : "narrator",
      })),
      lines: lines.filter(isRecord).map((line) => ({
        speakerId: typeof line.speakerId === "string" ? line.speakerId : "S1",
        text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
      })),
      options: options.map((option) => (typeof option === "string" ? option : String(option ?? ""))),
    };
  });

  return {
    ...root,
    type: "listening_part1",
    exam,
    extracts: cleanedExtracts,
  };
}

async function generateListeningPart1({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart1Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part1", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON with exact key names and exactly 8 extracts.");

      const parsed = await chatJson<unknown>({
        prompt,
        temperature: 0.75,
        topP: 0.9,
        maxTokens: 12000,
        signal: generationSignal(),
      });

      validated = rawListeningPart1Zod.parse(normalizeListeningPart1Payload(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const extractsWithIds = validated.extracts.map((extract, index) => ({
    ...extract,
    id: `extract${index + 1}`,
  }));

  // Assign a random distinct British voice to each speaker for per-exercise
  // variety. Baked into the exercise so the audio cache stays stable on replay.
  const extractsWithVoices = await assignBritishVoices(extractsWithIds);

  return exerciseSchema.parse({
    type: "listening_part1",
    exam,
    title: validated.title,
    topic: validated.topic,
    extracts: extractsWithVoices,
  });
}

// ── Part 2 — sentence completion (one monologue, 10 gaps) ──────────────────────

const rawSentenceZod = z.object({
  textBefore: z.string(),
  textAfter: z.string(),
  answer: z.string().min(1),
});

const rawListeningPart2Zod = z.object({
  type: z.literal("listening_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speaker: rawSpeakerZod,
  lines: z.array(rawLineZod).min(1),
  sentences: z.array(rawSentenceZod).length(10),
});

function normalizeListeningPart2Payload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const rawSpeaker = isRecord(root.speaker) ? root.speaker : {};
  const speaker = {
    id: typeof rawSpeaker.id === "string" && rawSpeaker.id.trim() ? rawSpeaker.id : "S1",
    role:
      typeof rawSpeaker.role === "string" && rawSpeaker.role.trim()
        ? rawSpeaker.role
        : "narrator",
  };

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : speaker.id,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const sentences = (Array.isArray(root.sentences) ? root.sentences : [])
    .filter(isRecord)
    .map((s) => ({
      textBefore: typeof s.textBefore === "string" ? s.textBefore : String(s.textBefore ?? ""),
      textAfter: typeof s.textAfter === "string" ? s.textAfter : String(s.textAfter ?? ""),
      answer: typeof s.answer === "string" ? s.answer : String(s.answer ?? ""),
    }));

  return { ...root, type: "listening_part2", exam, speaker, lines, sentences };
}

async function generateListeningPart2({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart2Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part2", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: a single-speaker monologue in lines and exactly 10 sentences, each answer appearing verbatim in the monologue.");

      const parsed = await chatJson<unknown>({
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 14000,
        signal: generationSignal(),
      });

      validated = rawListeningPart2Zod.parse(normalizeListeningPart2Payload(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  // Bake one British voice onto the single monologue speaker.
  const [withVoice] = await assignBritishVoices([{ speakers: [validated.speaker] }]);
  const speaker = withVoice.speakers[0];

  return exerciseSchema.parse({
    type: "listening_part2",
    exam,
    title: validated.title,
    topic: validated.topic,
    speaker,
    lines: validated.lines,
    sentences: validated.sentences,
  });
}

// ── Part 3 — multiple matching (5 monologues, 8 options) ───────────────────────

const MATCH_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

const rawMatchExtractZod = z.object({
  id: z.string().min(1),
  speaker: rawSpeakerZod,
  lines: z.array(rawLineZod).min(1),
  correctOption: z.enum(["A", "B", "C", "D", "E", "F", "G", "H"]),
});

const rawListeningPart3Zod = z.object({
  type: z.literal("listening_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(rawMatchExtractZod).length(5),
});

// Coerce whatever the model emits for correctOption into a clean A-H letter:
// accept an exact option-text match, a leading letter, else fall back to A.
function letterForOption(raw: unknown, options: string[]): string {
  const s = String(raw ?? "").trim();
  const exact = options.findIndex((o) => o.toLowerCase() === s.toLowerCase());
  if (exact >= 0) return MATCH_LETTERS[exact] ?? "A";
  const m = /^([A-Ha-h])/.exec(s);
  if (m) return m[1].toUpperCase();
  return "A";
}

function normalizeListeningPart3Payload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const options = (Array.isArray(root.options) ? root.options : []).map((o) =>
    typeof o === "string" ? o : String(o ?? ""),
  );

  const extracts = (Array.isArray(root.extracts) ? root.extracts : [])
    .filter(isRecord)
    .map((extract, index) => {
      const rawSpeaker = isRecord(extract.speaker) ? extract.speaker : {};
      const speaker = {
        id: typeof rawSpeaker.id === "string" && rawSpeaker.id.trim() ? rawSpeaker.id : "S1",
        role:
          typeof rawSpeaker.role === "string" && rawSpeaker.role.trim()
            ? rawSpeaker.role
            : "narrator",
      };
      const lines = (Array.isArray(extract.lines) ? extract.lines : [])
        .filter(isRecord)
        .map((line) => ({
          speakerId:
            typeof line.speakerId === "string" && line.speakerId.trim()
              ? line.speakerId
              : speaker.id,
          text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
        }));
      return {
        id: typeof extract.id === "string" && extract.id.trim() ? extract.id : `extract${index + 1}`,
        speaker,
        lines,
        correctOption: letterForOption(extract.correctOption, options),
      };
    });

  return { ...root, type: "listening_part3", exam, options, extracts };
}

async function generateListeningPart3({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart3Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part3", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly 8 options, exactly 5 extracts, correctOption a single letter A-H, with no two extracts sharing the same letter.");

      const parsed = await chatJson<unknown>({
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 12000,
        signal: generationSignal(),
      });

      validated = rawListeningPart3Zod.parse(normalizeListeningPart3Payload(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  // Bake a distinct British voice per speaker across the five monologues.
  const withVoices = await assignBritishVoices(
    validated.extracts.map((extract, index) => ({
      id: `extract${index + 1}`,
      lines: extract.lines,
      correctOption: extract.correctOption,
      speakers: [extract.speaker],
    })),
  );
  const extracts = withVoices.map((extract) => ({
    id: extract.id,
    speaker: extract.speakers[0],
    lines: extract.lines,
    correctOption: extract.correctOption,
  }));

  return exerciseSchema.parse({
    type: "listening_part3",
    exam,
    title: validated.title,
    topic: validated.topic,
    options: validated.options,
    extracts,
  });
}

// ── Dispatcher ─────────────────────────────────────────────────────────────────

export async function generateListening(
  part: PartId,
  params: GenerateListeningParams,
): Promise<Exercise> {
  switch (part) {
    case "listening_part1":
      return generateListeningPart1(params);
    case "listening_part2":
      return generateListeningPart2(params);
    case "listening_part3":
      return generateListeningPart3(params);
    default:
      throw new Error(`Unsupported listening part: ${part}`);
  }
}
