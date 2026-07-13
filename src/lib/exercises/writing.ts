import { z } from "zod";
import type { Exam, PartId } from "@/lib/exercises/types";

export const WRITING_GENRES = [
  "note",
  "story",
  "email",
  "letter",
  "article",
  "essay",
  "discursive_essay",
  "proposal",
  "report",
  "review",
  "chart_description",
  // TOEFL iBT writing tasks (Phase 6.7). Must mirror writingGenreEnum in types.ts.
  "integrated_summary",
  "academic_discussion",
] as const;
export const writingGenreSchema = z.enum(WRITING_GENRES);
export type WritingGenre = z.infer<typeof writingGenreSchema>;

export type WritingPartId = Extract<PartId, "writing_part1" | "writing_part2">;
export const WRITING_PART_IDS = ["writing_part1", "writing_part2"] as const;

export function isWritingPart(part: string): part is WritingPartId {
  return part === "writing_part1" || part === "writing_part2";
}

export function isWritingExerciseType(
  type: string,
): type is "writing_part1" | "writing_part2" {
  return isWritingPart(type);
}

// Fixed genre per level for the compulsory Part 1.
export const WRITING_PART1_GENRE_BY_LEVEL: Record<Exam, WritingGenre> = {
  KET: "note",
  PET: "email",
  FCE: "essay",
  CAE: "essay",
  CPE: "discursive_essay",
  IELTS_A: "chart_description",
  IELTS_GT: "letter",
  // DELE Tarea 1 is a letter/email (carta) responding to an input.
  DELE_A1: "letter",
  DELE_A2: "letter",
  DELE_B1: "letter",
  DELE_B2: "letter",
  DELE_C1: "letter",
  DELE_C2: "letter",
  // DELF Tâche 1 is a letter/email (courrier) responding to a situation.
  DELF_A1: "letter",
  DELF_A2: "letter",
  DELF_B1: "letter",
  DELF_B2: "letter",
  DALF_C1: "letter",
  DALF_C2: "letter",
  // Goethe Schreiben Teil 1 is a letter/email (Brief/E-Mail) responding to a situation.
  GOETHE_A1: "letter",
  GOETHE_A2: "letter",
  GOETHE_B1: "letter",
  GOETHE_B2: "letter",
  GOETHE_C1: "letter",
  GOETHE_C2: "letter",
  // TOEFL Task 1 is the integrated read+listen summary.
  TOEFL: "integrated_summary",
};

// User-pickable genres per level for Part 2.
export const WRITING_PART2_GENRES_BY_LEVEL: Record<Exam, WritingGenre[]> = {
  KET: ["story"],
  PET: ["article", "story"],
  FCE: ["email", "letter", "article", "report", "review"],
  CAE: ["email", "letter", "proposal", "report", "review"],
  CPE: ["article", "letter", "report", "review"],
  // IELTS Task 2 is always an essay (no genre choice).
  IELTS_A: ["essay"],
  IELTS_GT: ["essay"],
  // DELE Tarea 2 is an opinion/argument text (ensayo).
  DELE_A1: ["essay"],
  DELE_A2: ["essay"],
  DELE_B1: ["essay"],
  DELE_B2: ["essay"],
  DELE_C1: ["essay"],
  DELE_C2: ["essay"],
  // DELF Tâche 2 is an opinion/argument text (essai / prise de position).
  DELF_A1: ["essay"],
  DELF_A2: ["essay"],
  DELF_B1: ["essay"],
  DELF_B2: ["essay"],
  DALF_C1: ["essay"],
  DALF_C2: ["essay"],
  // Goethe Schreiben Teil 2 is an opinion text (Meinungstext / Forumsbeitrag).
  GOETHE_A1: ["essay"],
  GOETHE_A2: ["essay"],
  GOETHE_B1: ["essay"],
  GOETHE_B2: ["essay"],
  GOETHE_C1: ["essay"],
  GOETHE_C2: ["essay"],
  // TOEFL Task 2 is "Writing for an Academic Discussion".
  TOEFL: ["academic_discussion"],
};

