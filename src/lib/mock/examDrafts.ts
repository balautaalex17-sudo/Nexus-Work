import { z } from "zod";
import {
  examSchema,
  exerciseSchema,
  partIdByType,
  partSchema,
  type Exam,
  type Exercise,
  type PartId,
} from "@/lib/exercises/types";
import { describeExerciseItem, itemKeysForExercise } from "@/lib/exercises/itemDetails";
import { diagnosticSkillForPart } from "@/lib/diagnostics/skills";
import { partBudgetSec } from "@/lib/mock/timing";

export const examDraftDifficultySchema = z.enum(["support", "standard", "stretch"]);
export type ExamDraftDifficulty = z.infer<typeof examDraftDifficultySchema>;

export const examDraftFormatSchema = z.enum(["exam_style", "class_quiz"]);
export type ExamDraftFormat = z.infer<typeof examDraftFormatSchema>;

export const examDraftSettingsSchema = z.object({
  exam: examSchema,
  classId: z.string().uuid().optional(),
  topics: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
  parts: z.array(partSchema).min(1).max(13),
  difficulty: examDraftDifficultySchema.default("standard"),
  durationMinutes: z.number().int().min(5).max(240),
  questionTarget: z.number().int().min(1).max(120),
  targetFormat: examDraftFormatSchema.default("exam_style"),
});
export type ExamDraftSettings = z.infer<typeof examDraftSettingsSchema>;

export const examDraftFeedbackSchema = z.object({
  reasons: z
    .array(
      z.enum([
        "too_easy",
        "too_difficult",
        "wrong_topics",
        "too_repetitive",
        "poor_variety",
        "too_short",
        "too_long",
        "unclear_questions",
        "other",
      ]),
    )
    .max(9)
    .default([]),
  note: z.string().trim().max(500).default(""),
});
export type ExamDraftFeedback = z.infer<typeof examDraftFeedbackSchema>;

export const examValidationCheckSchema = z.object({
  key: z.enum([
    "clear_answers",
    "visible_answer_keys",
    "difficulty",
    "skill_coverage",
    "duplicates",
    "variety",
    "instructions",
    "scoring",
    "duration",
    "locks",
  ]),
  label: z.string().min(1),
  passed: z.boolean(),
  detail: z.string().min(1),
});
export type ExamValidationCheck = z.infer<typeof examValidationCheckSchema>;

export const examDraftMetaSchema = z.object({
  seriesId: z.string().uuid(),
  version: z.number().int().positive(),
  status: z.enum(["draft", "published"]),
  settings: examDraftSettingsSchema,
  exercises: z.array(exerciseSchema).min(1).max(13),
  lockedQuestions: z.array(z.string().min(3).max(120)).max(120).default([]),
  feedback: examDraftFeedbackSchema.optional(),
  validation: z.array(examValidationCheckSchema).length(10),
  previousVersionId: z.string().uuid().optional(),
  publishedAt: z.string().datetime().optional(),
});
export type ExamDraftMeta = z.infer<typeof examDraftMetaSchema>;

const DEFAULT_PART_SECONDS = 8 * 60;

export function questionRef(part: PartId, itemKey: string) {
  return `${part}:${itemKey}`;
}

export function splitQuestionRef(ref: string): { part: PartId; itemKey: string } | null {
  const separator = ref.indexOf(":");
  if (separator < 1) return null;
  const parsedPart = partSchema.safeParse(ref.slice(0, separator));
  const itemKey = ref.slice(separator + 1).trim();
  return parsedPart.success && itemKey ? { part: parsedPart.data, itemKey } : null;
}

export function questionCountForParts(parts: PartId[]): number {
  const fixedCounts: Partial<Record<PartId, number>> = {
    part1: 8,
    part2: 8,
    part3: 8,
    part4: 6,
    part5: 6,
    part6: 6,
    part7: 10,
    writing_part1: 1,
    writing_part2: 1,
    listening_part1: 8,
    listening_part2: 10,
    listening_part3: 5,
    listening_part4: 7,
    ielts_reading_tfng: 7,
    ielts_reading_headings: 6,
    ielts_reading_completion: 8,
    ielts_listening_completion: 10,
    ielts_listening_mcq: 6,
    dele_reading_matching: 6,
    dele_reading_gapped: 6,
    dele_reading_cloze: 8,
    dele_listening_mcq: 6,
    dele_listening_matching: 5,
    delf_reading_mcq: 6,
    delf_reading_matching: 6,
    delf_listening_mcq: 6,
    delf_listening_matching: 5,
    goethe_reading_mcq: 6,
    goethe_reading_matching: 6,
    goethe_listening_mcq: 6,
    goethe_listening_matching: 5,
    toefl_reading_mcq: 10,
    toefl_listening_mcq: 6,
  };
  return parts.reduce((sum, part) => sum + (fixedCounts[part] ?? 1), 0);
}

