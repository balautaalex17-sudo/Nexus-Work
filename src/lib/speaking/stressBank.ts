// Commonly mis-stressed exam words. `stressIndex` is the 0-based syllable that
// carries primary stress (shown in caps in `syllables`). Used by the word-stress
// micro-drill (U5).

export interface StressWord {
  word: string;
  syllables: string[];
  stressIndex: number;
}

export const STRESS_WORDS: StressWord[] = [
  { word: "photograph", syllables: ["PHO", "to", "graph"], stressIndex: 0 },
  { word: "photography", syllables: ["pho", "TO", "gra", "phy"], stressIndex: 1 },
  { word: "develop", syllables: ["de", "VEL", "op"], stressIndex: 1 },
  { word: "comfortable", syllables: ["COMF", "ta", "ble"], stressIndex: 0 },
  { word: "necessary", syllables: ["NE", "ce", "ssa", "ry"], stressIndex: 0 },
  { word: "important", syllables: ["im", "POR", "tant"], stressIndex: 1 },
  { word: "interesting", syllables: ["IN", "te", "res", "ting"], stressIndex: 0 },
  { word: "opportunity", syllables: ["o", "ppor", "TU", "ni", "ty"], stressIndex: 2 },
  { word: "available", syllables: ["a", "VAI", "la", "ble"], stressIndex: 1 },
  { word: "comparable", syllables: ["COM", "pa", "ra", "ble"], stressIndex: 0 },
];

export function isStressWord(word: string): boolean {
  return STRESS_WORDS.some((w) => w.word === word);
}