// Min / max word count per (level, part).
export const WRITING_WORD_RANGE: Record<Exam, Record<WritingPartId, [number, number]>> = {
  KET: { writing_part1: [25, 999], writing_part2: [35, 999] },
  PET: { writing_part1: [90, 110], writing_part2: [90, 110] },
  FCE: { writing_part1: [140, 190], writing_part2: [140, 190] },
  CAE: { writing_part1: [220, 260], writing_part2: [220, 260] },
  CPE: { writing_part1: [240, 280], writing_part2: [280, 320] },
  // IELTS: Task 1 "at least 150", Task 2 "at least 250" (generous upper bound).
  IELTS_A: { writing_part1: [150, 240], writing_part2: [250, 380] },
  IELTS_GT: { writing_part1: [150, 240], writing_part2: [250, 380] },
  // DELE: B1 Tarea 1 ~100, Tarea 2 ~130; B2 Tarea 1 ~150, Tarea 2 ~180.
  DELE_A1: { writing_part1: [25, 45], writing_part2: [30, 55] },
  DELE_A2: { writing_part1: [40, 70], writing_part2: [60, 90] },
  DELE_B1: { writing_part1: [100, 130], writing_part2: [130, 160] },
  DELE_B2: { writing_part1: [150, 180], writing_part2: [180, 220] },
  DELE_C1: { writing_part1: [150, 200], writing_part2: [200, 250] },
  DELE_C2: { writing_part1: [150, 220], writing_part2: [250, 300] },
  // DELF: B1 Tâche 1 (courrier) ~100, Tâche 2 (essai) ~160; B2 Tâche 1 ~150,
  // Tâche 2 (prise de position) ~250.
  DELF_A1: { writing_part1: [25, 45], writing_part2: [30, 55] },
  DELF_A2: { writing_part1: [40, 70], writing_part2: [60, 90] },
  DELF_B1: { writing_part1: [100, 130], writing_part2: [130, 180] },
  DELF_B2: { writing_part1: [150, 180], writing_part2: [200, 280] },
  DALF_C1: { writing_part1: [200, 250], writing_part2: [200, 250] },
  DALF_C2: { writing_part1: [200, 250], writing_part2: [250, 300] },
  // Goethe: B1 Teil 1 (E-Mail) ~80-110, Teil 2 (Forumsbeitrag) ~80-120;
  // B2 Teil 1 ~100-140, Teil 2 (Meinungstext) ~150-200; C2 Teil 2 ~300+.
  GOETHE_A1: { writing_part1: [25, 45], writing_part2: [30, 55] },
  GOETHE_A2: { writing_part1: [40, 70], writing_part2: [60, 90] },
  GOETHE_B1: { writing_part1: [80, 110], writing_part2: [80, 120] },
  GOETHE_B2: { writing_part1: [100, 140], writing_part2: [150, 200] },
  GOETHE_C1: { writing_part1: [120, 180], writing_part2: [230, 280] },
  GOETHE_C2: { writing_part1: [150, 220], writing_part2: [300, 350] },
  // TOEFL: Task 1 (integrated) 150-225; Task 2 (academic discussion) "at least
  // 100" (generous upper bound).
  TOEFL: { writing_part1: [150, 225], writing_part2: [100, 160] },
};

export const WRITING_GENRE_LABEL: Record<WritingGenre, string> = {
  note: "Email / note",
  story: "Short story",
  email: "Email",
  letter: "Letter",
  article: "Article",
  essay: "Essay",
  discursive_essay: "Discursive summary essay",
  proposal: "Proposal",
  report: "Report",
  review: "Review",
  chart_description: "Chart description",
  integrated_summary: "Integrated summary",
  academic_discussion: "Academic discussion",
};

export interface WritingPartSpec {
  selectorLabel: string;
  selectorName: string;
  examHeading: string;
  taskTypes: string;
  wordTarget: string;
  minimumWords: number;
  allowedGenres: WritingGenre[];
  fixedGenre?: WritingGenre;
  promptInstruction: string;
}