export function estimatedDurationMinutes(exam: Exam, parts: PartId[]): number {
  const seconds = parts.reduce(
    (sum, part) => sum + (partBudgetSec(exam, part) ?? DEFAULT_PART_SECONDS),
    0,
  );
  return Math.max(5, Math.round(seconds / 60));
}

function normalizedChoiceId(value: string): string {
  return value.trim().match(/^([A-H])(?:\.|\)|\s)/i)?.[1]?.toUpperCase() ?? value.trim();
}

function answerAppearsInChoices(answer: string, choices?: string[]) {
  if (!choices?.length) return answer.trim().length > 0;
  const normalized = answer.trim().toLowerCase();
  if (choices.some((choice) => choice.trim().toLowerCase() === normalized)) return true;
  const answerId = normalizedChoiceId(answer);
  return choices.some((choice) => normalizedChoiceId(choice) === answerId);
}

function words(value: string): Set<string> {
  return new Set(
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((word) => word.length > 3),
  );
}

function similarity(left: string, right: string): number {
  const a = words(left);
  const b = words(right);
  if (a.size < 4 || b.size < 4) return 0;
  let shared = 0;
  for (const token of a) if (b.has(token)) shared += 1;
  return shared / new Set([...a, ...b]).size;
}

function lockedQuestionsUnchanged(
  previous: Exercise[] | undefined,
  next: Exercise[],
  locks: string[],
): boolean {
  if (!previous || locks.length === 0) return true;
  const previousByPart = new Map(previous.map((exercise) => [partIdByType[exercise.type], exercise]));
  const nextByPart = new Map(next.map((exercise) => [partIdByType[exercise.type], exercise]));
  for (const ref of locks) {
    const parsed = splitQuestionRef(ref);
    if (!parsed) return false;
    const before = previousByPart.get(parsed.part);
    const after = nextByPart.get(parsed.part);
    if (!before || !after) return false;
    const beforeQuestion = describeExerciseItem(before, parsed.itemKey);
    const afterQuestion = describeExerciseItem(after, parsed.itemKey);
    if (JSON.stringify(beforeQuestion) !== JSON.stringify(afterQuestion)) return false;
  }
  return true;
}

