import { exerciseSchema, type Exam, type Exercise } from "@/lib/exercises/types";
import type { ContextualDrill } from "@/actions/practice";

// Custom word-list drill (roadmap 5.7). A drill of 8 words IS a multiple-choice
// cloze, so we assemble it into a use_of_english_part1 Exercise — no new
// exercise type, no migration. The result scores, persists, shows in
// diagnostics (Use of English) and is re-drillable from the mistake hub, all
// through the existing paths. part1 is fixed at 8 gaps, hence exactly 8 words.

export const WORD_LIST_SIZE = 8;

export function assembleWordListPart1(
  exam: Exam,
  items: { word: string; drill: ContextualDrill }[],
): Exercise {
  if (items.length !== WORD_LIST_SIZE) {
    throw new Error(`Word-list drill needs exactly ${WORD_LIST_SIZE} words.`);
  }

  const options: Record<string, string[]> = {};
  const correctAnswers: Record<string, string> = {};
  const sentences: string[] = [];

  items.forEach((item, i) => {
    const gap = `gap${i + 1}`;
    // generateContextualDrillAction guarantees one "____" blank; map it to the
    // part1 gap token. Defensive: if the blank is missing, append the token so
    // the part-shape validator (which requires gap tokens) still passes.
    let sentence = item.drill.sentence.replace("____", `[${gap}]`);
    if (!sentence.includes(`[${gap}]`)) sentence = `${sentence} [${gap}]`;
    sentences.push(sentence);
    options[gap] = item.drill.options;
    correctAnswers[gap] = item.drill.options[item.drill.correctIndex];
  });

  return exerciseSchema.parse({
    type: "use_of_english_part1",
    exam,
    title: "Vocabulary drill",
    topic: "your word list",
    text: sentences.join("\n\n"),
    options,
    correctAnswers,
  });
}
