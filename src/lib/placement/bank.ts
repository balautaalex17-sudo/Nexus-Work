import type { CefrLevel } from "@/lib/profile/types";

// Curated, text-only placement items. Single, unambiguous correct answer each,
// spread across CEFR levels so the test estimates a starting level without any
// audio, AI, or session state (rendered on one page, scored on submit). Mirrors
// the hand-authored shape of the reading_part5 fallback pool.

export interface PlacementItem {
  id: string;
  level: CefrLevel;
  skill: "use-of-english" | "reading";
  prompt: string;
  options: string[];
  answer: string;
}

export const PLACEMENT_ITEMS: PlacementItem[] = [
  {
    id: "a2-1",
    level: "A2",
    skill: "use-of-english",
    prompt: "She ______ to school every morning.",
    options: ["go", "goes", "going", "gone"],
    answer: "goes",
  },
  {
    id: "a2-2",
    level: "A2",
    skill: "reading",
    prompt: "I'm really ______. Can I have something to eat?",
    options: ["hungry", "thirsty", "tired", "angry"],
    answer: "hungry",
  },
  {
    id: "b1-1",
    level: "B1",
    skill: "use-of-english",
    prompt: "If it rains tomorrow, we ______ at home.",
    options: ["stay", "will stay", "stayed", "have stayed"],
    answer: "will stay",
  },
  {
    id: "b1-2",
    level: "B1",
    skill: "use-of-english",
    prompt: "He has been living in this town ______ 2015.",
    options: ["since", "for", "from", "during"],
    answer: "since",
  },
  {
    id: "b2-1",
    level: "B2",
    skill: "use-of-english",
    prompt: "I'd rather you ______ smoke in here.",
    options: ["don't", "didn't", "not", "weren't"],
    answer: "didn't",
  },
  {
    id: "b2-2",
    level: "B2",
    skill: "use-of-english",
    prompt: "By the time we arrived, the film ______.",
    options: [
      "already started",
      "had already started",
      "has already started",
      "is already starting",
    ],
    answer: "had already started",
  },
  {
    id: "c1-1",
    level: "C1",
    skill: "use-of-english",
    prompt: "No sooner ______ the door than the phone rang.",
    options: ["I had closed", "had I closed", "I closed", "did I close"],
    answer: "had I closed",
  },
  {
    id: "c1-2",
    level: "C1",
    skill: "reading",
    prompt: "Her argument was ______ flawed, which undermined the whole report.",
    options: ["fundamentally", "hardly", "barely", "scarcely"],
    answer: "fundamentally",
  },
];
