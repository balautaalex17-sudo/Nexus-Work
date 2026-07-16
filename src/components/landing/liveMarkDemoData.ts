export type DemoOptionId = "A" | "B" | "C" | "D";

export interface LiveMarkOption {
  id: DemoOptionId;
  label: string;
}

export interface LiveMarkExercise {
  id: string;
  tab: string;
  part: string;
  paper: string;
  range: string;
  instruction: string;
  questionNumber: string;
  contextLabel?: string;
  context?: string;
  /** Use [gap] only when the real exercise mechanic contains a blank. */
  prompt: string;
  options: readonly LiveMarkOption[];
  correctOptionId: DemoOptionId;
  inspectOptionId: DemoOptionId;
  marks: string;
  verdictTitle: string;
  answerFeedback: string;
}

export type LiveMarkPhase = "ask" | "chosen" | "marked";

export const LIVE_MARK_EXERCISES: readonly LiveMarkExercise[] = [
  {
    id: "fce-raise-money",
    tab: "FCE",
    part: "Part 1",
    paper: "Reading & Use of English",
    range: "Questions 1–8",
    instruction: "Choose the answer (A, B, C or D) that best fits the gap.",
    questionNumber: "1",
    prompt: "The volunteers managed to [gap] enough money to repair the community hall.",
    options: [
      { id: "A", label: "raise" },
      { id: "B", label: "rise" },
      { id: "C", label: "arise" },
      { id: "D", label: "grow" },
    ],
    correctOptionId: "A",
    inspectOptionId: "B",
    marks: "1 mark",
    verdictTitle: "Correct",
    answerFeedback: "Answer A · raise",
  },
  {
    id: "ielts-weekend-hours",
    tab: "IELTS",
    part: "Reading",
    paper: "Academic Reading",
    range: "Questions 1–7",
    instruction: "Choose TRUE, FALSE or NOT GIVEN from the passage.",
    questionNumber: "1",
    contextLabel: "Passage",
    context: "The library extended its weekday opening hours in March. Weekend hours were unchanged.",
    prompt: "The library began opening longer on Saturdays in March.",
    options: [
      { id: "A", label: "TRUE" },
      { id: "B", label: "FALSE" },
      { id: "C", label: "NOT GIVEN" },
    ],
    correctOptionId: "B",
    inspectOptionId: "C",
    marks: "1 mark",
    verdictTitle: "Correct",
    answerFeedback: "Answer B · FALSE",
  },
  {
    id: "toefl-waggle-dance",
    tab: "TOEFL",
    part: "Reading",
    paper: "Reading",
    range: "Questions 1–10",
    instruction: "Read the excerpt, then choose the best answer.",
    questionNumber: "1",
    contextLabel: "Excerpt",
    context: "Honeybees communicate the location of food through a sequence of movements known as the waggle dance.",
    prompt: "What information does the waggle dance communicate?",
    options: [
      { id: "A", label: "The age of the colony" },
      { id: "B", label: "A change in the weather" },
      { id: "C", label: "Where food can be found" },
      { id: "D", label: "The presence of a queen" },
    ],
    correctOptionId: "C",
    inspectOptionId: "A",
    marks: "1 point",
    verdictTitle: "Correct",
    answerFeedback: "Answer C · Where food can be found",
  },
  {
    id: "dele-entrego-informe",
    tab: "DELE",
    part: "Tarea 1",
    paper: "Comprensión de lectura",
    range: "Preguntas 1–8",
    instruction: "Elige la opción que mejor completa el hueco.",
    questionNumber: "1",
    prompt: "Anoche, Marta [gap] el informe antes de irse.",
    options: [
      { id: "A", label: "entrega" },
      { id: "B", label: "entregaba" },
      { id: "C", label: "entregará" },
      { id: "D", label: "entregó" },
    ],
    correctOptionId: "D",
    inspectOptionId: "B",
    marks: "1 punto",
    verdictTitle: "Correcto",
    answerFeedback: "Respuesta D · entregó",
  },
  {
    id: "delf-museum-hours",
    tab: "DELF",
    part: "Tâche 1",
    paper: "Compréhension écrite",
    range: "Questions 1–6",
    instruction: "Lisez le texte, puis choisissez la bonne réponse.",
    questionNumber: "1",
    contextLabel: "Texte",
    context: "Le musée fermera exceptionnellement à 16 h vendredi afin de préparer une nouvelle exposition.",
    prompt: "Pourquoi le musée fermera-t-il plus tôt vendredi ?",
    options: [
      { id: "A", label: "Pour accueillir une classe." },
      { id: "B", label: "Pour préparer une exposition." },
      { id: "C", label: "Pour réparer l’entrée." },
      { id: "D", label: "Pour changer ses horaires." },
    ],
    correctOptionId: "B",
    inspectOptionId: "D",
    marks: "1 point",
    verdictTitle: "Correct",
    answerFeedback: "Réponse B · Pour préparer une exposition.",
  },
  {
    id: "goethe-bus-roadworks",
    tab: "Goethe",
    part: "Teil 1",
    paper: "Lesen",
    range: "Aufgaben 1–6",
    instruction: "Lesen Sie den Text und wählen Sie die richtige Lösung.",
    questionNumber: "1",
    contextLabel: "Text",
    context: "Wegen Bauarbeiten fährt der Bus 24 heute nur bis zum Marktplatz. Reisende zum Bahnhof sollen die Straßenbahn nehmen.",
    prompt: "Warum endet die Buslinie 24 heute am Marktplatz?",
    options: [
      { id: "A", label: "Wegen eines Unfalls." },
      { id: "B", label: "Wegen eines Festes." },
      { id: "C", label: "Wegen Bauarbeiten." },
      { id: "D", label: "Wegen des Wetters." },
    ],
    correctOptionId: "C",
    inspectOptionId: "A",
    marks: "1 Punkt",
    verdictTitle: "Richtig",
    answerFeedback: "Antwort C · Wegen Bauarbeiten.",
  },
] as const;

export function liveMarkViewState(
  exercise: LiveMarkExercise,
  phase: LiveMarkPhase,
  reducedMotion = false,
) {
  const visiblePhase: LiveMarkPhase = reducedMotion ? "marked" : phase;
  return {
    selectedOptionId: visiblePhase === "ask" ? null : exercise.correctOptionId,
    marked: visiblePhase === "marked",
    cursorVisible: !reducedMotion,
  } as const;
}