export const WRITING_EXAM_SPECS: Record<Exam, Record<WritingPartId, WritingPartSpec>> = {
  KET: {
    writing_part1: {
      selectorLabel: "Part 6",
      selectorName: "Guided writing",
      examHeading: "READING AND WRITING - PART 6",
      taskTypes: "short email or note",
      wordTarget: "25+ words",
      minimumWords: 25,
      allowedGenres: ["note"],
      fixedGenre: "note",
      promptInstruction:
        "Write a short email or note. Use all the information in the task and write at least 25 words.",
    },
    writing_part2: {
      selectorLabel: "Part 7",
      selectorName: "Picture story",
      examHeading: "READING AND WRITING - PART 7",
      taskTypes: "short story from three picture prompts",
      wordTarget: "35+ words",
      minimumWords: 35,
      allowedGenres: ["story"],
      fixedGenre: "story",
      promptInstruction:
        "Write a short story based on three picture prompts. Use all three pictures and write at least 35 words.",
    },
  },
  PET: {
    writing_part1: {
      selectorLabel: "Part 1",
      selectorName: "Email",
      examHeading: "WRITING - PART 1",
      taskTypes: "email",
      wordTarget: "about 100 words",
      minimumWords: 80,
      allowedGenres: ["email"],
      fixedGenre: "email",
      promptInstruction:
        "Write an email of about 100 words, answering the email and all notes provided.",
    },
    writing_part2: {
      selectorLabel: "Part 2",
      selectorName: "Article or story",
      examHeading: "WRITING - PART 2",
      taskTypes: "article or story",
      wordTarget: "about 100 words",
      minimumWords: 80,
      allowedGenres: ["article", "story"],
      promptInstruction:
        "Choose one task type and write about 100 words, answering the question fully.",
    },
  },
  FCE: {
    writing_part1: {
      selectorLabel: "Part 1",
      selectorName: "Essay",
      examHeading: "WRITING - PART 1",
      taskTypes: "essay",
      wordTarget: "140-190 words",
      minimumWords: 140,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Write an essay giving your opinion, using the two given ideas and adding one idea of your own.",
    },
    writing_part2: {
      selectorLabel: "Part 2",
      selectorName: "Article, email, letter, report or review",
      examHeading: "WRITING - PART 2",
      taskTypes: "article, email, letter, report or review",
      wordTarget: "140-190 words",
      minimumWords: 140,
      allowedGenres: ["email", "letter", "article", "report", "review"],
      promptInstruction:
        "Write the selected text type for the target reader, following the situation and content points.",
    },
  },
  CAE: {
    writing_part1: {
      selectorLabel: "Part 1",
      selectorName: "Essay",
      examHeading: "WRITING - PART 1",
      taskTypes: "essay",
      wordTarget: "220-260 words",
      minimumWords: 220,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Read the input text and write an essay explaining which two points are most important, giving reasons for your opinion.",
    },
    writing_part2: {
      selectorLabel: "Part 2",
      selectorName: "Email, letter, proposal, report or review",
      examHeading: "WRITING - PART 2",
      taskTypes: "email, letter, proposal, report or review",
      wordTarget: "220-260 words",
      minimumWords: 220,
      allowedGenres: ["email", "letter", "proposal", "report", "review"],
      promptInstruction:
        "Write the selected text type for the stated reader, purpose, and situation.",
    },
  },
  CPE: {
    writing_part1: {
      selectorLabel: "Part 1",
      selectorName: "Source-based discursive essay",
      examHeading: "WRITING - PART 1",
      taskTypes: "discursive essay based on two source texts",
      wordTarget: "240-280 words",
      minimumWords: 240,
      allowedGenres: ["discursive_essay"],
      fixedGenre: "discursive_essay",
      promptInstruction:
        "Read the two source texts, summarise and evaluate their key points, and add your own view in a coherent essay.",
    },
    writing_part2: {
      selectorLabel: "Part 2",
      selectorName: "Article, letter, report or review",
      examHeading: "WRITING - PART 2",
      taskTypes: "article, letter, report or review",
      wordTarget: "280-320 words",
      minimumWords: 280,
      allowedGenres: ["article", "letter", "report", "review"],
      promptInstruction:
        "Write the selected text type in response to the given context and target reader.",
    },
  },
  // IELTS Academic. Task 1 = describe visual data (chart_description genre).
  IELTS_A: {
    writing_part1: {
      selectorLabel: "Task 1",
      selectorName: "Chart description",
      examHeading: "WRITING - TASK 1",
      taskTypes: "chart, graph, table, or process description",
      wordTarget: "at least 150 words",
      minimumWords: 150,
      allowedGenres: ["chart_description"],
      fixedGenre: "chart_description",
      promptInstruction:
        "Summarise the information in the visual by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.",
    },
    writing_part2: {
      selectorLabel: "Task 2",
      selectorName: "Essay",
      examHeading: "WRITING - TASK 2",
      taskTypes: "academic essay",
      wordTarget: "at least 250 words",
      minimumWords: 250,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Write an academic essay responding to the question. Give reasons and relevant examples, in a formal register, in at least 250 words.",
    },
  },
  // IELTS General Training. Task 1 = a letter; Task 2 = an essay.
  IELTS_GT: {
    writing_part1: {
      selectorLabel: "Task 1",
      selectorName: "Letter",
      examHeading: "WRITING - TASK 1",
      taskTypes: "formal, semi-formal, or informal letter",
      wordTarget: "at least 150 words",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Write a letter responding to the situation. Cover all three bullet points in a tone appropriate to the reader, in at least 150 words.",
    },
    writing_part2: {
      selectorLabel: "Task 2",
      selectorName: "Essay",
      examHeading: "WRITING - TASK 2",
      taskTypes: "essay",
      wordTarget: "at least 250 words",
      minimumWords: 250,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Write an essay responding to the question, giving reasons and examples from your own knowledge or experience, in at least 250 words.",
    },
  },
  // DELE — Prueba de Expresión e Interacción Escritas. Tarea 1 = a carta/email
  // responding to an input; Tarea 2 = an opinion/argument text (ensayo). The brief
  // + content are generated in Spanish (the language axis); these specs frame the
  // task and feed the grader. promptInstruction is in Spanish (shown to the candidate).
  DELE_A1: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Mensaje breve",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "nota o mensaje muy breve (postal o correo corto)",
      wordTarget: "25-45 palabras",
      minimumWords: 25,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe una nota o un mensaje muy breve sobre la situación. Usa frases muy sencillas y trata los puntos indicados (25-45 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Texto personal breve",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "texto personal muy sencillo sobre temas cotidianos",
      wordTarget: "30-55 palabras",
      minimumWords: 30,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un texto muy breve y sencillo sobre el tema (por ejemplo, tu rutina, tu familia o tus gustos). Usa frases cortas y vocabulario básico (30-55 palabras).",
    },
  },
  DELE_A2: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Carta o correo breve",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "carta o correo personal breve a partir de un mensaje",
      wordTarget: "40-70 palabras",
      minimumWords: 40,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe una carta o un correo personal respondiendo al mensaje. Trata los puntos indicados con frases sencillas, un saludo y una despedida (40-70 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Texto sobre experiencias",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "texto sencillo sobre experiencias, planes o gustos",
      wordTarget: "60-90 palabras",
      minimumWords: 60,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un texto sencillo sobre el tema contando experiencias, planes o tu opinión básica, con conectores simples (y, pero, porque) (60-90 palabras).",
    },
  },
  DELE_B1: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Carta o correo",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "carta o correo electrónico",
      wordTarget: "100-130 palabras",
      minimumWords: 100,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe una carta o un correo respondiendo a la situación. Trata todos los puntos indicados con un registro adecuado al destinatario (100-130 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Texto de opinión",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "texto de opinión o argumentación",
      wordTarget: "130-160 palabras",
      minimumWords: 130,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un texto expresando y justificando tu opinión sobre el tema, con ejemplos de tu experiencia (130-160 palabras).",
    },
  },
  DELE_B2: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Carta formal",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "carta formal a partir de un texto de entrada (audio o texto)",
      wordTarget: "150-180 palabras",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe una carta formal a partir de la información dada. Cumple el propósito de la tarea con un registro formal y bien organizado (150-180 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Ensayo",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "ensayo argumentativo a partir de un enunciado",
      wordTarget: "180-220 palabras",
      minimumWords: 180,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un ensayo argumentando tu postura sobre el tema. Presenta ventajas e inconvenientes y una conclusión, de forma cohesionada (180-220 palabras).",
    },
  },
  DELE_C1: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Texto formal a partir de fuentes",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "texto formal (carta, informe o reclamación) a partir de un texto de entrada",
      wordTarget: "150-200 palabras",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe un texto formal a partir de la información dada, seleccionando y reformulando los datos relevantes. Cumple el propósito con un registro formal, cohesión y precisión léxica (150-200 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Ensayo argumentativo",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "ensayo argumentativo a partir de un enunciado y, en ocasiones, unos datos",
      wordTarget: "200-250 palabras",
      minimumWords: 200,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un ensayo argumentativo desarrollando tu postura con matices, contraargumentos y una conclusión bien razonada. Usa un registro formal, conectores variados y un léxico preciso (200-250 palabras).",
    },
  },
  DELE_C2: {
    writing_part1: {
      selectorLabel: "Tarea 1",
      selectorName: "Texto a partir de varias fuentes",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 1",
      taskTypes: "texto complejo (artículo, informe o carta) integrando información de varias fuentes",
      wordTarget: "150-220 palabras",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Escribe un texto integrando y contrastando la información de las fuentes, con un propósito comunicativo claro. Demuestra dominio del registro, la cohesión y un léxico rico y preciso (150-220 palabras).",
    },
    writing_part2: {
      selectorLabel: "Tarea 2",
      selectorName: "Ensayo de opinión",
      examHeading: "EXPRESIÓN ESCRITA - TAREA 2",
      taskTypes: "ensayo de opinión o valoración crítica sobre un tema abstracto",
      wordTarget: "250-300 palabras",
      minimumWords: 250,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Escribe un ensayo de opinión o una valoración crítica sobre el tema, con una argumentación sólida, matices, ironía o implicación cuando proceda, y un dominio pleno del registro y la cohesión (250-300 palabras).",
    },
  },
  // DELF — Production écrite. Tâche 1 = a courrier (lettre/courriel) responding to a
  // situation; Tâche 2 = an essai / prise de position. Content generated in French
  // (the language axis); promptInstruction is in French (shown to the candidate).
  DELF_A1: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Message bref",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "note ou message très court (carte postale, courriel bref)",
      wordTarget: "25-45 mots",
      minimumWords: 25,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige une note ou un message très court sur la situation. Utilise des phrases très simples et traite les points indiqués (25-45 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Texte personnel bref",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "texte personnel très simple sur des thèmes quotidiens",
      wordTarget: "30-55 mots",
      minimumWords: 30,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige un texte très court et simple sur le sujet (par exemple ta routine, ta famille ou tes goûts). Utilise des phrases courtes et un vocabulaire de base (30-55 mots).",
    },
  },
  DELF_A2: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Courrier personnel bref",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "lettre ou courriel personnel bref à partir d'un message",
      wordTarget: "40-70 mots",
      minimumWords: 40,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige une lettre ou un courriel personnel répondant au message. Traite les points indiqués avec des phrases simples, une salutation et une formule de fin (40-70 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Texte sur des expériences",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "texte simple sur des expériences, des projets ou des goûts",
      wordTarget: "60-90 mots",
      minimumWords: 60,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige un texte simple sur le sujet en racontant des expériences, des projets ou ton opinion de base, avec des connecteurs simples (et, mais, parce que) (60-90 mots).",
    },
  },
  DELF_B1: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Courrier",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "lettre ou courriel",
      wordTarget: "100-130 mots",
      minimumWords: 100,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige une lettre ou un courriel répondant à la situation. Traite tous les points indiqués dans un registre adapté au destinataire (100-130 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Essai",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "essai d'opinion",
      wordTarget: "130-180 mots",
      minimumWords: 130,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige un texte exprimant et justifiant ton opinion sur le sujet, avec des exemples tirés de ton expérience (130-180 mots).",
    },
  },
  DELF_B2: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Lettre formelle",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "lettre formelle à partir d'une situation",
      wordTarget: "150-180 mots",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige une lettre formelle à partir de la situation donnée. Remplis l'objectif de la tâche avec un registre formel et une organisation claire (150-180 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Prise de position",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "prise de position argumentée (essai, article ou courrier formel)",
      wordTarget: "200-280 mots",
      minimumWords: 200,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige une prise de position argumentée sur le sujet. Présente des arguments pour et contre puis une conclusion, de façon cohérente (200-280 mots).",
    },
  },
  DALF_C1: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Synthèse / texte formel",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "texte formel (lettre, compte rendu ou synthèse) à partir d'un document",
      wordTarget: "200-250 mots",
      minimumWords: 200,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige un texte formel à partir du document fourni en sélectionnant et reformulant les informations pertinentes. Remplis l'objectif avec un registre formel, de la cohésion et de la précision lexicale (200-250 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Essai argumenté",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "essai argumenté à partir d'un sujet de société",
      wordTarget: "200-250 mots",
      minimumWords: 200,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige un essai argumenté en développant ta position avec des nuances, des contre-arguments et une conclusion bien raisonnée. Emploie un registre formel, des connecteurs variés et un lexique précis (200-250 mots).",
    },
  },
  DALF_C2: {
    writing_part1: {
      selectorLabel: "Tâche 1",
      selectorName: "Texte à partir de plusieurs sources",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 1",
      taskTypes: "texte complexe intégrant l'information de plusieurs sources",
      wordTarget: "200-250 mots",
      minimumWords: 200,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Rédige un texte intégrant et confrontant l'information des sources, avec un objectif communicatif précis. Démontre une maîtrise du registre, de la cohésion et un lexique riche et précis (200-250 mots).",
    },
    writing_part2: {
      selectorLabel: "Tâche 2",
      selectorName: "Essai critique",
      examHeading: "PRODUCTION ÉCRITE - TÂCHE 2",
      taskTypes: "essai d'opinion ou appréciation critique sur un thème abstrait",
      wordTarget: "250-300 mots",
      minimumWords: 250,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Rédige un essai d'opinion ou une appréciation critique sur le sujet, avec une argumentation solide, des nuances, de l'ironie ou de l'implicite le cas échéant, et une parfaite maîtrise du registre et de la cohésion (250-300 mots).",
    },
  },
  // Goethe-Zertifikat — Schreiben. Teil 1 = a letter/email (Brief/E-Mail)
  // responding to a situation; Teil 2 = an opinion text (Meinungstext /
  // Forumsbeitrag). German task copy, difficulty calibrated per level.
  GOETHE_A1: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "Kurze Mitteilung",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "kurze Mitteilung oder E-Mail zu einer Alltagssituation",
      wordTarget: "25-45 Wörter",
      minimumWords: 25,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie eine kurze Mitteilung oder E-Mail zu der angegebenen Situation. Beantworten Sie alle Leitpunkte mit sehr einfachen, kurzen Sätzen (25-45 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Kurzer Text",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "sehr kurzer Text über ein vertrautes Thema",
      wordTarget: "30-55 Wörter",
      minimumWords: 30,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie einen sehr kurzen Text über das angegebene vertraute Thema. Verwenden Sie einfache Wörter und kurze Sätze im Präsens (30-55 Wörter).",
    },
  },
  GOETHE_A2: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "Kurze E-Mail",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "kurze E-Mail oder Nachricht zu einer Alltagssituation",
      wordTarget: "40-70 Wörter",
      minimumWords: 40,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie eine kurze E-Mail zu der angegebenen Situation. Gehen Sie auf alle Leitpunkte ein und benutzen Sie einfache Sätze der Niveaustufe A2 (40-70 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Kurzer Meinungstext",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "kurzer Meinungstext über ein alltägliches Thema",
      wordTarget: "60-90 Wörter",
      minimumWords: 60,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie einen kurzen Text mit Ihrer Meinung zum angegebenen Alltagsthema. Begründen Sie Ihre Meinung einfach und klar (60-90 Wörter).",
    },
  },
  GOETHE_B1: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "E-Mail",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "informelle oder halbformelle E-Mail zu einer Situation",
      wordTarget: "80-110 Wörter",
      minimumWords: 80,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie eine E-Mail zu der angegebenen Situation. Gehen Sie auf alle Leitpunkte ein, strukturieren Sie den Text mit Anrede und Gruß und verwenden Sie Sprache der Niveaustufe B1 (80-110 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Forumsbeitrag",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "Forumsbeitrag mit eigener Meinung zu einem Thema",
      wordTarget: "80-120 Wörter",
      minimumWords: 80,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie einen Forumsbeitrag zum angegebenen Thema. Äußern Sie Ihre Meinung, begründen Sie sie mit Beispielen und verbinden Sie die Sätze mit passenden Konnektoren (80-120 Wörter).",
    },
  },
  GOETHE_B2: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "Formeller Brief",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "formeller Brief oder formelle E-Mail (z. B. Beschwerde, Anfrage)",
      wordTarget: "100-140 Wörter",
      minimumWords: 100,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie einen formellen Brief oder eine formelle E-Mail zu der angegebenen Situation. Halten Sie das formelle Register durch, gehen Sie auf alle Leitpunkte ein und achten Sie auf Kohäsion (100-140 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Meinungstext",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "argumentativer Meinungstext zu einem gesellschaftlichen Thema",
      wordTarget: "150-200 Wörter",
      minimumWords: 150,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie einen argumentativen Text zum angegebenen gesellschaftlichen Thema. Entwickeln Sie Ihre Position mit Argumenten und Beispielen, nutzen Sie variierte Konnektoren und Sprache der Niveaustufe B2 (150-200 Wörter).",
    },
  },
  GOETHE_C1: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "Formeller Text",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "formeller Brief, Bericht oder Stellungnahme auf Grundlage einer Vorlage",
      wordTarget: "120-180 Wörter",
      minimumWords: 120,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie einen formellen Text auf Grundlage der angegebenen Situation. Wählen Sie die relevanten Informationen aus, formulieren Sie präzise und halten Sie ein durchgehend angemessenes Register (120-180 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Erörterung",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "ausführliche Erörterung zu einem abstrakten oder gesellschaftlichen Thema",
      wordTarget: "230-280 Wörter",
      minimumWords: 230,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie eine Erörterung zum angegebenen Thema. Entwickeln Sie eine differenzierte Argumentation mit Gegenargumenten und einem begründeten Fazit; verwenden Sie komplexe Strukturen und präzisen Wortschatz der Niveaustufe C1 (230-280 Wörter).",
    },
  },
  GOETHE_C2: {
    writing_part1: {
      selectorLabel: "Teil 1",
      selectorName: "Leserbrief",
      examHeading: "SCHREIBEN - TEIL 1",
      taskTypes: "anspruchsvoller Leserbrief oder formeller Text zu einer Vorlage",
      wordTarget: "150-220 Wörter",
      minimumWords: 150,
      allowedGenres: ["letter"],
      fixedGenre: "letter",
      promptInstruction:
        "Schreiben Sie einen anspruchsvollen Leserbrief oder formellen Text zu der angegebenen Vorlage. Zeigen Sie stilistische Souveränität, nuancierten Wortschatz und vollkommene Registerkontrolle (150-220 Wörter).",
    },
    writing_part2: {
      selectorLabel: "Teil 2",
      selectorName: "Artikel / Essay",
      examHeading: "SCHREIBEN - TEIL 2",
      taskTypes: "ausgearbeiteter Artikel oder Essay zu einem komplexen Thema",
      wordTarget: "300-350 Wörter",
      minimumWords: 300,
      allowedGenres: ["essay"],
      fixedGenre: "essay",
      promptInstruction:
        "Schreiben Sie einen ausgearbeiteten Artikel oder Essay zum angegebenen komplexen Thema. Streben Sie C2-Niveau an: sehr reicher, präziser Wortschatz, variierte komplexe Syntax, nahtlose Kohäsion; Ironie und Nuancen sind willkommen (300-350 Wörter).",
    },
  },
  // TOEFL iBT — Writing section. Task 1 = the integrated read+listen summary
  // (writing_part1, integrated_summary genre, carries an integratedSource the
  // renderer shows + the lecture audio); Task 2 = Writing for an Academic
  // Discussion (writing_part2, sourceTexts = the professor question + 2 posts).
  TOEFL: {
    writing_part1: {
      selectorLabel: "Task 1",
      selectorName: "Integrated writing",
      examHeading: "WRITING - INTEGRATED TASK",
      taskTypes: "read a passage, hear a lecture, summarise how they relate",
      wordTarget: "150-225 words",
      minimumWords: 150,
      allowedGenres: ["integrated_summary"],
      fixedGenre: "integrated_summary",
      promptInstruction:
        "Summarise the points made in the lecture, explaining how they relate to (usually challenge) the specific points made in the reading passage. Write 150-225 words. Do not give your own opinion.",
    },
    writing_part2: {
      selectorLabel: "Task 2",
      selectorName: "Academic discussion",
      examHeading: "WRITING - ACADEMIC DISCUSSION",
      taskTypes: "online-discussion contribution responding to a professor and two students",
      wordTarget: "at least 100 words",
      minimumWords: 100,
      allowedGenres: ["academic_discussion"],
      fixedGenre: "academic_discussion",
      promptInstruction:
        "Write a post contributing to the online class discussion. State and support your own opinion, engaging with the professor's question and the two students' posts, in at least 100 words.",
    },
  },
};

