import "server-only";

import { z } from "zod";
import { chatJson, generationModelFor, OpenRouterError } from "@/lib/gemini/client";
import { buildPrompt } from "@/lib/gemini/prompts";
import { assignBritishVoices } from "@/lib/listening/voices";
import { examVoiceLocale } from "@/lib/exams/registry";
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
  teacherGuidance?: string;
}

// Listening transcripts (a ~500-word monologue/interview + items) are far
// larger than reading/use-of-english items and may run on a slower configured
// model, so they need a more generous budget than the shared 35s
// AI_GENERATION_TIMEOUT_MS — that global cap was aborting valid-but-slow
// listening generations and surfacing "operation aborted due to timeout".
const LISTENING_GENERATION_TIMEOUT_MS = (() => {
  const raw = Number(process.env.LISTENING_GENERATION_TIMEOUT_MS ?? "90000");
  return Number.isFinite(raw) && raw > 0 ? raw : 90000;
})();

function generationSignal() {
  return AbortSignal.timeout(LISTENING_GENERATION_TIMEOUT_MS);
}

// A timeout means the model call exceeded the (generous) budget — retrying with
// the same budget just doubles the user's wait and rarely succeeds, so we stop
// the retry loop instead of running a second full-length attempt.
function isTimeoutAbort(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") return true;
  return /aborted|timed?\s*out/i.test(error.message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function spokenWordCount(lines: { text: string }[]): number {
  return lines.reduce(
    (sum, line) => sum + line.text.trim().split(/\s+/).filter(Boolean).length,
    0,
  );
}

// Reorder MC options so the correct one is not pinned to a fixed position.
// The renderer labels A/B/C by array index, but scoring keys off the option
// STRING (see validators.ts), so reordering is safe and breaks degenerate
// all-same-letter answer keys (a documented bake-off failure mode).
function shuffle<T>(values: T[]): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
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
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart1Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part1", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON with exact key names and exactly 8 extracts.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.75,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawListeningPart1Zod.parse(normalizeListeningPart1Payload(parsed, exam));
      // First-attempt quality guard (retries once, then accepts what we have):
      // each extract should be a short ~60-100 word turn, not a long narrative.
      if (attempt === 0 && validated.extracts.some((e) => spokenWordCount(e.lines) > 160)) {
        throw new Error("Listening Part 1 extract transcript runs too long.");
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const extractsWithIds = validated.extracts.map((extract, index) => ({
    ...extract,
    id: `extract${index + 1}`,
    // Vary the correct option's position across the 8 extracts.
    options: shuffle(extract.options),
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
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart2Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part2", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: a single-speaker monologue in lines and exactly 10 sentences, each answer appearing verbatim in the monologue.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawListeningPart2Zod.parse(normalizeListeningPart2Payload(parsed, exam));
      // First-attempt word-band guard (target ~450-550 words; generous bounds).
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 300 || words > 700) {
          throw new Error(`Listening Part 2 monologue is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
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
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart3Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part3", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly 8 options, exactly 5 extracts, correctOption a single letter A-H, with no two extracts sharing the same letter.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawListeningPart3Zod.parse(normalizeListeningPart3Payload(parsed, exam));
      // First-attempt guards: each speaker must match a DIFFERENT option (one
      // per speaker, each used once), and each monologue stays ~55-80 words.
      if (attempt === 0) {
        const letters = new Set(validated.extracts.map((e) => e.correctOption));
        if (letters.size < validated.extracts.length) {
          throw new Error("Listening Part 3 reuses the same option letter for more than one speaker.");
        }
        if (validated.extracts.some((e) => spokenWordCount(e.lines) > 130)) {
          throw new Error("Listening Part 3 monologue runs too long.");
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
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

// ── Part 4 — multiple choice over an interview (2 speakers, 7 questions) ────────

const rawQuestionZod = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(3),
  correctAnswer: z.string().min(1),
});

const rawListeningPart4Zod = z.object({
  type: z.literal("listening_part4"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).length(2),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawQuestionZod).length(7),
});

// Pin correctAnswer to one of the three option strings: accept an exact match,
// a leading A/B/C letter, else leave as-is (a generation defect the retry guards).
function resolveCorrectAnswer(raw: unknown, options: string[]): string {
  const s = String(raw ?? "").trim();
  const exact = options.find((o) => o.toLowerCase() === s.toLowerCase());
  if (exact) return exact;
  const m = /^([A-Ca-c])(?:[).:\s-]|$)/.exec(s);
  if (m) {
    const idx = m[1].toUpperCase().charCodeAt(0) - 65;
    if (options[idx]) return options[idx];
  }
  return s;
}

function normalizeListeningPart4Payload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role:
        typeof s.role === "string" && s.role.trim()
          ? s.role
          : i === 0
            ? "interviewer"
            : "guest",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim()
        ? line.speakerId
        : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "listening_part4", exam, speakers, lines, questions };
}

async function generateListeningPart4({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawListeningPart4Zod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "listening_part4", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly two speakers, exactly 7 questions with 3 options each, correctAnswer exactly matching one of that question's options.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawListeningPart4Zod.parse(normalizeListeningPart4Payload(parsed, exam));
      // First-attempt word-band guard (target ~450-550 words; generous bounds).
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 300 || words > 700) {
          throw new Error(`Listening Part 4 interview is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  // Bake two distinct, best-fitted British voices (interviewer + guest). The
  // interview uses the curated best pair rather than the full random roster.
  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
  });
  const speakers = withVoices.speakers;

  return exerciseSchema.parse({
    type: "listening_part4",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers,
    lines: validated.lines,
    // Vary the correct option's position across the 7 questions.
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── IELTS Listening — Completion (conversation/monologue, 10 gaps) ──────────────

const rawIeltsItemZod = z.object({
  textBefore: z.string(),
  textAfter: z.string(),
  answer: z.string().min(1),
});

const rawIeltsListeningCompletionZod = z.object({
  type: z.literal("ielts_listening_completion"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(2),
  lines: z.array(rawLineZod).min(1),
  items: z.array(rawIeltsItemZod).length(10),
});

function normalizeIeltsListeningCompletionPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "narrator" : "speaker",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const items = (Array.isArray(root.items) ? root.items : []).filter(isRecord).map((item) => ({
    textBefore: typeof item.textBefore === "string" ? item.textBefore : String(item.textBefore ?? ""),
    textAfter: typeof item.textAfter === "string" ? item.textAfter : String(item.textAfter ?? ""),
    answer: typeof item.answer === "string" ? item.answer : String(item.answer ?? ""),
  }));

  return { ...root, type: "ielts_listening_completion", exam, speakers, lines, items };
}

async function generateIeltsListeningCompletion({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawIeltsListeningCompletionZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "ielts_listening_completion", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-2 speakers, a recording in lines, and exactly 10 items whose answers appear verbatim in the lines.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawIeltsListeningCompletionZod.parse(
        normalizeIeltsListeningCompletionPayload(parsed, exam),
      );
      // First-attempt guards (a clean gen retries; a stubborn one still ships so
      // audio never hard-fails). (1) recording length; (2) every answer must be
      // spoken VERBATIM in the recording — the core IELTS-completion validity rule.
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 180 || words > 650) {
          throw new Error(`IELTS listening recording is ${words} words, outside the target band.`);
        }
        const spoken = validated.lines.map((l) => l.text).join(" ").toLowerCase();
        const missing = validated.items.filter(
          (it) => !spoken.includes(it.answer.trim().toLowerCase()),
        );
        if (missing.length > 0) {
          throw new Error(
            `IELTS listening completion: ${missing.length} answer(s) not spoken verbatim in the recording.`,
          );
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  // Bake distinct British voices across the 1-2 speakers.
  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }]);

  return exerciseSchema.parse({
    type: "ielts_listening_completion",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    items: validated.items,
  });
}

// ── IELTS Listening — Multiple Choice (monologue/discussion, 6 questions) ───────

const rawIeltsMcqQuestionZod = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(3).max(4),
  correctAnswer: z.string().min(1),
});

const rawIeltsListeningMcqZod = z.object({
  type: z.literal("ielts_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(3),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawIeltsMcqQuestionZod).length(6),
});

function normalizeIeltsListeningMcqPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "interviewer" : "speaker",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "ielts_listening_mcq", exam, speakers, lines, questions };
}

async function generateIeltsListeningMcq({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawIeltsListeningMcqZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "ielts_listening_mcq", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-3 speakers, a recording in lines, and exactly 6 questions with 3-4 options each, correctAnswer matching one option exactly.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawIeltsListeningMcqZod.parse(normalizeIeltsListeningMcqPayload(parsed, exam));
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 200 || words > 650) {
          throw new Error(`IELTS listening MCQ recording is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
  });

  return exerciseSchema.parse({
    type: "ielts_listening_mcq",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    // Vary the correct option's position across the 6 questions (scored by string).
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── DELE Listening — Multiple Choice (Spanish monologue/dialogue, 6 questions) ──

const rawDeleListeningMcqZod = z.object({
  type: z.literal("dele_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(3),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawIeltsMcqQuestionZod).length(6),
});

function normalizeDeleListeningMcqPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "narrador" : "interlocutor",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "dele_listening_mcq", exam, speakers, lines, questions };
}

async function generateDeleListeningMcq({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDeleListeningMcqZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "dele_listening_mcq", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-3 speakers, a Spanish recording in lines, and exactly 6 questions with 3-4 options each, correctAnswer matching one option exactly.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawDeleListeningMcqZod.parse(normalizeDeleListeningMcqPayload(parsed, exam));
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 200 || words > 650) {
          throw new Error(`DELE listening MCQ recording is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
    locale: examVoiceLocale(exam),
  });

  return exerciseSchema.parse({
    type: "dele_listening_mcq",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── DELE Listening — Matching (5 Spanish monologues, 8 options A-H) ─────────────

const rawDeleListeningMatchingZod = z.object({
  type: z.literal("dele_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(rawMatchExtractZod).length(5),
});

function normalizeDeleListeningMatchingPayload(payload: unknown, exam: Exam): unknown {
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
          typeof rawSpeaker.role === "string" && rawSpeaker.role.trim() ? rawSpeaker.role : "narrador",
      };
      const lines = (Array.isArray(extract.lines) ? extract.lines : [])
        .filter(isRecord)
        .map((line) => ({
          speakerId:
            typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : speaker.id,
          text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
        }));
      return {
        id: typeof extract.id === "string" && extract.id.trim() ? extract.id : `extract${index + 1}`,
        speaker,
        lines,
        correctOption: letterForOption(extract.correctOption, options),
      };
    });

  return { ...root, type: "dele_listening_matching", exam, options, extracts };
}

async function generateDeleListeningMatching({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDeleListeningMatchingZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "dele_listening_matching", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly 8 Spanish options, exactly 5 extracts, correctOption a single letter A-H, with no two extracts sharing the same letter.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawDeleListeningMatchingZod.parse(
        normalizeDeleListeningMatchingPayload(parsed, exam),
      );
      if (attempt === 0) {
        const letters = new Set(validated.extracts.map((e) => e.correctOption));
        if (letters.size < validated.extracts.length) {
          throw new Error("DELE listening matching reuses the same option letter for more than one speaker.");
        }
        if (validated.extracts.some((e) => spokenWordCount(e.lines) > 130)) {
          throw new Error("DELE listening matching monologue runs too long.");
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const withVoices = await assignBritishVoices(
    validated.extracts.map((extract, index) => ({
      id: `extract${index + 1}`,
      lines: extract.lines,
      correctOption: extract.correctOption,
      speakers: [extract.speaker],
    })),
    { locale: examVoiceLocale(exam) },
  );
  const extracts = withVoices.map((extract) => ({
    id: extract.id,
    speaker: extract.speakers[0],
    lines: extract.lines,
    correctOption: extract.correctOption,
  }));

  return exerciseSchema.parse({
    type: "dele_listening_matching",
    exam,
    title: validated.title,
    topic: validated.topic,
    options: validated.options,
    extracts,
  });
}

// ── DELF Listening — QCM (French monologue/dialogue, 6 questions) ───────────────

const rawDelfListeningMcqZod = z.object({
  type: z.literal("delf_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(3),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawIeltsMcqQuestionZod).length(6),
});

function normalizeDelfListeningMcqPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "narrateur" : "interlocuteur",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "delf_listening_mcq", exam, speakers, lines, questions };
}

async function generateDelfListeningMcq({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDelfListeningMcqZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "delf_listening_mcq", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-3 speakers, a French recording in lines, and exactly 6 questions with 3-4 options each, correctAnswer matching one option exactly.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawDelfListeningMcqZod.parse(normalizeDelfListeningMcqPayload(parsed, exam));
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 200 || words > 650) {
          throw new Error(`DELF listening MCQ recording is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
    locale: examVoiceLocale(exam),
  });

  return exerciseSchema.parse({
    type: "delf_listening_mcq",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── TOEFL Listening — Multiple Choice (lecture or campus conversation) ─────────
const rawToeflListeningMcqZod = z.object({
  type: z.literal("toefl_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(3),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawIeltsMcqQuestionZod).length(6),
});

function normalizeToeflListeningMcqPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "professor" : "student",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "toefl_listening_mcq", exam, speakers, lines, questions };
}

async function generateToeflListeningMcq({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawToeflListeningMcqZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "toefl_listening_mcq", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-3 speakers, an English lecture or campus conversation in lines, and exactly 6 questions with 3-4 options each, correctAnswer matching one option exactly.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawToeflListeningMcqZod.parse(normalizeToeflListeningMcqPayload(parsed, exam));
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 300 || words > 750) {
          throw new Error(`TOEFL listening MCQ recording is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
    locale: examVoiceLocale(exam),
  });

  return exerciseSchema.parse({
    type: "toefl_listening_mcq",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── DELF Listening — Associer (5 French monologues, 8 options A-H) ──────────────

const rawDelfListeningMatchingZod = z.object({
  type: z.literal("delf_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(rawMatchExtractZod).length(5),
});

function normalizeDelfListeningMatchingPayload(payload: unknown, exam: Exam): unknown {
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
          typeof rawSpeaker.role === "string" && rawSpeaker.role.trim() ? rawSpeaker.role : "narrateur",
      };
      const lines = (Array.isArray(extract.lines) ? extract.lines : [])
        .filter(isRecord)
        .map((line) => ({
          speakerId:
            typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : speaker.id,
          text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
        }));
      return {
        id: typeof extract.id === "string" && extract.id.trim() ? extract.id : `extract${index + 1}`,
        speaker,
        lines,
        correctOption: letterForOption(extract.correctOption, options),
      };
    });

  return { ...root, type: "delf_listening_matching", exam, options, extracts };
}

async function generateDelfListeningMatching({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawDelfListeningMatchingZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "delf_listening_matching", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly 8 French options, exactly 5 extracts, correctOption a single letter A-H, with no two extracts sharing the same letter.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawDelfListeningMatchingZod.parse(
        normalizeDelfListeningMatchingPayload(parsed, exam),
      );
      if (attempt === 0) {
        const letters = new Set(validated.extracts.map((e) => e.correctOption));
        if (letters.size < validated.extracts.length) {
          throw new Error("DELF listening matching reuses the same option letter for more than one speaker.");
        }
        if (validated.extracts.some((e) => spokenWordCount(e.lines) > 130)) {
          throw new Error("DELF listening matching monologue runs too long.");
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const withVoices = await assignBritishVoices(
    validated.extracts.map((extract, index) => ({
      id: `extract${index + 1}`,
      lines: extract.lines,
      correctOption: extract.correctOption,
      speakers: [extract.speaker],
    })),
    { locale: examVoiceLocale(exam) },
  );
  const extracts = withVoices.map((extract) => ({
    id: extract.id,
    speaker: extract.speakers[0],
    lines: extract.lines,
    correctOption: extract.correctOption,
  }));

  return exerciseSchema.parse({
    type: "delf_listening_matching",
    exam,
    title: validated.title,
    topic: validated.topic,
    options: validated.options,
    extracts,
  });
}

// ── Goethe Listening — Multiple Choice (Hören) ─────────────────────────────────
const rawGoetheListeningMcqZod = z.object({
  type: z.literal("goethe_listening_mcq"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  speakers: z.array(rawSpeakerZod).min(1).max(3),
  lines: z.array(rawLineZod).min(1),
  questions: z.array(rawIeltsMcqQuestionZod).length(6),
});

function normalizeGoetheListeningMcqPayload(payload: unknown, exam: Exam): unknown {
  const root = isRecord(payload) && isRecord(payload.exercise) ? payload.exercise : payload;
  if (!isRecord(root)) return root;

  const speakers = (Array.isArray(root.speakers) ? root.speakers : [])
    .filter(isRecord)
    .map((s, i) => ({
      id: typeof s.id === "string" && s.id.trim() ? s.id : `S${i + 1}`,
      role: typeof s.role === "string" && s.role.trim() ? s.role : i === 0 ? "Erzähler" : "Gesprächspartner",
    }));
  const fallbackSpeaker = speakers[0]?.id ?? "S1";

  const lines = (Array.isArray(root.lines) ? root.lines : []).filter(isRecord).map((line) => ({
    speakerId:
      typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : fallbackSpeaker,
    text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
  }));

  const questions = (Array.isArray(root.questions) ? root.questions : [])
    .filter(isRecord)
    .map((q) => {
      const options = (Array.isArray(q.options) ? q.options : []).map((o) =>
        typeof o === "string" ? o : String(o ?? ""),
      );
      return {
        question: typeof q.question === "string" ? q.question : String(q.question ?? ""),
        options,
        correctAnswer: resolveCorrectAnswer(q.correctAnswer, options),
      };
    });

  return { ...root, type: "goethe_listening_mcq", exam, speakers, lines, questions };
}

async function generateGoetheListeningMcq({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawGoetheListeningMcqZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "goethe_listening_mcq", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: 1-3 speakers, a German recording in lines, and exactly 6 questions with 3-4 options each, correctAnswer matching one option exactly.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawGoetheListeningMcqZod.parse(normalizeGoetheListeningMcqPayload(parsed, exam));
      if (attempt === 0) {
        const words = spokenWordCount(validated.lines);
        if (words < 200 || words > 650) {
          throw new Error(`Goethe listening MCQ recording is ${words} words, outside the target band.`);
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const [withVoices] = await assignBritishVoices([{ speakers: validated.speakers }], {
    variation: "best",
    locale: examVoiceLocale(exam),
  });

  return exerciseSchema.parse({
    type: "goethe_listening_mcq",
    exam,
    title: validated.title,
    topic: validated.topic,
    speakers: withVoices.speakers,
    lines: validated.lines,
    questions: validated.questions.map((question) => ({
      ...question,
      options: shuffle(question.options),
    })),
  });
}

// ── Goethe Listening — Zuordnen (match speakers to statements) ──────────────────
const rawGoetheListeningMatchingZod = z.object({
  type: z.literal("goethe_listening_matching"),
  exam: examSchema,
  title: z.string().min(1),
  topic: z.string().min(1),
  options: z.array(z.string().min(1)).length(8),
  extracts: z.array(rawMatchExtractZod).length(5),
});

function normalizeGoetheListeningMatchingPayload(payload: unknown, exam: Exam): unknown {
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
          typeof rawSpeaker.role === "string" && rawSpeaker.role.trim() ? rawSpeaker.role : "Erzähler",
      };
      const lines = (Array.isArray(extract.lines) ? extract.lines : [])
        .filter(isRecord)
        .map((line) => ({
          speakerId:
            typeof line.speakerId === "string" && line.speakerId.trim() ? line.speakerId : speaker.id,
          text: typeof line.text === "string" ? line.text : String(line.text ?? ""),
        }));
      return {
        id: typeof extract.id === "string" && extract.id.trim() ? extract.id : `extract${index + 1}`,
        speaker,
        lines,
        correctOption: letterForOption(extract.correctOption, options),
      };
    });

  return { ...root, type: "goethe_listening_matching", exam, options, extracts };
}

async function generateGoetheListeningMatching({
  exam,
  excludeTitles,
  excludeTopics,
  teacherGuidance,
}: GenerateListeningParams): Promise<Exercise> {
  let validated: z.infer<typeof rawGoetheListeningMatchingZod> | null = null;
  let lastError = "Unknown listening generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildPrompt(exam, "goethe_listening_matching", { excludeTitles, excludeTopics, teacherGuidance }) +
        (attempt === 0
          ? "\nFollow the JSON contract exactly. Do not omit required fields."
          : "\nOutput strictly valid JSON: exactly 8 German options, exactly 5 extracts, correctOption a single letter A-H, with no two extracts sharing the same letter.");

      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.7,
        topP: 0.9,
        maxTokens: 8000,
        signal: generationSignal(),
      });

      validated = rawGoetheListeningMatchingZod.parse(
        normalizeGoetheListeningMatchingPayload(parsed, exam),
      );
      if (attempt === 0) {
        const letters = new Set(validated.extracts.map((e) => e.correctOption));
        if (letters.size < validated.extracts.length) {
          throw new Error("Goethe listening matching reuses the same option letter for more than one speaker.");
        }
        if (validated.extracts.some((e) => spokenWordCount(e.lines) > 130)) {
          throw new Error("Goethe listening matching monologue runs too long.");
        }
      }
      break;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown listening generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
      if (isTimeoutAbort(error) && attempt > 0) break;
    }
  }

  if (!validated) {
    throw new Error(`Failed to generate listening exercise: ${lastError}`);
  }

  const withVoices = await assignBritishVoices(
    validated.extracts.map((extract, index) => ({
      id: `extract${index + 1}`,
      lines: extract.lines,
      correctOption: extract.correctOption,
      speakers: [extract.speaker],
    })),
    { locale: examVoiceLocale(exam) },
  );
  const extracts = withVoices.map((extract) => ({
    id: extract.id,
    speaker: extract.speakers[0],
    lines: extract.lines,
    correctOption: extract.correctOption,
  }));

  return exerciseSchema.parse({
    type: "goethe_listening_matching",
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
    case "listening_part4":
      return generateListeningPart4(params);
    case "ielts_listening_completion":
      return generateIeltsListeningCompletion(params);
    case "ielts_listening_mcq":
      return generateIeltsListeningMcq(params);
    case "dele_listening_mcq":
      return generateDeleListeningMcq(params);
    case "dele_listening_matching":
      return generateDeleListeningMatching(params);
    case "delf_listening_mcq":
      return generateDelfListeningMcq(params);
    case "delf_listening_matching":
      return generateDelfListeningMatching(params);
    case "goethe_listening_mcq":
      return generateGoetheListeningMcq(params);
    case "goethe_listening_matching":
      return generateGoetheListeningMatching(params);
    case "toefl_listening_mcq":
      return generateToeflListeningMcq(params);
    default:
      throw new Error(`Unsupported listening part: ${part}`);
  }
}
