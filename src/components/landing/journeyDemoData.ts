export interface JourneyWordFormationItem {
  id: string;
  questionNumber: number;
  before: string;
  after: string;
  baseWord: string;
  correctAnswer: string;
  demoWrongAnswer: string;
  marks: string;
}

export interface JourneyDemoState {
  itemIndex: number;
  answer: string;
  marked: boolean;
  mistakeFocused: boolean;
  drillFocused: boolean;
}

export const JOURNEY_WORD_FORMATION_ITEMS = [
  {
    id: "impress-impressive",
    questionNumber: 17,
    before: "The museum’s new exhibition is both informative and highly",
    after: ".",
    baseWord: "IMPRESS",
    correctAnswer: "impressive",
    demoWrongAnswer: "impression",
    marks: "1 mark",
  },
  {
    id: "drama-dramatically",
    questionNumber: 18,
    before: "After months of practice, her pronunciation improved",
    after: ".",
    baseWord: "DRAMA",
    correctAnswer: "dramatically",
    demoWrongAnswer: "dramatic",
    marks: "1 mark",
  },
] as const satisfies readonly JourneyWordFormationItem[];

export const JOURNEY_DEMO_COPY = {
  part: "Part 3",
  paper: "Reading & Use of English",
  range: "Questions 17–24",
  instruction: "Use the word in capitals to form a word that fits the gap.",
  score: "7 / 8",
  percentage: "88%",
  explanation:
    "After highly and the linking verb is, the sentence needs an adjective: impressive.",
} as const;

export function createJourneyDemoState(): JourneyDemoState {
  return {
    itemIndex: 0,
    answer: "",
    marked: false,
    mistakeFocused: false,
    drillFocused: false,
  };
}

export function createReducedMotionJourneyState(): JourneyDemoState {
  return {
    ...createJourneyDemoState(),
    answer: JOURNEY_WORD_FORMATION_ITEMS[0].demoWrongAnswer,
    marked: true,
  };
}