export function writingExamSpec(exam: Exam, part: WritingPartId): WritingPartSpec {
  return WRITING_EXAM_SPECS[exam][part];
}

export function writingAllowedGenres(exam: Exam, part: WritingPartId): WritingGenre[] {
  return writingExamSpec(exam, part).allowedGenres;
}

export function writingWordTarget(exam: Exam, part: WritingPartId): string {
  return writingExamSpec(exam, part).wordTarget;
}

export function writingMinimumWords(exam: Exam, part: WritingPartId): number {
  return writingExamSpec(exam, part).minimumWords;
}

// Genre-specific shape and register cues used by the grader prompt.
export const WRITING_GENRE_HINTS: Record<WritingGenre, string> = {
  note:
    "Short informal message. Must respond to all bullet points or cues. Friendly register, contractions allowed.",
  story:
    "Short narrative with a clear beginning, middle and end. Past tenses; engagement through descriptive language.",
  email:
    "Email with appropriate greeting and sign-off. Register matched to the recipient (formal vs semi-formal). Cover every content point in the task.",
  letter:
    "Formal letter with conventional opening (Dear Sir/Madam) and closing (Yours faithfully/sincerely). Clear paragraphs, formal register, no contractions.",
  article:
    "Engaging title and opening hook. Personal yet readable register, structured paragraphs, ends with a memorable closing line.",
  essay:
    "Multi-paragraph discursive piece with introduction, balanced body paragraphs, and conclusion. Formal academic register, hedged claims.",
  discursive_essay:
    "Summarises and evaluates the key ideas from two short input texts, then offers the candidate's own evaluation. Tight integration of both sources, formal register, 240-280 words.",
  proposal:
    "Audience-aware (e.g. to a manager / committee). Uses informative headings, clear recommendations, formal register with persuasive elements.",
  report:
    "Objective, factual register with informative headings. Findings before recommendations. Neutral, impersonal tone.",
  review:
    "Personal recommendation about a book, film, restaurant, place etc. Mix of description and evaluation; ends with a clear recommendation.",
  chart_description:
    "Objective description of visual data (chart, graph, table, or process). An overview sentence stating the main trend(s), then the key features and comparisons with specific figures. No opinions, no reasons — report only what the data shows.",
  integrated_summary:
    "TOEFL integrated response: summarise how the lecture relates to the reading passage (usually the lecture casts doubt on each of the reading's points). Report points from BOTH sources accurately and show the relationship explicitly; no personal opinion. 150-225 words.",
  academic_discussion:
    "TOEFL 'Writing for an Academic Discussion' contribution: state and support a clear position in an online-classroom discussion, engaging with the professor's question and the two students' posts. Specific reasons and examples, academic register, ~100 words.",
};

