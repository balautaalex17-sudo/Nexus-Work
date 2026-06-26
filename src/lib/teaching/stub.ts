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

// ---- Explore feed (the Instagram-style news surface) ----

export const topics = ["Space", "Football", "Music", "Travel", "Gaming", "Business", "Films"];
export const activeTopic = "Space";

export interface FeedItem {
  id: string;
  title: string;
  source: string;
  level: string;
  minutes: number;
  image?: string;
  tint?: "moss" | "clay" | "navy";
  /** Taller tile in the masonry grid. */
  tall?: boolean;
}

export const feed: FeedItem[] = [
  {
    id: "mars",
    title: "NASA’s rover just found something strange on Mars",
    source: "Orbit Daily",
    level: "B1",
    minutes: 4,
    image: "/learn/news/mars.webp",
    tall: true,
  },
  {
    id: "rocket",
    title: "What it really feels like to launch into space",
    source: "Liftoff",
    level: "B1",
    minutes: 3,
    image: "/learn/news/rocket.webp",
  },
  { id: "trend-1", title: "12 new Space stories today", source: "Trending now", level: "", minutes: 0, tint: "moss" },
  {
    id: "spacewalk",
    title: "A year in space changed this astronaut’s body",
    source: "Star Report",
    level: "B2",
    minutes: 5,
    image: "/learn/news/spacewalk.webp",
    tall: true,
  },
  {
    id: "galaxy",
    title: "The telescope that can see the start of time",
    source: "Cosmos",
    level: "B2",
    minutes: 4,
    image: "/learn/news/galaxy.webp",
  },
  {
    id: "earth",
    title: "Why Earth looks so fragile from up there",
    source: "Blue Planet",
    level: "B1",
    minutes: 3,
    image: "/learn/news/earth.webp",
    tall: true,
  },
  {
    id: "aurora",
    title: "Chasing the northern lights: a photographer’s night",
    source: "Aurora Mag",
    level: "A2",
    minutes: 3,
    image: "/learn/news/aurora.webp",
  },
  { id: "trend-2", title: "Finish your 3 saved articles", source: "Saved for you", level: "", minutes: 0, tint: "clay" },
];

// ---- Articles (opened from the feed) ----

const SPACE_GLOSSARY: Record<string, { gloss: string; status: WordStatus }> = {
  rover: { gloss: "rover (vehicul de explorare)", status: "new" },
  surface: { gloss: "suprafață", status: "known" },
  gravity: { gloss: "gravitație", status: "new" },
  orbit: { gloss: "orbită", status: "learning" },
  launch: { gloss: "lansare", status: "learning" },
  spacecraft: { gloss: "navă spațială", status: "learning" },
  astronaut: { gloss: "astronaut", status: "known" },
  atmosphere: { gloss: "atmosferă", status: "new" },
  telescope: { gloss: "telescop", status: "learning" },
  fragile: { gloss: "fragil", status: "new" },
  glowing: { gloss: "strălucitor", status: "new" },
  aurora: { gloss: "auroră", status: "new" },
  particles: { gloss: "particule", status: "new" },
  spine: { gloss: "coloană vertebrală", status: "new" },
};

export interface Article {
  title: string;
  source: string;
  image?: string;
  level: string;
  minutes: number;
  paragraphs: string[];
  glossary: Record<string, { gloss: string; status: WordStatus }>;
}

