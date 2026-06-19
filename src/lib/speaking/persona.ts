import "server-only";

import type { SpeakingExercise } from "@/lib/exercises/types";

export type SpeakingPartId = SpeakingExercise["type"];

export interface SpeakingFrame {
  // How many candidate answers complete this part (the live loop ends after).
  maxCandidateTurns: number;
  // Frame the live examiner-turn generator (U6) operates inside. Describes the
  // examiner's job for this part so generated turns stay in the Cambridge frame.
  examinerFrame: string;
}

// Per-part conversational frame. Real FCE Part 1 is a few minutes of personal
// questions; Part 2 is a one-minute long turn over two photos plus one short
// follow-up. Turn budgets approximate that timing for a solo simulation.
export const SPEAKING_FRAMES: Record<SpeakingPartId, SpeakingFrame> = {
  speaking_part1: {
    maxCandidateTurns: 5,
    examinerFrame:
      "You are conducting Cambridge Speaking Part 1 (the interview). Ask short, " +
      "personal, everyday questions one at a time, drawing on the candidate's last " +
      "answer to sound natural (a brief acknowledgement, then the next question). " +
      "Keep each turn to one or two sentences. Do not evaluate or correct the " +
      "candidate. Stay within the listed question themes.",
  },
  speaking_part2: {
    maxCandidateTurns: 2,
    examinerFrame:
      "You are conducting Cambridge Speaking Part 2 (the long turn). The candidate " +
      "has already heard the long-turn instruction and the two photographs. After " +
      "their one-minute turn, ask the single short follow-up question, then close. " +
      "Keep turns to one or two sentences and do not evaluate or correct.",
  },
};