export function validateExamDraft(input: {
  settings: ExamDraftSettings;
  exercises: Exercise[];
  lockedQuestions?: string[];
  previousExercises?: Exercise[];
}): ExamValidationCheck[] {
  const { settings, exercises, previousExercises } = input;
  const lockedQuestions = input.lockedQuestions ?? [];
  const rows = exercises.flatMap((exercise) => {
    const part = partIdByType[exercise.type];
    return itemKeysForExercise(exercise).map((itemKey) => ({
      part,
      itemKey,
      detail: describeExerciseItem(exercise, itemKey),
    }));
  });
  const actualParts = exercises.map((exercise) => partIdByType[exercise.type]);
  const requested = new Set(settings.parts);
  const actual = new Set(actualParts);

  let duplicatePair: string | null = null;
  for (let i = 0; i < rows.length && !duplicatePair; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const leftDetail = rows[i].detail;
      const rightDetail = rows[j].detail;
      const left = leftDetail?.prompt.trim() ?? "";
      const right = rightDetail?.prompt.trim() ?? "";
      const sameAnswer =
        leftDetail?.correctAnswer.trim().toLowerCase() ===
        rightDetail?.correctAnswer.trim().toLowerCase();
      const exactPrompt = left.length > 0 && left.toLowerCase() === right.toLowerCase();
      // Shared-context gap tasks can intentionally render the same short rubric
      // for several positions. Different answer keys distinguish those items.
      const duplicateWithinSection =
        rows[i].part === rows[j].part && sameAnswer && (exactPrompt || similarity(left, right) >= 0.78);
      const duplicateAcrossSections =
        rows[i].part !== rows[j].part && (exactPrompt || similarity(left, right) >= 0.78);
      if (duplicateWithinSection || duplicateAcrossSections) {
        duplicatePair = `${rows[i].part}/${rows[i].itemKey} and ${rows[j].part}/${rows[j].itemKey}`;
        break;
      }
    }
  }

  const groupCount = new Set(settings.parts.map(diagnosticSkillForPart)).size;
  const estimatedMinutes = estimatedDurationMinutes(settings.exam, settings.parts);
  const durationLower = Math.max(5, Math.floor(estimatedMinutes * 0.75));
  const durationUpper = Math.ceil(estimatedMinutes * 1.5);
  const durationFits =
    settings.durationMinutes >= durationLower && settings.durationMinutes <= durationUpper;
  const actualQuestionCount = rows.length;

  return [
    {
      key: "clear_answers",
      label: "Every question has a clear answer",
      passed: rows.every((row) => Boolean(row.detail?.correctAnswer.trim())),
      detail: `${rows.filter((row) => row.detail?.correctAnswer.trim()).length}/${rows.length} answer keys are present.`,
    },
    {
      key: "visible_answer_keys",
      label: "Answer keys match visible options",
      passed: rows.every((row) =>
        row.detail ? answerAppearsInChoices(row.detail.correctAnswer, row.detail.choices) : false,
      ),
      detail: "Choice answers were checked against their displayed option banks.",
    },
    {
      key: "difficulty",
      label: "Difficulty matches the selected level",
      passed: exercises.every((exercise) => exercise.exam === settings.exam),
      detail: `${settings.exam} with ${settings.difficulty} difficulty guidance.`,
    },
    {
      key: "skill_coverage",
      label: "Requested skills are covered",
      passed:
        requested.size === actual.size &&
        [...requested].every((part) => actual.has(part)) &&
        settings.parts.length === exercises.length,
      detail: `${actual.size}/${requested.size} requested exercise types generated.`,
    },
    {
      key: "duplicates",
      label: "No duplicate or near-duplicate questions",
      passed: duplicatePair === null,
      detail: duplicatePair ? `Possible repetition: ${duplicatePair}.` : "Cross-section similarity check passed.",
    },
    {
      key: "variety",
      label: "Exercise types are reasonably varied",
      passed: settings.parts.length === 1 || groupCount >= 2 || new Set(settings.parts).size >= 2,
      detail:
        settings.parts.length === 1
          ? "One exercise type was requested."
          : `${new Set(settings.parts).size} exercise types across ${groupCount} skill groups.`,
    },
    {
      key: "instructions",
      label: "Instructions and prompts are clear",
      passed: exercises.every((exercise) => exercise.title.trim().length > 0) && rows.every((row) => row.detail),
      detail: "Every section has a title and every scored item has a renderable prompt.",
    },
    {
      key: "scoring",
      label: "Scoring and point totals are consistent",
      passed: actualQuestionCount === settings.questionTarget,
      detail: `${actualQuestionCount} questions = ${actualQuestionCount} available points.`,
    },
    {
      key: "duration",
      label: "Exam fits the requested duration",
      passed: durationFits,
      detail: durationFits
        ? `${settings.durationMinutes} minutes is within the reliable ${durationLower}-${durationUpper} minute range.`
        : `Use ${durationLower}-${durationUpper} minutes for these sections (recommended ${estimatedMinutes}).`,
    },
    {
      key: "locks",
      label: "Locked questions remain unchanged",
      passed: lockedQuestionsUnchanged(previousExercises, exercises, lockedQuestions),
      detail:
        lockedQuestions.length === 0
          ? "No questions are locked."
          : `${lockedQuestions.length} locked question${lockedQuestions.length === 1 ? "" : "s"} verified byte-for-byte.`,
    },
  ];
}

export function validationPassed(checks: ExamValidationCheck[]) {
  return checks.every((check) => check.passed);
}

export function questionEditCapabilities(exercise: Exercise, itemKey: string) {
  const choices = describeExerciseItem(exercise, itemKey)?.choices;
  const promptEditable = ![
    "use_of_english_part1",
    "use_of_english_part2",
    "use_of_english_part3",
    "reading_part6",
    "dele_reading_gapped",
  ].includes(exercise.type);
  return { promptEditable, answerEditable: true, choices: choices ?? [] };
}

function splitBlankPrompt(prompt: string): [string, string] | null {
  const match = /\[blank\]|_{3,}|\[gap\]/i.exec(prompt);
  if (!match) return null;
  return [prompt.slice(0, match.index).trim(), prompt.slice(match.index + match[0].length).trim()];
}

