import type { Exercise } from "@/lib/exercises/types";

export interface ScoreResult {
  score: number;
  maxScore: number;
  perItem: Record<string, boolean>;
}

function norm(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function scoreExercise(
  exercise: Exercise,
  userAnswers: Record<string, string> | Record<string, string[]>,
  aiAccepted?: Record<string, boolean>,
): ScoreResult {
  const perItem: Record<string, boolean> = {};

  switch (exercise.type) {
    case "use_of_english_part1": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        perItem[key] =
          (userAnswers[key] as string) ===
          exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      }
      break;
    }
    case "use_of_english_part2":
    case "use_of_english_part3": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        const got = String(userAnswers[key] ?? "");
        const expected = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
        perItem[key] = norm(got) === norm(expected);
      }
      break;
    }
    case "use_of_english_part4": {
      exercise.items.forEach((item, index) => {
        const key = `item${index + 1}`;
        perItem[key] = norm(String(userAnswers[key] ?? "")) === norm(item.correctAnswer);
      });
      break;
    }
    case "reading_part5":
    case "delf_reading_mcq":
    case "goethe_reading_mcq":
    case "toefl_reading_mcq": {
      exercise.questions.forEach((question, index) => {
        const key = `q${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === question.correctAnswer;
      });
      break;
    }
    case "ielts_reading_tfng": {
      // Exact-match on the verdict string (True / False / Not Given), keyed q1..qN.
      exercise.statements.forEach((statement, index) => {
        const key = `q${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === statement.correctAnswer;
      });
      break;
    }
    case "ielts_reading_headings": {
      // Exact-match on the chosen heading id per paragraph, keyed q1..qN.
      exercise.paragraphs.forEach((paragraph, index) => {
        const key = `q${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === paragraph.correctHeading;
      });
      break;
    }
    case "ielts_reading_completion": {
      // Fuzzy text match on the verbatim-from-passage answer, keyed gap1..gapN
      // (verifyAlternativeAnswers accepts valid form variants on top).
      exercise.items.forEach((item, index) => {
        const key = `gap${index + 1}`;
        perItem[key] = norm(String(userAnswers[key] ?? "")) === norm(item.answer);
      });
      break;
    }
    case "reading_part6": {
      exercise.correctOrder.forEach((paragraphId, index) => {
        const key = `gap${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === paragraphId;
      });
      break;
    }
    case "reading_part7":
    case "dele_reading_matching":
    case "delf_reading_matching":
    case "goethe_reading_matching": {
      exercise.prompts.forEach((prompt, index) => {
        const key = `prompt${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === prompt.correctTextId;
      });
      break;
    }
    case "dele_reading_gapped": {
      exercise.correctOrder.forEach((paragraphId, index) => {
        const key = `gap${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === paragraphId;
      });
      break;
    }
    case "dele_reading_cloze": {
      for (let i = 1; i <= 8; i += 1) {
        const key = `gap${i}`;
        perItem[key] =
          (userAnswers[key] as string) ===
          exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      }
      break;
    }
    case "listening_part1": {
      exercise.extracts.forEach((extract, index) => {
        const key = `extract${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === extract.correctAnswer;
      });
      break;
    }
    case "listening_part2": {
      exercise.sentences.forEach((sentence, index) => {
        const key = `gap${index + 1}`;
        perItem[key] = norm(String(userAnswers[key] ?? "")) === norm(sentence.answer);
      });
      break;
    }
    case "ielts_listening_completion": {
      exercise.items.forEach((item, index) => {
        const key = `gap${index + 1}`;
        perItem[key] = norm(String(userAnswers[key] ?? "")) === norm(item.answer);
      });
      break;
    }
    case "ielts_listening_mcq":
    case "dele_listening_mcq":
    case "delf_listening_mcq":
    case "goethe_listening_mcq":
    case "toefl_listening_mcq": {
      exercise.questions.forEach((question, index) => {
        const key = `q${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === question.correctAnswer;
      });
      break;
    }
    case "dele_listening_matching":
    case "delf_listening_matching":
    case "goethe_listening_matching": {
      exercise.extracts.forEach((extract, index) => {
        const key = `prompt${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === extract.correctOption;
      });
      break;
    }
    case "listening_part3": {
      exercise.extracts.forEach((extract, index) => {
        const key = `prompt${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === extract.correctOption;
      });
      break;
    }
    case "listening_part4": {
      exercise.questions.forEach((question, index) => {
        const key = `q${index + 1}`;
        perItem[key] = (userAnswers[key] as string) === question.correctAnswer;
      });
      break;
    }
    case "writing_part1":
    case "writing_part2": {
      // Writing is graded by aiWritingFeedback, not per-item booleans.
      // Return an empty per-item map so this path is a safe no-op.
      return { score: 0, maxScore: 0, perItem: {} };
    }
    case "speaking_part1":
    case "speaking_part2":
    case "speaking_part3":
    case "speaking_part4":
    case "ielts_speaking_part1":
    case "ielts_speaking_part2":
    case "ielts_speaking_part3":
    case "dele_speaking_monologo":
    case "dele_speaking_photo":
    case "delf_speaking_monologue":
    case "delf_speaking_interaction":
    case "goethe_speaking_monolog":
    case "goethe_speaking_interaction": {
      // Speaking is graded by gradeSpeaking (holistic criteria), not per-item
      // booleans, and is excluded upstream via isSpeakingSlug. Safe no-op.
      return { score: 0, maxScore: 0, perItem: {} };
    }
  }

  if (aiAccepted) {
    for (const key of Object.keys(perItem)) {
      if (!perItem[key] && aiAccepted[key]) {
        perItem[key] = true;
      }
    }
  }

  const maxScore = Object.keys(perItem).length;
  const score = Object.values(perItem).filter(Boolean).length;
  return { score, maxScore, perItem };
}

export function totalsFromPerItem(perItem: Record<string, boolean>) {
  const maxScore = Object.keys(perItem).length;
  const score = Object.values(perItem).filter(Boolean).length;
  return { score, maxScore };
}
