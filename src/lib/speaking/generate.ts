import "server-only";

import { z } from "zod";
import { chatJson, OpenRouterError } from "@/lib/gemini/client";
import { buildPrompt } from "@/lib/gemini/prompts";
import { generateExamPhotos } from "@/lib/speaking/imagegen";
import {
  exerciseSchema,
  examSchema,
  type Exam,
  type Exercise,
  type PartId,
} from "@/lib/exercises/types";

// Speaking seeds are small (a conversational frame, not a transcript), so the
// shared 35s budget is ample.
function generationSignal() {
  const ms = Number(process.env.AI_GENERATION_TIMEOUT_MS ?? "35000");
  return AbortSignal.timeout(Number.isFinite(ms) && ms > 0 ? ms : 35000);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : String(value ?? fallback);
}

interface GenerateSpeakingParams {
  exam: Exam;
  excludeTitles: string[];
  excludeTopics: string[];
}

// ── Part 1 — interview seed ────────────────────────────────────────────────────

const rawSpeakingPart1Zod = z.object({
  type: z.literal("speaking_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeSpeakingPart1(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "speaking_part1",
    exam,
    examinerPersona: str(root.examinerPersona, "a warm, encouraging Cambridge oral examiner"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length ? themes : ["hometown", "daily routine", "free time", "future plans"],
  };
}

async function generateSpeakingPart1({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawSpeakingPart1Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "speaking_part1", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawSpeakingPart1Zod.parse(normalizeSpeakingPart1(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── Part 2 — long-turn seed (model emits image PROMPTS; we generate the photos) ──

const rawSpeakingPart2Zod = z.object({
  type: z.literal("speaking_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  theme: z.string().min(1),
  longTurnInstruction: z.string().min(1),
  followUpQuestion: z.string().min(1),
  imagePrompts: z.array(z.string().min(1)).length(2),
});

function normalizeSpeakingPart2(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const imagePrompts = (Array.isArray(root.imagePrompts) ? root.imagePrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "speaking_part2",
    exam,
    theme: str(root.theme),
    longTurnInstruction: str(root.longTurnInstruction),
    followUpQuestion: str(root.followUpQuestion),
    imagePrompts,
  };
}

async function generateSpeakingPart2({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawSpeakingPart2Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "speaking_part2", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON with exactly two imagePrompts describing two contrasting everyday scenes.");
      const parsed = await chatJson<unknown>({
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawSpeakingPart2Zod.parse(normalizeSpeakingPart2(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }

  // Generate (and cache) the two photos. On failure each url is "" → the
  // component degrades to showing the prompt as a text scene description.
  const photos = await generateExamPhotos(validated.imagePrompts);

  return exerciseSchema.parse({
    type: "speaking_part2",
    exam,
    title: validated.title,
    topic: validated.topic,
    theme: validated.theme,
    longTurnInstruction: validated.longTurnInstruction,
    followUpQuestion: validated.followUpQuestion,
    images: photos.map((photo) => ({ prompt: photo.prompt, url: photo.url })),
  });
}

// ── Dispatcher ─────────────────────────────────────────────────────────────────

export async function generateSpeaking(
  part: PartId,
  params: GenerateSpeakingParams,
): Promise<Exercise> {
  switch (part) {
    case "speaking_part1":
      return generateSpeakingPart1(params);
    case "speaking_part2":
      return generateSpeakingPart2(params);
    default:
      throw new Error(`Unsupported speaking part: ${part}`);
  }
}
