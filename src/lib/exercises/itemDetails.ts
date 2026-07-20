import type { Exercise } from "@/lib/exercises/types";

export const PART_NAMES: Record<string, string> = {
  part1: "Multiple Choice Cloze",
  part2: "Open Cloze",
  part3: "Word Formation",
  part4: "Key Word Transformation",
  part5: "Reading Multiple Choice",
  part6: "Gapped Text",
  part7: "Multiple Matching",
  ielts_reading_tfng: "IELTS Reading: True / False / Not Given",
  ielts_reading_headings: "IELTS Reading: Matching Headings",
  ielts_reading_completion: "IELTS Reading: Completion",
  writing_part1: "Writing Part 1",
  writing_part2: "Writing Part 2",
  ielts_listening_completion: "IELTS Listening: Completion",
  ielts_listening_mcq: "IELTS Listening: Multiple Choice",
  listening_part1: "Listening Multiple Choice",
  listening_part2: "Listening Sentence Completion",
  listening_part3: "Listening Multiple Matching",
  listening_part4: "Listening Multiple Choice (Interview)",
  speaking_part1: "Speaking Interview",
  speaking_part2: "Speaking Long Turn",
  speaking_part3: "Speaking Collaborative Task",
  speaking_part4: "Speaking Discussion",
  ielts_speaking_part1: "IELTS Speaking: Interview",
  ielts_speaking_part2: "IELTS Speaking: Long Turn",
  ielts_speaking_part3: "IELTS Speaking: Discussion",
  dele_reading_matching: "DELE Lectura: Relacionar",
  dele_reading_gapped: "DELE Lectura: Completar el texto",
  dele_reading_cloze: "DELE Lectura: Rellenar huecos",
  dele_listening_mcq: "DELE Audición: Opción múltiple",
  dele_listening_matching: "DELE Audición: Relacionar",
  dele_speaking_monologo: "DELE Expresión oral: Monólogo",
  dele_speaking_photo: "DELE Expresión oral: Descripción de foto",
  delf_reading_mcq: "DELF Lecture : QCM",
  delf_reading_matching: "DELF Lecture : Associer",
  delf_listening_mcq: "DELF Oral : QCM",
  delf_listening_matching: "DELF Oral : Associer",
  delf_speaking_monologue: "DELF Expression orale : Monologue",
  delf_speaking_interaction: "DELF Expression orale : Interaction",
  goethe_reading_mcq: "Goethe Lesen: Multiple Choice",
  goethe_reading_matching: "Goethe Lesen: Zuordnen",
  goethe_listening_mcq: "Goethe Hören: Multiple Choice",
  goethe_listening_matching: "Goethe Hören: Zuordnen",
  goethe_speaking_monolog: "Goethe Sprechen: Monolog",
  goethe_speaking_interaction: "Goethe Sprechen: Gespräch",
  toefl_reading_mcq: "TOEFL Reading: Multiple Choice",
  toefl_listening_mcq: "TOEFL Listening: Multiple Choice",
  toefl_speaking_independent: "TOEFL Speaking: Independent Task",
  toefl_speaking_integrated: "TOEFL Speaking: Integrated Task",
};

const PART_RANGE: Record<string, number> = {
  part1: 1,
  part2: 9,
  part3: 17,
  part4: 25,
  part5: 31,
  part6: 37,
  part7: 44,
  ielts_reading_tfng: 1,
  ielts_reading_headings: 1,
  ielts_reading_completion: 1,
  ielts_listening_completion: 1,
  ielts_listening_mcq: 1,
  writing_part1: 54,
  writing_part2: 55,
  listening_part1: 56,
  listening_part2: 64,
  listening_part3: 74,
  listening_part4: 79,
  speaking_part1: 86,
  speaking_part2: 87,
  speaking_part3: 88,
  speaking_part4: 89,
  ielts_speaking_part1: 1,
  ielts_speaking_part2: 1,
  ielts_speaking_part3: 1,
  dele_reading_matching: 1,
  dele_reading_gapped: 1,
  dele_reading_cloze: 1,
  dele_listening_mcq: 1,
  dele_listening_matching: 1,
  dele_speaking_monologo: 1,
  dele_speaking_photo: 1,
  delf_reading_mcq: 1,
  delf_reading_matching: 1,
  delf_listening_mcq: 1,
  delf_listening_matching: 1,
  delf_speaking_monologue: 1,
  delf_speaking_interaction: 1,
  goethe_reading_mcq: 1,
  goethe_reading_matching: 1,
  goethe_listening_mcq: 1,
  goethe_listening_matching: 1,
  goethe_speaking_monolog: 1,
  goethe_speaking_interaction: 1,
  toefl_reading_mcq: 1,
  toefl_listening_mcq: 1,
  toefl_speaking_independent: 1,
  toefl_speaking_integrated: 1,
};

