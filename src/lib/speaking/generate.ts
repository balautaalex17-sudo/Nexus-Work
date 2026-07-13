import "server-only";

import { z } from "zod";
import { chatJson, generationModelFor, OpenRouterError } from "@/lib/gemini/client";
import { buildPrompt } from "@/lib/gemini/prompts";
import { generateExamPhotos } from "@/lib/speaking/imagegen";
import { assignBritishVoices } from "@/lib/listening/voices";
import { examVoiceLocale } from "@/lib/exams/registry";
import {
  exerciseSchema,
  examSchema,
  integratedSourceZod,
  type Exam,
  type Exercise,
  type PartId,
} from "@/lib/exercises/types";

// Most speaking seeds are small (a conversational frame, not a transcript), so
// the shared 35s budget is ample. `minMs` raises the floor for the TOEFL
// integrated task, which emits a passage + lecture and needs the longer budget
// the listening generators use; the env override still wins when set higher.
function generationSignal(minMs = 0) {
  const ms = Number(process.env.AI_GENERATION_TIMEOUT_MS ?? "35000");
  const base = Number.isFinite(ms) && ms > 0 ? ms : 35000;
  return AbortSignal.timeout(Math.max(base, minMs));
}

// A timeout means the model call exceeded the (generous) budget — retrying with
// the same budget just doubles the user's wait and rarely succeeds, so we stop
// the retry loop instead of running a second full-length attempt. Mirrors the
// listening generators' short-circuit.
function isTimeoutAbort(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") return true;
  return /aborted|timed?\s*out/i.test(error.message);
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
        model: generationModelFor(attempt),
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
      if (isTimeoutAbort(error) && attempt > 0) break;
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
        model: generationModelFor(attempt),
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
      if (isTimeoutAbort(error) && attempt > 0) break;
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

// ── Part 3 — collaborative task seed (central question + 5 prompts + decision) ───

const rawSpeakingPart3Zod = z.object({
  type: z.literal("speaking_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  peerPersona: z.string().min(1),
  centralQuestion: z.string().min(1),
  collaborativeInstruction: z.string().min(1),
  prompts: z.array(z.string().min(1)).length(5),
  decisionQuestion: z.string().min(1),
});

function normalizeSpeakingPart3(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  // Keep prompts as-is (trimmed/filtered) — do NOT pad: a wrong count must fail
  // so the retry regenerates a valid 5-prompt task.
  const prompts = (Array.isArray(root.prompts) ? root.prompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "speaking_part3",
    exam,
    examinerPersona: str(root.examinerPersona, "a warm, encouraging Cambridge oral examiner"),
    peerPersona: str(
      root.peerPersona,
      "a friendly fellow candidate who shares opinions and asks what you think",
    ),
    centralQuestion: str(root.centralQuestion),
    collaborativeInstruction: str(root.collaborativeInstruction),
    prompts,
    decisionQuestion: str(root.decisionQuestion),
  };
}

async function generateSpeakingPart3({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawSpeakingPart3Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "speaking_part3", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON with EXACTLY five short prompt phrases in 'prompts'.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawSpeakingPart3Zod.parse(normalizeSpeakingPart3(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── Part 4 — discussion seed (Part-1 shape, deeper content) ─────────────────────

const rawSpeakingPart4Zod = z.object({
  type: z.literal("speaking_part4"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeSpeakingPart4(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "speaking_part4",
    exam,
    examinerPersona: str(root.examinerPersona, "a warm, encouraging Cambridge oral examiner"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length
      ? themes
      : ["society and change", "technology", "work and life", "the future"],
  };
}

async function generateSpeakingPart4({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawSpeakingPart4Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "speaking_part4", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawSpeakingPart4Zod.parse(normalizeSpeakingPart4(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── IELTS Speaking Part 1 — interview seed (examiner-led, familiar topics) ───────

const rawIeltsSpeakingPart1Zod = z.object({
  type: z.literal("ielts_speaking_part1"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeIeltsSpeakingPart1(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "ielts_speaking_part1",
    exam,
    examinerPersona: str(root.examinerPersona, "a calm, professional IELTS examiner"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length ? themes : ["hometown", "work or studies", "free time", "food"],
  };
}

async function generateIeltsSpeakingPart1({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawIeltsSpeakingPart1Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "ielts_speaking_part1", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawIeltsSpeakingPart1Zod.parse(normalizeIeltsSpeakingPart1(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── IELTS Speaking Part 2 — cue-card long turn (topic card + bullets, no photos) ─

const rawIeltsSpeakingPart2Zod = z.object({
  type: z.literal("ielts_speaking_part2"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

function normalizeIeltsSpeakingPart2(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  // Keep bullets as-is (trimmed/filtered) — do NOT pad: a wrong count must fail
  // so the retry regenerates a valid cue card.
  const bulletPrompts = (Array.isArray(root.bulletPrompts) ? root.bulletPrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "ielts_speaking_part2",
    exam,
    topicCard: str(root.topicCard),
    bulletPrompts,
    roundOffQuestion: str(root.roundOffQuestion),
  };
}

async function generateIeltsSpeakingPart2({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawIeltsSpeakingPart2Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "ielts_speaking_part2", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON with a 'Describe ...' topicCard, 3-4 short bulletPrompts, and one roundOffQuestion.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawIeltsSpeakingPart2Zod.parse(normalizeIeltsSpeakingPart2(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── IELTS Speaking Part 3 — two-way discussion seed (Part-1 shape, abstract) ─────

const rawIeltsSpeakingPart3Zod = z.object({
  type: z.literal("ielts_speaking_part3"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeIeltsSpeakingPart3(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "ielts_speaking_part3",
    exam,
    examinerPersona: str(root.examinerPersona, "a calm, professional IELTS examiner"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length
      ? themes
      : ["society and change", "the economy", "technology", "the future"],
  };
}

async function generateIeltsSpeakingPart3({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawIeltsSpeakingPart3Zod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "ielts_speaking_part3", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawIeltsSpeakingPart3Zod.parse(normalizeIeltsSpeakingPart3(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── DELE Speaking — Monólogo (Spanish long turn, cue-card shape) ────────────────

const rawDeleSpeakingMonologoZod = z.object({
  type: z.literal("dele_speaking_monologo"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

function normalizeDeleSpeakingMonologo(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const bulletPrompts = (Array.isArray(root.bulletPrompts) ? root.bulletPrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "dele_speaking_monologo",
    exam,
    topicCard: str(root.topicCard),
    bulletPrompts,
    roundOffQuestion: str(root.roundOffQuestion),
  };
}

async function generateDeleSpeakingMonologo({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDeleSpeakingMonologoZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "dele_speaking_monologo", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON in Spanish with a topicCard, 3-4 short bulletPrompts, and one roundOffQuestion.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawDeleSpeakingMonologoZod.parse(normalizeDeleSpeakingMonologo(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── DELE Speaking — Descripción de foto (one Spanish photo + conversation) ──────

const rawDeleSpeakingPhotoZod = z.object({
  type: z.literal("dele_speaking_photo"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  theme: z.string().min(1),
  longTurnInstruction: z.string().min(1),
  followUpQuestion: z.string().min(1),
  imagePrompts: z.array(z.string().min(1)).length(1),
});

function normalizeDeleSpeakingPhoto(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const imagePrompts = (Array.isArray(root.imagePrompts) ? root.imagePrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "dele_speaking_photo",
    exam,
    theme: str(root.theme),
    longTurnInstruction: str(root.longTurnInstruction),
    followUpQuestion: str(root.followUpQuestion),
    imagePrompts,
  };
}

async function generateDeleSpeakingPhoto({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDeleSpeakingPhotoZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "dele_speaking_photo", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON in Spanish with exactly one imagePrompt describing a single everyday scene.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawDeleSpeakingPhotoZod.parse(normalizeDeleSpeakingPhoto(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }

  // Generate (and cache) the single photo. On failure the url is "" → the
  // component degrades to showing the prompt as a text scene description.
  const photos = await generateExamPhotos(validated.imagePrompts);

  return exerciseSchema.parse({
    type: "dele_speaking_photo",
    exam,
    title: validated.title,
    topic: validated.topic,
    theme: validated.theme,
    longTurnInstruction: validated.longTurnInstruction,
    followUpQuestion: validated.followUpQuestion,
    images: photos.map((photo) => ({ prompt: photo.prompt, url: photo.url })),
  });
}

// ── DELF Speaking — Monologue suivi (French long turn, cue-card shape) ──────────

const rawDelfSpeakingMonologueZod = z.object({
  type: z.literal("delf_speaking_monologue"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

function normalizeDelfSpeakingMonologue(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const bulletPrompts = (Array.isArray(root.bulletPrompts) ? root.bulletPrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "delf_speaking_monologue",
    exam,
    topicCard: str(root.topicCard),
    bulletPrompts,
    roundOffQuestion: str(root.roundOffQuestion),
  };
}

async function generateDelfSpeakingMonologue({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDelfSpeakingMonologueZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "delf_speaking_monologue", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON in French with a topicCard, 3-4 short bulletPrompts, and one roundOffQuestion.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawDelfSpeakingMonologueZod.parse(normalizeDelfSpeakingMonologue(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── DELF Speaking — Exercice en interaction (examiner-led French discussion) ─────

const rawDelfSpeakingInteractionZod = z.object({
  type: z.literal("delf_speaking_interaction"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeDelfSpeakingInteraction(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "delf_speaking_interaction",
    exam,
    examinerPersona: str(root.examinerPersona, "un examinateur du DELF, calme et bienveillant"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length
      ? themes
      : ["la vie quotidienne", "les loisirs", "les projets", "la société"],
  };
}

async function generateDelfSpeakingInteraction({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDelfSpeakingInteractionZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "delf_speaking_interaction", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawDelfSpeakingInteractionZod.parse(normalizeDelfSpeakingInteraction(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── Goethe Speaking — Monolog (German long turn, cue-card shape) ─────────────────

const rawGoetheSpeakingMonologZod = z.object({
  type: z.literal("goethe_speaking_monolog"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  topicCard: z.string().min(1),
  bulletPrompts: z.array(z.string().min(1)).min(3).max(5),
  roundOffQuestion: z.string().min(1),
});

function normalizeGoetheSpeakingMonolog(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const bulletPrompts = (Array.isArray(root.bulletPrompts) ? root.bulletPrompts : [])
    .map((p) => str(p).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "goethe_speaking_monolog",
    exam,
    topicCard: str(root.topicCard),
    bulletPrompts,
    roundOffQuestion: str(root.roundOffQuestion),
  };
}

async function generateGoetheSpeakingMonolog({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawGoetheSpeakingMonologZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "goethe_speaking_monolog", { excludeTitles, excludeTopics }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON in German with a topicCard, 3-4 short bulletPrompts, and one roundOffQuestion.");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawGoetheSpeakingMonologZod.parse(normalizeGoetheSpeakingMonolog(parsed, exam));
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── Goethe Speaking — Gespräch (examiner-led German discussion) ──────────────────

const rawGoetheSpeakingInteractionZod = z.object({
  type: z.literal("goethe_speaking_interaction"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  examinerPersona: z.string().min(1),
  openingQuestion: z.string().min(1),
  questionThemes: z.array(z.string().min(1)).min(1),
});

function normalizeGoetheSpeakingInteraction(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  const themes = (Array.isArray(root.questionThemes) ? root.questionThemes : [])
    .map((t) => str(t).trim())
    .filter(Boolean);
  return {
    ...root,
    type: "goethe_speaking_interaction",
    exam,
    examinerPersona: str(root.examinerPersona, "eine Prüferin des Goethe-Instituts, ruhig und freundlich"),
    openingQuestion: str(root.openingQuestion),
    questionThemes: themes.length
      ? themes
      : ["der Alltag", "die Freizeit", "die Zukunftspläne", "die Gesellschaft"],
  };
}

async function generateGoetheSpeakingInteraction({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawGoetheSpeakingInteractionZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "goethe_speaking_interaction", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1500,
        signal: generationSignal(),
      });
      validated = rawGoetheSpeakingInteractionZod.parse(
        normalizeGoetheSpeakingInteraction(parsed, exam),
      );
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── TOEFL Speaking — Independent (single prepared monologue) ─────────────────────

const rawToeflSpeakingIndependentZod = z.object({
  type: z.literal("toefl_speaking_independent"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  prompt: z.string().min(1),
  examinerPersona: z.string().min(1),
});

function normalizeToeflSpeakingIndependent(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;
  return {
    ...root,
    type: "toefl_speaking_independent",
    exam,
    prompt: str(root.prompt),
    examinerPersona: str(root.examinerPersona, "a calm, professional TOEFL examiner"),
  };
}

async function generateToeflSpeakingIndependent({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawToeflSpeakingIndependentZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "toefl_speaking_independent", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.8,
        topP: 0.9,
        maxTokens: 1200,
        signal: generationSignal(),
      });
      validated = rawToeflSpeakingIndependentZod.parse(
        normalizeToeflSpeakingIndependent(parsed, exam),
      );
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }
  return exerciseSchema.parse(validated);
}

// ── TOEFL Speaking — Integrated (read + listen, then a single spoken response) ──

const rawToeflSpeakingIntegratedZod = z.object({
  type: z.literal("toefl_speaking_integrated"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  prompt: z.string().min(1),
  examinerPersona: z.string().min(1),
  // Reuse the canonical shape so this generator can't drift from the exercise
  // schema's integratedSource definition.
  integratedSource: integratedSourceZod,
});

async function generateToeflSpeakingIntegrated({
  exam,
  excludeTitles,
  excludeTopics,
}: GenerateSpeakingParams): Promise<Exercise> {
  let validated: z.infer<typeof rawToeflSpeakingIntegratedZod> | null = null;
  let lastError = "Unknown speaking generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "toefl_speaking_integrated", { excludeTitles, excludeTopics }) +
        "\nFollow the JSON contract exactly. Do not omit required fields.";
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 3000,
        // Passage + lecture + relations is a large payload; give it the same 90s
        // floor the listening generators use so a slow model doesn't hard-fail.
        signal: generationSignal(90000),
      });
      const root = isRecord(parsed) && isRecord(parsed.exercise) ? parsed.exercise : parsed;
      validated = rawToeflSpeakingIntegratedZod.parse({
        ...(isRecord(root) ? root : {}),
        type: "toefl_speaking_integrated",
        exam,
      });
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate speaking exercise: ${lastError}`);
  }

  // Bake an en-US voice onto the lecture speaker (stable audio cache on replay).
  const [withVoice] = await assignBritishVoices(
    [{ speakers: [validated.integratedSource.lectureSpeaker] }],
    { variation: "best", locale: examVoiceLocale(exam) },
  );
  const lectureSpeaker = withVoice.speakers[0];

  return exerciseSchema.parse({
    ...validated,
    integratedSource: {
      ...validated.integratedSource,
      lectureSpeaker,
      // The lecture has a single speaker; pin every line to it so the baked voice
      // resolves (audioJobs matches lines by speakerId — a divergent id would
      // fall back to a generic en-GB narrator).
      lectureLines: validated.integratedSource.lectureLines.map((line) => ({
        ...line,
        speakerId: lectureSpeaker.id,
      })),
    },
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
    case "speaking_part3":
      return generateSpeakingPart3(params);
    case "speaking_part4":
      return generateSpeakingPart4(params);
    case "ielts_speaking_part1":
      return generateIeltsSpeakingPart1(params);
    case "ielts_speaking_part2":
      return generateIeltsSpeakingPart2(params);
    case "ielts_speaking_part3":
      return generateIeltsSpeakingPart3(params);
    case "dele_speaking_monologo":
      return generateDeleSpeakingMonologo(params);
    case "dele_speaking_photo":
      return generateDeleSpeakingPhoto(params);
    case "delf_speaking_monologue":
      return generateDelfSpeakingMonologue(params);
    case "delf_speaking_interaction":
      return generateDelfSpeakingInteraction(params);
    case "goethe_speaking_monolog":
      return generateGoetheSpeakingMonolog(params);
    case "goethe_speaking_interaction":
      return generateGoetheSpeakingInteraction(params);
    case "toefl_speaking_independent":
      return generateToeflSpeakingIndependent(params);
    case "toefl_speaking_integrated":
      return generateToeflSpeakingIntegrated(params);
    default:
      throw new Error(`Unsupported speaking part: ${part}`);
  }
}