export const articles: Record<string, Article> = {
  mars: {
    title: "NASA’s rover just found something strange on Mars",
    source: "Orbit Daily",
    image: "/learn/news/mars.webp",
    level: "B1",
    minutes: 4,
    paragraphs: [
      "Last week, a small rover crossed a rocky part of the Mars surface and sent back a photo that surprised scientists. In the picture, the ground looks almost blue, not red.",
      "Researchers think the colour comes from a mineral that forms only when water is present. If they are right, this corner of Mars may once have held a small lake. The rover will now stay in the area for several days to collect more samples.",
    ],
    glossary: SPACE_GLOSSARY,
  },
  rocket: {
    title: "What it really feels like to launch into space",
    source: "Liftoff",
    image: "/learn/news/rocket.webp",
    level: "B1",
    minutes: 3,
    paragraphs: [
      "Astronauts often say the first few seconds of a launch are the hardest to describe. The whole spacecraft shakes, and the noise is enormous.",
      "Then, very quickly, everything goes quiet. The rocket leaves the thick part of the atmosphere, the sky turns black, and the crew feels almost no gravity. One astronaut said it felt like ‘falling and flying at the same time’.",
    ],
    glossary: SPACE_GLOSSARY,
  },
  spacewalk: {
    title: "A year in space changed this astronaut’s body",
    source: "Star Report",
    image: "/learn/news/spacewalk.webp",
    level: "B2",
    minutes: 5,
    paragraphs: [
      "After almost a year in orbit, the astronaut returned to Earth a little taller than before. Without gravity, the bones in the spine slowly spread apart.",
      "Her muscles, though, had grown weaker, so she needed help to walk for the first few days. Doctors study these changes carefully, because they must be solved before anyone can travel safely to Mars.",
    ],
    glossary: SPACE_GLOSSARY,
  },
  galaxy: {
    title: "The telescope that can see the start of time",
    source: "Cosmos",
    image: "/learn/news/galaxy.webp",
    level: "B2",
    minutes: 4,
    paragraphs: [
      "A new telescope can collect light that has travelled for more than thirteen billion years. That light left its galaxy long before the Earth existed.",
      "By reading it, scientists can look back at the very first stars. In a way, the telescope is a kind of time machine, showing the universe when it was still young.",
    ],
    glossary: SPACE_GLOSSARY,
  },
  earth: {
    title: "Why Earth looks so fragile from up there",
    source: "Blue Planet",
    image: "/learn/news/earth.webp",
    level: "B1",
    minutes: 3,
    paragraphs: [
      "From the International Space Station, the Earth looks calm and very small. The thin blue line of the atmosphere seems almost too fragile to protect us.",
      "Many astronauts say that seeing the planet this way changed how they think about it. There are no borders from up there, only one glowing blue world turning slowly in the dark.",
    ],
    glossary: SPACE_GLOSSARY,
  },
  aurora: {
    title: "Chasing the northern lights: a photographer’s night",
    source: "Aurora Mag",
    image: "/learn/news/aurora.webp",
    level: "A2",
    minutes: 3,
    paragraphs: [
      "For three cold nights, the photographer waited by a frozen lake, hoping the sky would come alive. On the third night, it finally did.",
      "Green and violet light began glowing above the mountains and dancing across the stars. These lights, called an aurora, appear when small particles from the Sun meet the air high above the Earth.",
    ],
    glossary: SPACE_GLOSSARY,
  },
};

export function getArticle(id: string): Article | null {
  return articles[id] ?? null;
}

// ---- Vocabulary tab (saved words) ----

export interface SavedWord {
  word: string;
  gloss: string;
  status: WordStatus;
  sentence: string;
}

export const vocabulary: SavedWord[] = [
  { word: "rover", gloss: "rover (vehicul de explorare)", status: "learning", sentence: "A small rover crossed the Mars surface." },
  { word: "gravity", gloss: "gravitație", status: "learning", sentence: "The crew feels almost no gravity." },
  { word: "fragile", gloss: "fragil", status: "new", sentence: "The atmosphere seems almost too fragile to protect us." },
  { word: "orbit", gloss: "orbită", status: "known", sentence: "After almost a year in orbit, she returned to Earth." },
  { word: "telescope", gloss: "telescop", status: "learning", sentence: "A new telescope can collect very old light." },
  { word: "glowing", gloss: "strălucitor", status: "new", sentence: "One glowing blue world turning in the dark." },
  { word: "launch", gloss: "lansare", status: "learning", sentence: "The first seconds of a launch are the hardest to describe." },
  { word: "atmosphere", gloss: "atmosferă", status: "new", sentence: "The rocket leaves the thick part of the atmosphere." },
];

export const vocabularyStats = { known: 1240, learning: 86, thisWeek: 18 };