export function indexFromKey(key: string): number {
  const match = key.match(/\d+/);
  return match ? Number(match[0]) : 1;
}

export function formatPartLabel(part: string): string {
  if (part === "ielts_reading_tfng") return "IELTS Reading — True/False/Not Given";
  if (part === "ielts_reading_headings") return "IELTS Reading — Matching Headings";
  if (part === "ielts_reading_completion") return "IELTS Reading — Completion";
  if (part === "ielts_listening_completion") return "IELTS Listening — Completion";
  if (part === "ielts_listening_mcq") return "IELTS Listening — Multiple Choice";
  if (part === "listening_part1") return "Listening Part 1";
  if (part === "listening_part2") return "Listening Part 2";
  if (part === "listening_part3") return "Listening Part 3";
  if (part === "listening_part4") return "Listening Part 4";
  if (part === "writing_part1") return "Writing Part 1";
  if (part === "writing_part2") return "Writing Part 2";
  if (part === "speaking_part1") return "Speaking Part 1";
  if (part === "speaking_part2") return "Speaking Part 2";
  if (part === "speaking_part3") return "Speaking Part 3";
  if (part === "speaking_part4") return "Speaking Part 4";
  if (part === "ielts_speaking_part1") return "IELTS Speaking Part 1";
  if (part === "ielts_speaking_part2") return "IELTS Speaking Part 2";
  if (part === "ielts_speaking_part3") return "IELTS Speaking Part 3";
  if (part === "dele_reading_matching") return "DELE Lectura — Relacionar";
  if (part === "dele_reading_gapped") return "DELE Lectura — Completar el texto";
  if (part === "dele_reading_cloze") return "DELE Lectura — Rellenar huecos";
  if (part === "dele_listening_mcq") return "DELE Audición — Opción múltiple";
  if (part === "dele_listening_matching") return "DELE Audición — Relacionar";
  if (part === "dele_speaking_monologo") return "DELE Expresión oral — Monólogo";
  if (part === "dele_speaking_photo") return "DELE Expresión oral — Descripción de foto";
  if (part === "delf_reading_mcq") return "DELF Compréhension — QCM";
  if (part === "delf_reading_matching") return "DELF Compréhension — Associer";
  if (part === "delf_listening_mcq") return "DELF Oral — QCM";
  if (part === "delf_listening_matching") return "DELF Oral — Associer";
  if (part === "delf_speaking_monologue") return "DELF Expression orale — Monologue";
  if (part === "delf_speaking_interaction") return "DELF Expression orale — Interaction";
  if (part === "goethe_reading_mcq") return "Goethe Lesen — Multiple Choice";
  if (part === "goethe_reading_matching") return "Goethe Lesen — Zuordnen";
  if (part === "goethe_listening_mcq") return "Goethe Hören — Multiple Choice";
  if (part === "goethe_listening_matching") return "Goethe Hören — Zuordnen";
  if (part === "goethe_speaking_monolog") return "Goethe Sprechen — Monolog";
  if (part === "goethe_speaking_interaction") return "Goethe Sprechen — Gespräch";
  if (part === "toefl_reading_mcq") return "TOEFL Reading — Multiple Choice";
  if (part === "toefl_listening_mcq") return "TOEFL Listening — Multiple Choice";
  if (part === "toefl_speaking_independent") return "TOEFL Speaking — Independent Task";
  if (part === "toefl_speaking_integrated") return "TOEFL Speaking — Integrated Task";
  return part
    .replace(/^part(\d+)$/i, "Part $1")
    .replace(/_part(\d+)$/i, " Part $1")
    .replace(/_/g, " ");
}

