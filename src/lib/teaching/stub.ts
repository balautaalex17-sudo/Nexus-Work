// Stub data for the Teaching Mode ("Learn") UI shell. No I/O — these mock the
// shapes the real engine (sessions, the Personal Language Graph, the Retention
// Engine) will produce once wired (plan: docs/plans/2026-06-26-003-feat-teaching-mode-retention-engine-plan.md).
// Pure data so the shell renders identically on server and client. Glosses are
// Romanian (the L1 layer) to show the translation-depth idea on-brand.

export type WordStatus = "new" | "learning" | "known";

export interface RecapItem {
  kind: "reviews" | "improved" | "teaser";
  text: string;
}

export interface LearnHome {
  streak: number;
  longest: number;
  atRisk: boolean;
  freezeTokens: number;
  goalDone: number;
  goalTarget: number;
  wordsKnown: number;
  wordsKnownDelta: number;
  level: string;
  /** Progress through the current level, 0..1. */
  levelProgress: number;
  eRVS: number;
  eRVSCalibrating: boolean;
  todayTopic: string;
  todayMinutes: number;
  recap: RecapItem[];
}

export const learnHome: LearnHome = {
  streak: 6,
  longest: 12,
  atRisk: true,
  freezeTokens: 1,
  goalDone: 0,
  goalTarget: 1,
  wordsKnown: 1240,
  wordsKnownDelta: 18,
  level: "B1",
  levelProgress: 0.42,
  eRVS: 1240,
  eRVSCalibrating: false,
  todayTopic: "A trip to Mars",
  todayMinutes: 12,
  recap: [
    { kind: "reviews", text: "7 words are ready to stick — a quick warm-up brings them back." },
    { kind: "improved", text: "Your speaking fluency rose 8% last week." },
    { kind: "teaser", text: "Today’s reader: “A trip to Mars”, at your level." },
  ],
};

// ---- Conversation block ----

export interface Turn {
  role: "partner" | "learner";
  text: string;
}

export const conversation: Turn[] = [
  {
    role: "partner",
    text: "Morning! Let’s chat about your trip to Mars. When you land, what’s the first thing you’d want to do?",
  },
  {
    role: "learner",
    text: "I want to walk on the red ground and take many photo.",
  },
  {
    role: "partner",
    text: "Walking on that red dust would be unforgettable. You said you’d take “many photo” — how many photos do you think you’d take in one day?",
  },
  {
    role: "learner",
    text: "Maybe one hundred! I never seen a sky like that before.",
  },
  {
    role: "partner",
    text: "A hundred sounds about right for a first day. And that pink Martian sky really is something you’ve never seen before. Want to keep going, or wrap up here?",
  },
];

// ---- Recast diff ----

export interface RecastSpan {
  text: string;
  type: "keep" | "wrong" | "fix";
}

export const recast: {
  said: RecastSpan[];
  natural: string;
  note: string;
} = {
  said: [
    { text: "Maybe one hundred! I ", type: "keep" },
    { text: "never seen", type: "wrong" },
    { text: " a sky like that before.", type: "keep" },
  ],
  natural: "Maybe one hundred! I’ve never seen a sky like that before.",
  note: "Present perfect for life experience: “I never seen” → “I’ve never seen”.",
};

// ---- Reader block ----

export const reader: {
  title: string;
  paragraphs: string[];
  glossary: Record<string, { gloss: string; status: WordStatus }>;
} = {
  title: "A trip to Mars",
  paragraphs: [
    "Imagine waking up on a spaceship, far from Earth. Through the window you see a small red planet growing slowly larger. After seven months of travelling, you are about to land on Mars.",
    "The first thing you notice is the gravity. It is much weaker than on Earth, so every step feels light, almost like floating. The sky is not blue but a soft, dusty pink.",
  ],
  // Words that can be tapped for a gloss; everything else is treated as known.
  glossary: {
    spaceship: { gloss: "navă spațială", status: "learning" },
    planet: { gloss: "planetă", status: "known" },
    travelling: { gloss: "călătorind", status: "learning" },
    land: { gloss: "a ateriza", status: "learning" },
    gravity: { gloss: "gravitație", status: "new" },
    weaker: { gloss: "mai slabă", status: "new" },
    floating: { gloss: "plutind", status: "new" },
    dusty: { gloss: "prăfuit", status: "new" },
  },
};

// ---- Listening block ----

export const listening: {
  title: string;
  speaker: string;
  lines: string[];
} = {
  title: "An astronaut’s morning",
  speaker: "Commander Reyes",
  lines: [
    "Good morning from orbit. Today we begin our descent toward the surface.",
    "Remember: move slowly, breathe slowly. Mars rewards the patient.",
  ],
};

// ---- Reward reveal ----

export const reward: {
  wordsLearned: number;
  wordsKnownAfter: number;
  streakAfter: number;
  praise: string[];
  milestone: string | null;
} = {
  wordsLearned: 5,
  wordsKnownAfter: 1245,
  streakAfter: 7,
  // The "variable" envelope: the reveal picks one. Real gains are above; only
  // the praise wording varies.
  praise: [
    "You kept the past tense steady almost the whole way — that’s real progress.",
    "Five new words, and you used three of them without a hint. Nice.",
    "Your sentences are getting longer and braver. Keep going.",
  ],
  milestone: "7-day streak",
};

// ---- Onboarding ----

export const interests: string[] = [
  "Space & science",
  "Football",
  "Music & lyrics",
  "Travel",
  "Gaming",
  "Cooking",
  "Business",
  "Films & series",
];

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export const checklist: ChecklistItem[] = [
  { id: "placement", label: "Tell us your level & interests", done: true },
  { id: "first", label: "Finish your first conversation", done: false },
  { id: "save", label: "Save your first word", done: false },
  { id: "notify", label: "Turn on a daily reminder", done: false },
];