export const WRITING_LEVEL_RUBRIC: Record<Exam, string> = {
  KET:
    "A2 Key Writing rubric. Anchor bands: 5 = task fully achieved with simple but accurate language; 3 = task minimally achieved with frequent errors; 0 = wholly off-task or below A2.",
  PET:
    "B1 Preliminary Writing rubric. Anchor bands: 5 = clearly addresses task with adequate B1 range; 3 = task mostly attempted with errors that occasionally impede meaning; 0 = wholly off-task or below B1.",
  FCE:
    "B2 First Writing rubric. Anchor bands: 5 = fully achieved, controlled B2 range; 3 = on task with some errors and limited cohesion; 0 = wholly off-task.",
  CAE:
    "C1 Advanced Writing rubric. Anchor bands: 5 = fully achieved with confident C1 range and natural cohesion; 3 = on task with noticeable awkwardness; 0 = off-task.",
  CPE:
    "C2 Proficiency Writing rubric. Anchor bands: 5 = fully achieved with sophisticated C2 control and seamless cohesion; 3 = on task but limited C2 flair; 0 = off-task.",
  // Interim string for the 0-5 grader; replaced by the IELTS 9-band rubric spec
  // when the grader is generalised (U4).
  IELTS_A:
    "IELTS Academic Writing rubric. Anchor bands: 5 = good operational command (≈ Band 7); 3 = modest with frequent errors (≈ Band 5); 0 = off-task or below Band 4.",
  IELTS_GT:
    "IELTS General Training Writing rubric. Anchor bands: 5 = good operational command (≈ Band 7); 3 = modest with frequent errors (≈ Band 5); 0 = off-task or below Band 4.",
  // DELE (CEFR-anchored Spanish writing). The candidate writes in Spanish; mark the
  // Spanish for adequacy, coherence, range, and accuracy at the level.
  DELE_A1:
    "DELE A1 (Expresión Escrita) rubric, marking Spanish at CEFR A1. Anchor bands: 5 = the very short task is achieved with basic but adequate A1 vocabulary and simple structures in Spanish; 3 = mostly achieved with frequent basic errors that sometimes impede meaning; 0 = off-task or below A1.",
  DELE_A2:
    "DELE A2 (Expresión Escrita) rubric, marking Spanish at CEFR A2. Anchor bands: 5 = task achieved with adequate A2 range, simple connectors, and basic control in Spanish; 3 = mostly achieved with errors that occasionally impede meaning; 0 = off-task or below A2.",
  DELE_B1:
    "DELE B1 (Expresión Escrita) rubric, marking Spanish at CEFR B1. Anchor bands: 5 = task fully achieved with adequate B1 range and control in Spanish; 3 = task mostly achieved with errors that occasionally impede meaning; 0 = off-task or below B1.",
  DELE_B2:
    "DELE B2 (Expresión Escrita) rubric, marking Spanish at CEFR B2. Anchor bands: 5 = fully achieved with controlled B2 range, cohesion, and appropriate register in Spanish; 3 = on task with some errors and limited cohesion; 0 = off-task or below B2.",
  DELE_C1:
    "DELE C1 (Expresión Escrita) rubric, marking Spanish at CEFR C1. Anchor bands: 5 = fully achieved with a wide, precise C1 range, complex structures, strong cohesion, and appropriate formal register in Spanish; 3 = on task with some lapses in range or cohesion; 0 = off-task or below C1.",
  DELE_C2:
    "DELE C2 (Expresión Escrita) rubric, marking Spanish at CEFR C2. Anchor bands: 5 = fully achieved with C2 mastery — rich precise lexis (including nuance and idiom), varied complex syntax, seamless cohesion, and fully controlled register in Spanish; 3 = strong but with occasional imprecision; 0 = off-task or below C2.",
  // DELF (CEFR-anchored French writing). The candidate writes in French; mark the
  // French for adequacy, coherence, range, and accuracy at the level.
  DELF_A1:
    "DELF A1 (Production Écrite) rubric, marking French at CEFR A1. Anchor bands: 5 = the very short task is achieved with basic but adequate A1 vocabulary and simple structures in French; 3 = mostly achieved with frequent basic errors that sometimes impede meaning; 0 = off-task or below A1.",
  DELF_A2:
    "DELF A2 (Production Écrite) rubric, marking French at CEFR A2. Anchor bands: 5 = task achieved with adequate A2 range, simple connectors, and basic control in French; 3 = mostly achieved with errors that occasionally impede meaning; 0 = off-task or below A2.",
  DELF_B1:
    "DELF B1 (Production Écrite) rubric, marking French at CEFR B1. Anchor bands: 5 = task fully achieved with adequate B1 range and control in French; 3 = task mostly achieved with errors that occasionally impede meaning; 0 = off-task or below B1.",
  DELF_B2:
    "DELF B2 (Production Écrite) rubric, marking French at CEFR B2. Anchor bands: 5 = fully achieved with controlled B2 range, cohesion, and appropriate register in French; 3 = on task with some errors and limited cohesion; 0 = off-task or below B2.",
  DALF_C1:
    "DALF C1 (Production Écrite) rubric, marking French at CEFR C1. Anchor bands: 5 = fully achieved with a wide, precise C1 range, complex structures, strong cohesion, and appropriate formal register in French; 3 = on task with some lapses in range or cohesion; 0 = off-task or below C1.",
  DALF_C2:
    "DALF C2 (Production Écrite) rubric, marking French at CEFR C2. Anchor bands: 5 = fully achieved with C2 mastery — rich precise lexis (including nuance and idiom), varied complex syntax, seamless cohesion, and fully controlled register in French; 3 = strong but with occasional imprecision; 0 = off-task or below C2.",
  GOETHE_A1:
    "Goethe-Zertifikat A1 (Schreiben) rubric, marking German at CEFR A1. Anchor bands: 5 = all content points covered in very simple but comprehensible German (present tense, short sentences); 3 = mostly on task with frequent basic errors that rarely block meaning; 0 = off-task or incomprehensible.",
  GOETHE_A2:
    "Goethe-Zertifikat A2 (Schreiben) rubric, marking German at CEFR A2. Anchor bands: 5 = all content points covered with simple connected sentences and adequate everyday vocabulary; 3 = on task with noticeable errors that occasionally strain meaning; 0 = off-task or below A2.",
  GOETHE_B1:
    "Goethe-Zertifikat B1 (Schreiben) rubric, marking German at CEFR B1. Anchor bands: 5 = fully achieved with clear structure (Anrede/Gruß where relevant), connected discourse, and solid B1 range; 3 = on task with lapses in accuracy or cohesion; 0 = off-task or below B1.",
  GOETHE_B2:
    "Goethe-Zertifikat B2 (Schreiben) rubric, marking German at CEFR B2. Anchor bands: 5 = fully achieved with appropriate register, varied connectors, and reliable complex structures in German; 3 = on task with some lapses in range, accuracy, or register; 0 = off-task or below B2.",
  GOETHE_C1:
    "Goethe-Zertifikat C1 (Schreiben) rubric, marking German at CEFR C1. Anchor bands: 5 = fully achieved with a wide, precise C1 range, complex subordination, strong cohesion, and consistently appropriate register in German; 3 = on task with occasional imprecision; 0 = off-task or below C1.",
  GOETHE_C2:
    "Goethe-Zertifikat C2 (Schreiben) rubric, marking German at CEFR C2. Anchor bands: 5 = fully achieved with C2 mastery — very rich precise lexis (including nuance and idiom), varied complex syntax, seamless cohesion, and fully controlled register in German; 3 = strong but with occasional imprecision; 0 = off-task or below C2.",
  // Interim string for the 0-5 grader; the TOEFL 0-5 holistic rubric spec
  // replaces it when the grader reads the rubric (U5).
  TOEFL:
    "TOEFL iBT Writing rubric (0-5 holistic, scaled to 0-30). Anchor bands: 5 = fully accomplishes the task with well-organised, clearly developed academic English; 3 = generally addresses the task with noticeable lapses in development or accuracy; 0 = off-task or unconnected to the prompt.",
};

export function writingPartLabel(part: WritingPartId): string {
  return part === "writing_part1" ? "Writing Part 1" : "Writing Part 2";
}

export function writingPartLabelForExam(exam: Exam, part: WritingPartId): string {
  return writingExamSpec(exam, part).selectorLabel;
}

export function writingPartHeading(part: WritingPartId): string {
  return part === "writing_part1" ? "WRITING - PART 1" : "WRITING - PART 2";
}

export function writingPartInstruction(exam: Exam, part: WritingPartId): string {
  return writingExamSpec(exam, part).promptInstruction;
}
