export type CarouselQuestion = {
  label: string;
  prompt: string;
  options: readonly [string, string];
  footer: string;
  level?: string;
};

export type CarouselAnswer = {
  lead: string;
  correct: string;
  tail: string;
  explanation: string;
};

export const advancedEnglishCarousel07 = {
  edition: "07",
  totalSlides: 6,
  cover: {
    headline: "CAN YOU\nGET 3/3?",
    subheadline: "Advanced English challenge",
    prompt: "Swipe to test yourself",
  },
  questions: [
    {
      label: "QUESTION 1",
      prompt: "It’s high time you ___ home.",
      options: ["go", "went"],
      footer: "Think before you swipe.",
    },
    {
      label: "QUESTION 2",
      prompt: "His explanation ___ little sense.",
      options: ["made", "did"],
      footer: "Choose carefully.",
    },
    {
      label: "QUESTION 3",
      prompt: "I’d rather you ___ anyone.",
      options: ["don’t tell", "didn’t tell"],
      footer: "Last one.",
      level: "C1+",
    },
  ] satisfies readonly CarouselQuestion[],
  answers: [
    {
      lead: "It’s high time you ",
      correct: "went",
      tail: " home.",
      explanation: "high time + past form",
    },
    {
      lead: "His explanation ",
      correct: "made",
      tail: " little sense.",
      explanation: "we say make sense",
    },
    {
      lead: "I’d rather you ",
      correct: "didn’t tell",
      tail: " anyone.",
      explanation: "I’d rather + subject + past form",
    },
  ] satisfies readonly CarouselAnswer[],
  final: {
    headline: "WHAT DID\nYOU GET?",
    scores: ["0/3", "1/3", "2/3", "3/3"],
    primaryCta: "COMMENT YOUR SCORE",
    secondaryCta: "Save this for later.",
  },
  caption:
    "Can you get 3/3 without guessing? Swipe through, then comment your score.\n#learnenglish #englishquiz #c1english #englishgrammar",
} as const;