export function questionNumberForKey(part: string, key: string) {
  return (PART_RANGE[part] ?? 1) + indexFromKey(key) - 1;
}

const GAP_TOKEN_RE_GLOBAL = /(?:\[|\(|\{|<)?\bgap\d+\b(?:\]|\)|\}|>)?/gi;
const BLANK_GLYPH = "  _____  ";

function previewSentenceForGap(text: string, gapKey: string): string | null {
  const tokenRe = new RegExp(`(?:\\[|\\(|\\{|<)?\\b${gapKey}\\b(?:\\]|\\)|\\}|>)?`, "i");
  const match = tokenRe.exec(text);
  if (!match) return null;
  const idx = match.index;
  const sentenceStart = (() => {
    const last = Math.max(
      text.lastIndexOf(". ", idx - 1),
      text.lastIndexOf("! ", idx - 1),
      text.lastIndexOf("? ", idx - 1),
      text.lastIndexOf("\n", idx - 1),
    );
    return last >= 0 ? last + 1 : 0;
  })();
  const afterIdx = idx + match[0].length;
  const remainder = text.slice(afterIdx);
  const tail = remainder.search(/[.!?](?:\s|$)|\n/);
  const sentenceEnd = tail >= 0 ? afterIdx + tail + 1 : text.length;
  const raw = text.slice(sentenceStart, sentenceEnd).trim();
  const withBlank = raw.replace(GAP_TOKEN_RE_GLOBAL, BLANK_GLYPH);
  return withBlank.replace(/\s+/g, " ").trim();
}

export function itemKeysForExercise(exercise: Exercise) {
  switch (exercise.type) {
    case "use_of_english_part1":
    case "use_of_english_part2":
    case "use_of_english_part3":
      return Array.from({ length: 8 }, (_, index) => `gap${index + 1}`);
    case "listening_part2":
      return Array.from({ length: 10 }, (_, index) => `gap${index + 1}`);
    case "listening_part3":
      return exercise.extracts.map((_, index) => `prompt${index + 1}`);
    case "listening_part4":
      return exercise.questions.map((_, index) => `q${index + 1}`);
    case "use_of_english_part4":
      return exercise.items.map((_, index) => `item${index + 1}`);
    case "reading_part5":
    case "delf_reading_mcq":
    case "goethe_reading_mcq":
    case "toefl_reading_mcq":
      return exercise.questions.map((_, index) => `q${index + 1}`);
    case "reading_part6":
      return exercise.correctOrder.map((_, index) => `gap${index + 1}`);
    case "reading_part7":
    case "dele_reading_matching":
    case "delf_reading_matching":
    case "goethe_reading_matching":
      return exercise.prompts.map((_, index) => `prompt${index + 1}`);
    case "dele_reading_gapped":
      return exercise.correctOrder.map((_, index) => `gap${index + 1}`);
    case "dele_reading_cloze":
      return Array.from({ length: 8 }, (_, index) => `gap${index + 1}`);
    case "ielts_reading_tfng":
      return exercise.statements.map((_, index) => `q${index + 1}`);
    case "ielts_reading_headings":
      return exercise.paragraphs.map((_, index) => `q${index + 1}`);
    case "ielts_reading_completion":
      return exercise.items.map((_, index) => `gap${index + 1}`);
    case "ielts_listening_completion":
      return exercise.items.map((_, index) => `gap${index + 1}`);
    case "ielts_listening_mcq":
    case "dele_listening_mcq":
    case "delf_listening_mcq":
    case "goethe_listening_mcq":
    case "toefl_listening_mcq":
      return exercise.questions.map((_, index) => `q${index + 1}`);
    case "dele_listening_matching":
    case "delf_listening_matching":
    case "goethe_listening_matching":
      return exercise.extracts.map((_, index) => `prompt${index + 1}`);
    case "listening_part1":
      return exercise.extracts.map((_, index) => `extract${index + 1}`);
    case "writing_part1":
    case "writing_part2":
      return ["essay"];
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
    case "goethe_speaking_interaction":
    case "toefl_speaking_independent":
    case "toefl_speaking_integrated":
      // Speaking is graded holistically (4 criteria), not per-item —
      // it produces no drillable mistake items.
      return [];
  }
}

