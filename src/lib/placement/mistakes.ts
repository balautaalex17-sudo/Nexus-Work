import { examSchema, type Exam } from "@/lib/exercises/types";
import {
  normalizeMistakeLog,
  type MistakeLogEntry,
} from "@/lib/exercises/mistakeLog";
import { placementExamLabel, placementItemsForExam } from "./banks";

export const PLACEMENT_PART = "placement";

export interface PlacementMistakeSource {
  exam: Exam;
  part: typeof PLACEMENT_PART;
  partName: string;
  title: string;
  topic: string;
  itemKey: string;
  questionNumber: number;
  prompt: string;
  choices: string[];
  correctAnswer: string;
}

function askedIdsFromState(state: unknown): string[] {
  if (typeof state !== "object" || state === null) return [];
  const askedIds = (state as Record<string, unknown>).askedIds;
  return Array.isArray(askedIds)
    ? askedIds.filter((item): item is string => typeof item === "string")
    : [];
}

function wrongAnswerIdsFromState(state: unknown): string[] {
  if (typeof state !== "object" || state === null) return [];
  const answers = (state as Record<string, unknown>).answers;
  if (!Array.isArray(answers)) return [];

  return answers.flatMap((answer) => {
    if (typeof answer !== "object" || answer === null) return [];
    const record = answer as Record<string, unknown>;
    return typeof record.id === "string" && record.correct === false ? [record.id] : [];
  });
}

/** Resolve one saved placement item back to its curated prompt and answer. */
export function placementMistakeSource(
  rawExam: unknown,
  itemKey: string,
  state?: unknown,
): PlacementMistakeSource | null {
  const parsedExam = examSchema.safeParse(rawExam);
  if (!parsedExam.success) return null;

  const item = placementItemsForExam(parsedExam.data).find((candidate) => candidate.id === itemKey);
  if (!item) return null;

  const askedIndex = askedIdsFromState(state).indexOf(item.id);
  const bankIndex = placementItemsForExam(parsedExam.data).findIndex(
    (candidate) => candidate.id === item.id,
  );

  return {
    exam: parsedExam.data,
    part: PLACEMENT_PART,
    partName: "Placement test",
    title: `${placementExamLabel(parsedExam.data)} placement test`,
    topic: item.skill === "reading" ? "Reading" : "Language use",
    itemKey: item.id,
    questionNumber: (askedIndex >= 0 ? askedIndex : bankIndex) + 1,
    prompt: item.prompt,
    choices: item.options,
    correctAnswer: item.answer,
  };
}

/**
 * Read the persisted log, or reconstruct pre-migration wrong items from the
 * adaptive state. Legacy state recorded correctness but not the chosen option,
 * so its user answer is intentionally blank.
 */
export function placementMistakeLogEntries(input: {
  currentLog: unknown;
  rawExam: unknown;
  state: unknown;
  occurredAt: string;
}): MistakeLogEntry[] {
  if (input.currentLog !== null && input.currentLog !== undefined) {
    return normalizeMistakeLog(input.currentLog);
  }

  return wrongAnswerIdsFromState(input.state).flatMap((itemKey) => {
    const source = placementMistakeSource(input.rawExam, itemKey, input.state);
    if (!source) return [];

    return [
      {
        itemKey,
        firstAnswer: "",
        lastAnswer: "",
        correctAnswer: source.correctAnswer,
        firstMissedAt: input.occurredAt,
        lastMissedAt: input.occurredAt,
        timesMissed: 1,
      },
    ];
  });
}
