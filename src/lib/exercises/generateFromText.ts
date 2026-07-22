import { chatJson, generationModelFor, OpenRouterError } from "@/lib/gemini/client";
import { exerciseSchema, type Exam, type Exercise } from "@/lib/exercises/types";
import {
  generationSignal,
  normalizeGeneratedPayload,
  validatePartShape,
} from "@/lib/exercises/generate";
import { schemaByPart } from "@/lib/gemini/schemas";

// Paste-your-own-text (roadmap 5.6). Reuses the EXACT generation pipeline
// (schemaByPart contract -> chatJson -> normalizeGeneratedPayload ->
// exerciseSchema.parse -> validatePartShape), but the prompt supplies the
// learner's passage instead of asking the model to invent one. The result is an
// ordinary reading_part5 / use_of_english_part2 Exercise, so everything
// downstream (renderer, scoring, history, explanations, mistakes) is reuse.

// The two supported output types, keyed by their PartId slug (what
// normalizeGeneratedPayload + schemaByPart expect).
export type FromTextPart = "part5" | "part2";

export const FROM_TEXT_PARTS: FromTextPart[] = ["part5", "part2"];

function buildFromTextPrompt(text: string, exam: Exam, part: FromTextPart): string {
  const contract = JSON.stringify(schemaByPart[part], null, 2);
  const common = [
    "You are an expert Cambridge English exam writer.",
    `Level: ${exam}.`,
    "Return STRICTLY valid JSON matching this contract (no markdown fences, no commentary):",
    contract,
    "",
    "PASSAGE (the learner supplied this — base the exercise on it):",
    '"""',
    text,
    '"""',
    "",
  ];

  if (part === "part5") {
    return [
      ...common,
      "Task: write a Cambridge Reading Part 5 multiple-choice set ABOUT the passage above.",
      "- Use the passage as the `text` field (you may lightly trim to a clean excerpt, but keep it the learner's content; do NOT invent a new passage).",
      "- Write EXACTLY 6 questions testing a mix of: detail, inference, tone/attitude, purpose, and vocabulary-in-context.",
      "- Each question has EXACTLY 4 options; `correctAnswer` MUST be exactly one of the 4 option strings.",
      "- Exactly one option is unambiguously correct from the passage; the other three are plausible but wrong.",
      "- Do NOT put any gap tokens (no [gap1], no underscores) in the text or questions.",
    ].join("\n");
  }

  // part2 — open cloze
  return [
    ...common,
    "Task: turn the passage above into a Cambridge Use of English Part 2 open cloze.",
    "- Keep the passage as the `text` field but remove EXACTLY 8 words, replacing each (in reading order) with the literal tokens [gap1], [gap2], ... [gap8].",
    "- Remove function words or collocations where ONE word is clearly the best answer (articles, prepositions, auxiliaries, relative pronouns, fixed-phrase words). Avoid content words with many valid synonyms.",
    "- `correctAnswers.gap1` .. `correctAnswers.gap8` are the removed words, in order, ONE word each.",
    "- The rest of the passage text stays intact. Do NOT renumber or reorder the gaps.",
  ].join("\n");
}

export async function generateFromText(input: {
  text: string;
  exam: Exam;
  part: FromTextPart;
}): Promise<Exercise> {
  const { text, exam, part } = input;
  let lastError = "Unknown generation error";

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const prompt =
        buildFromTextPrompt(text, exam, part) +
        (attempt > 0
          ? "\n\nThe previous response was invalid or incomplete. Return ONLY valid JSON that satisfies every required field of the contract."
          : "");
      const parsed = await chatJson<unknown>({
        model: generationModelFor(attempt),
        prompt,
        temperature: 0.5,
        topP: 0.9,
        signal: generationSignal(),
      });
      const exercise = exerciseSchema.parse(normalizeGeneratedPayload(parsed, exam, part, undefined));
      validatePartShape(exercise);
      return exercise;
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Unknown generation error";
      if (error instanceof OpenRouterError && (error.status === 401 || error.status === 403)) {
        throw error;
      }
    }
  }

  throw new Error(`Failed to generate from text after retries: ${lastError}`);
}