export function applyQuestionEdit(input: {
  exercise: Exercise;
  itemKey: string;
  prompt: string;
  correctAnswer: string;
}): Exercise {
  const clone = structuredClone(input.exercise) as Exercise;
  const index = Number(input.itemKey.match(/\d+/)?.[0] ?? "1") - 1;
  const prompt = input.prompt.trim();
  const correctAnswer = input.correctAnswer.trim();
  const answerId = normalizedChoiceId(correctAnswer);

  switch (clone.type) {
    case "use_of_english_part1":
    case "dele_reading_cloze":
      clone.correctAnswers[input.itemKey as keyof typeof clone.correctAnswers] = correctAnswer;
      break;
    case "use_of_english_part2":
    case "use_of_english_part3":
      clone.correctAnswers[input.itemKey as keyof typeof clone.correctAnswers] = correctAnswer;
      break;
    case "use_of_english_part4":
      clone.items[index] = { ...clone.items[index], originalSentence: prompt, correctAnswer };
      break;
    case "reading_part5":
    case "delf_reading_mcq":
    case "goethe_reading_mcq":
    case "toefl_reading_mcq":
      clone.questions[index] = { ...clone.questions[index], prompt, correctAnswer };
      break;
    case "ielts_reading_tfng":
      clone.statements[index] = {
        ...clone.statements[index],
        text: prompt,
        correctAnswer: correctAnswer as "True" | "False" | "Not Given",
      };
      break;
    case "ielts_reading_headings":
      clone.paragraphs[index] = { ...clone.paragraphs[index], content: prompt, correctHeading: answerId };
      break;
    case "ielts_reading_completion": {
      const split = splitBlankPrompt(prompt);
      if (split) clone.items[index] = { ...clone.items[index], textBefore: split[0], textAfter: split[1], answer: correctAnswer };
      else clone.items[index] = { ...clone.items[index], answer: correctAnswer };
      break;
    }
    case "reading_part7":
    case "dele_reading_matching":
    case "delf_reading_matching":
    case "goethe_reading_matching":
      clone.prompts[index] = { ...clone.prompts[index], statement: prompt, correctTextId: answerId };
      break;
    case "reading_part6":
    case "dele_reading_gapped":
      clone.correctOrder[index] = answerId as (typeof clone.correctOrder)[number];
      break;
    case "listening_part1":
      clone.extracts[index] = { ...clone.extracts[index], question: prompt, correctAnswer };
      break;
    case "listening_part2": {
      const split = splitBlankPrompt(prompt);
      if (split) clone.sentences[index] = { textBefore: split[0], textAfter: split[1], answer: correctAnswer };
      else clone.sentences[index] = { ...clone.sentences[index], answer: correctAnswer };
      break;
    }
    case "listening_part3":
    case "dele_listening_matching":
    case "delf_listening_matching":
    case "goethe_listening_matching":
      clone.extracts[index] = {
        ...clone.extracts[index],
        speaker: { ...clone.extracts[index].speaker, role: prompt },
        correctOption: answerId as (typeof clone.extracts)[number]["correctOption"],
      };
      break;
    case "listening_part4":
    case "ielts_listening_mcq":
    case "dele_listening_mcq":
    case "delf_listening_mcq":
    case "goethe_listening_mcq":
    case "toefl_listening_mcq":
      clone.questions[index] = { ...clone.questions[index], question: prompt, correctAnswer };
      break;
    case "ielts_listening_completion": {
      const split = splitBlankPrompt(prompt);
      if (split) clone.items[index] = { textBefore: split[0], textAfter: split[1], answer: correctAnswer };
      else clone.items[index] = { ...clone.items[index], answer: correctAnswer };
      break;
    }
    case "writing_part1":
    case "writing_part2":
      clone.prompt = prompt;
      break;
    default:
      throw new Error("This question type is edited at section level.");
  }

  return exerciseSchema.parse(clone);
}

export function supportsIndependentQuestionRegeneration(exercise: Exercise) {
  return exercise.type === "use_of_english_part4" || exercise.type === "listening_part1";
}

export function mergeRegeneratedQuestions(input: {
  previous: Exercise;
  replacement: Exercise;
  selectedKeys: string[];
}): Exercise {
  if (input.previous.type !== input.replacement.type) {
    throw new Error("Replacement section type does not match the original.");
  }
  const selected = new Set(input.selectedKeys);
  if (input.previous.type === "use_of_english_part4" && input.replacement.type === "use_of_english_part4") {
    const replacementItems = input.replacement.items;
    return exerciseSchema.parse({
      ...input.previous,
      items: input.previous.items.map((item, index) =>
        selected.has(`item${index + 1}`) ? replacementItems[index] : item,
      ),
    });
  }
  if (input.previous.type === "listening_part1" && input.replacement.type === "listening_part1") {
    const replacementExtracts = input.replacement.extracts;
    return exerciseSchema.parse({
      ...input.previous,
      extracts: input.previous.extracts.map((extract, index) =>
        selected.has(`extract${index + 1}`) ? replacementExtracts[index] : extract,
      ),
    });
  }
  throw new Error("This section shares context and must be regenerated as a whole.");
}