export function describeExerciseItem(
  exercise: Exercise,
  key: string,
): { prompt: string; context?: string; choices?: string[]; correctAnswer: string } | null {
  const idx = indexFromKey(key) - 1;

  switch (exercise.type) {
    case "use_of_english_part1": {
      const correct = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      const preview = previewSentenceForGap(exercise.text, key);
      return {
        prompt: preview ?? "Choose the best word for the blank.",
        context: exercise.text,
        choices: exercise.options[key as keyof typeof exercise.options],
        correctAnswer: correct,
      };
    }
    case "use_of_english_part2":
    case "use_of_english_part3": {
      const correct = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      if (exercise.type === "use_of_english_part3") {
        const base = exercise.baseWords[key as keyof typeof exercise.baseWords];
        return {
          prompt: `Form the correct word from "${base}".`,
          context: exercise.text,
          correctAnswer: correct,
        };
      }
      const preview = previewSentenceForGap(exercise.text, key);
      return {
        prompt: preview ?? "Fill in the missing word.",
        context: exercise.text,
        correctAnswer: correct,
      };
    }
    case "use_of_english_part4": {
      const item = exercise.items[idx];
      if (!item) return null;
      return {
        prompt: `${item.originalSentence} (key word: ${item.keyWord})`,
        context: `${item.startFragment} _____ ${item.endFragment}`,
        correctAnswer: item.correctAnswer,
      };
    }
    case "reading_part5":
    case "delf_reading_mcq":
    case "goethe_reading_mcq":
    case "toefl_reading_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.prompt ?? `Question ${idx + 1}`,
        context: exercise.text,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "ielts_reading_tfng": {
      const statement = exercise.statements[idx];
      if (!statement) return null;
      return {
        prompt: statement.text,
        context: exercise.passage,
        choices: ["True", "False", "Not Given"],
        correctAnswer: statement.correctAnswer,
      };
    }
    case "ielts_reading_headings": {
      const paragraph = exercise.paragraphs[idx];
      if (!paragraph) return null;
      return {
        prompt: `Paragraph ${idx + 1}`,
        context: paragraph.content,
        choices: exercise.headings.map((heading) => `${heading.id}. ${heading.text}`),
        correctAnswer: paragraph.correctHeading,
      };
    }
    case "ielts_reading_completion": {
      const item = exercise.items[idx];
      if (!item) return null;
      const note = `${item.textBefore} _____ ${item.textAfter}`.replace(/\s+/g, " ").trim();
      return {
        prompt: note,
        context: exercise.passage,
        correctAnswer: item.answer,
      };
    }
    case "ielts_listening_completion": {
      const item = exercise.items[idx];
      if (!item) return null;
      const note = `${item.textBefore} _____ ${item.textAfter}`.replace(/\s+/g, " ").trim();
      return {
        prompt: note,
        context: `IELTS listening completion — ${exercise.title}`,
        correctAnswer: item.answer,
      };
    }
    case "ielts_listening_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `IELTS listening multiple choice — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "dele_listening_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `DELE comprensión auditiva — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "toefl_listening_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `TOEFL listening multiple choice — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "delf_listening_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `DELF compréhension de l'oral — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "goethe_listening_mcq": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `Goethe Hören — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "dele_listening_matching": {
      const extract = exercise.extracts[idx];
      if (!extract) return null;
      const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      return {
        prompt: `Persona ${idx + 1}: ${extract.speaker.role}`,
        context: `DELE comprensión auditiva (relacionar) — ${exercise.title}`,
        choices: exercise.options.map((opt, i) => `${letters[i]}. ${opt}`),
        correctAnswer: extract.correctOption,
      };
    }
    case "delf_listening_matching": {
      const extract = exercise.extracts[idx];
      if (!extract) return null;
      const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      return {
        prompt: `Personne ${idx + 1} : ${extract.speaker.role}`,
        context: `DELF compréhension de l'oral (associer) — ${exercise.title}`,
        choices: exercise.options.map((opt, i) => `${letters[i]}. ${opt}`),
        correctAnswer: extract.correctOption,
      };
    }
    case "goethe_listening_matching": {
      const extract = exercise.extracts[idx];
      if (!extract) return null;
      const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      return {
        prompt: `Person ${idx + 1}: ${extract.speaker.role}`,
        context: `Goethe Hören (Zuordnen) — ${exercise.title}`,
        choices: exercise.options.map((opt, i) => `${letters[i]}. ${opt}`),
        correctAnswer: extract.correctOption,
      };
    }
    case "reading_part6": {
      return {
        prompt: "Choose the paragraph that best fits this position in the text.",
        context: exercise.text,
        choices: exercise.paragraphs.map((paragraph) => `${paragraph.id}. ${paragraph.content}`),
        correctAnswer: exercise.correctOrder[idx] ?? "",
      };
    }
    case "reading_part7":
    case "dele_reading_matching":
    case "delf_reading_matching":
    case "goethe_reading_matching": {
      const prompt = exercise.prompts[idx];
      if (!prompt) return null;
      return {
        prompt: prompt.statement,
        choices: exercise.texts.map((entry) => `${entry.id}. ${entry.content}`),
        correctAnswer: prompt.correctTextId,
      };
    }
    case "dele_reading_gapped": {
      return {
        prompt: "Elija el párrafo que mejor encaja en este hueco del texto.",
        context: exercise.text,
        choices: exercise.paragraphs.map((paragraph) => `${paragraph.id}. ${paragraph.content}`),
        correctAnswer: exercise.correctOrder[idx] ?? "",
      };
    }
    case "dele_reading_cloze": {
      const key = `gap${idx + 1}`;
      const correct = exercise.correctAnswers[key as keyof typeof exercise.correctAnswers];
      const preview = previewSentenceForGap(exercise.text, key);
      return {
        prompt: preview ?? "Elija la mejor opción para el hueco.",
        context: exercise.text,
        choices: exercise.options[key as keyof typeof exercise.options],
        correctAnswer: correct,
      };
    }
    case "listening_part1": {
      const extract = exercise.extracts[idx];
      if (!extract) return null;
      return {
        prompt: `${extract.contextPrompt} ${extract.question}`,
        context: extract.contextPrompt,
        choices: extract.options,
        correctAnswer: extract.correctAnswer,
      };
    }
    case "listening_part2": {
      const sentence = exercise.sentences[idx];
      if (!sentence) return null;
      const note = `${sentence.textBefore} _____ ${sentence.textAfter}`.replace(/\s+/g, " ").trim();
      return {
        prompt: note,
        context: `Listening sentence completion — ${exercise.title}`,
        correctAnswer: sentence.answer,
      };
    }
    case "listening_part3": {
      const extract = exercise.extracts[idx];
      if (!extract) return null;
      const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      return {
        prompt: `Speaker ${idx + 1}: ${extract.speaker.role}`,
        context: `Listening multiple matching — ${exercise.title}`,
        choices: exercise.options.map((opt, i) => `${letters[i]}. ${opt}`),
        correctAnswer: extract.correctOption,
      };
    }
    case "listening_part4": {
      const question = exercise.questions[idx];
      if (!question) return null;
      return {
        prompt: question.question,
        context: `Listening interview — ${exercise.title}`,
        choices: question.options,
        correctAnswer: question.correctAnswer,
      };
    }
    case "writing_part1":
    case "writing_part2": {
      return {
        prompt: exercise.prompt,
        context: exercise.title,
        correctAnswer: "",
      };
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
    case "goethe_speaking_interaction":
    case "toefl_speaking_independent":
    case "toefl_speaking_integrated":
      // No per-item view — speaking is conversational + holistically graded.
      return null;
  }
}
