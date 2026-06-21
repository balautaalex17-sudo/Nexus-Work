import { chatJson } from "@/lib/gemini/client";
import { partIdByType, type Exam, type Exercise } from "@/lib/exercises/types";
import {
  describeExerciseItem,
  itemKeysForExercise,
  questionNumberForKey,
} from "@/lib/exercises/itemDetails";

// Per-item explanation: why the correct answer is correct and, when the learner
// was wrong, why their choice was a trap. Generated against the KNOWN correct
// answer (the model is told the answer, so it explains a true fact rather than
// guessing) — that anchoring is the core safeguard against teaching a
// misconception. Level-gated so beginners get shorter, simpler text.

export interface ExplainItem {
  key: string;
  questionNumber: number;
  prompt: string;
  context?: string;
  choices?: string[];
  correctAnswer: string;
  userAnswer: string;
  wasCorrect: boolean;
}

// Parts whose content is fully self-contained in the exercise (no audio).
// Listening is added by the transcript-aware path in collectListeningExplainItems.
const TEXT_EXPLAINABLE: ReadonlySet<Exercise["type"]> = new Set([
  "use_of_english_part1",
  "use_of_english_part2",
  "use_of_english_part3",
  "use_of_english_part4",
  "reading_part5",
  "reading_part6",
  "reading_part7",
]);

interface LevelConfig {
  cefr: string;
  maxWords: number;
  simple: boolean;
}

function levelConfig(exam: Exam): LevelConfig {
  switch (exam) {
    case "KET":
      return { cefr: "A2", maxWords: 26, simple: true };
    case "PET":
      return { cefr: "B1", maxWords: 32, simple: true };
    case "FCE":
      return { cefr: "B2", maxWords: 42, simple: false };
    case "CAE":
      return { cefr: "C1", maxWords: 52, simple: false };
    case "CPE":
      return { cefr: "C2", maxWords: 55, simple: false };
  }
}

export function collectExplainItems(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  only?: ReadonlySet<string>,
): ExplainItem[] {
  if (!TEXT_EXPLAINABLE.has(exercise.type)) return [];

  const part = partIdByType[exercise.type];
  const items: ExplainItem[] = [];
  for (const key of itemKeysForExercise(exercise)) {
    if (only && !only.has(key)) continue;
    const details = describeExerciseItem(exercise, key);
    if (!details || !details.correctAnswer) continue;
    const userAnswer = String(userAnswers[key] ?? "").trim();
    items.push({
      key,
      questionNumber: questionNumberForKey(part, key),
      prompt: details.prompt,
      context: details.context,
      choices: details.choices,
      correctAnswer: details.correctAnswer,
      userAnswer,
      wasCorrect:
        userAnswer.length > 0 &&
        userAnswer.toLowerCase() === details.correctAnswer.toLowerCase(),
    });
  }
  return items;
}

function explainSignal() {
  const ms = Number(process.env.AI_EXPLAIN_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

function buildExplainPrompt(
  items: ExplainItem[],
  sharedPassage: string | undefined,
  config: LevelConfig,
): string {
  const itemBlocks = items
    .map((it) => {
      const lines = [
        `- key: ${it.key}`,
        `  question (Q${it.questionNumber}): ${JSON.stringify(it.prompt)}`,
      ];
      if (it.choices && it.choices.length > 0) {
        lines.push(`  options: ${JSON.stringify(it.choices)}`);
      }
      if (!sharedPassage && it.context) {
        lines.push(`  context: ${JSON.stringify(it.context)}`);
      }
      lines.push(`  correctAnswer: ${JSON.stringify(it.correctAnswer)}`);
      lines.push(
        `  learnerAnswer: ${JSON.stringify(it.userAnswer || "(blank)")} (${
          it.wasCorrect ? "correct" : "incorrect"
        })`,
      );
      return lines.join("\n");
    })
    .join("\n");

  return [
    `You are a Cambridge English examiner writing brief review feedback for a learner at ${config.cefr} level.`,
    "For each item, write ONE explanation that:",
    "- states why the correctAnswer is correct (anchor to the given correctAnswer — it is definitely right; never contradict it),",
    "- if the learner was incorrect and gave a real answer, says in one clause why their answer is wrong or why that distractor is tempting,",
    "- when the learner was correct, briefly confirms the key reason it works.",
    `Hard limits: at most ${config.maxWords} words per explanation.${
      config.simple
        ? " Use very simple, common vocabulary suitable for a beginner; short sentences."
        : ""
    }`,
    "State only what is certainly true from the material. Do not invent rules or facts. If you are unsure, give a minimal factual note rather than guessing.",
    sharedPassage ? `\nShared passage (applies to every item):\n"""\n${sharedPassage}\n"""` : "",
    `\nItems:\n${itemBlocks}`,
    '\nReply with strict JSON only: { "explanations": { "<key>": "<text>", ... } }',
    "Do not wrap in markdown fences.",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Generate per-item explanations for a graded exercise. Best-effort: returns an
 * empty map on any failure so a submit never breaks. Keyed by item key.
 */
export async function generateExplanations(
  exercise: Exercise,
  userAnswers: Record<string, string>,
  only?: ReadonlySet<string>,
): Promise<Record<string, string>> {
  if (process.env.DISABLE_AI_EXPLAIN === "1") return {};

  const items = collectExplainItems(exercise, userAnswers, only);
  if (items.length === 0) return {};

  const config = levelConfig(exercise.exam);
  const sharedPassage = (exercise as { text?: string }).text;
  const prompt = buildExplainPrompt(items, sharedPassage, config);

  try {
    const parsed = await chatJson<{ explanations?: Record<string, unknown> }>({
      prompt,
      temperature: 0.2,
      maxTokens: 1600,
      signal: explainSignal(),
    });
    const raw = parsed.explanations ?? {};
    const out: Record<string, string> = {};
    for (const it of items) {
      const text = raw[it.key];
      if (typeof text === "string" && text.trim().length > 0) {
        out[it.key] = text.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}
