import type { VocabHorizonData } from "@/lib/teaching/feedTypes";

// The vocab horizon (Phase D / U8). HONEST numbers only (R10/R16): words-known is
// the demonstrably-known count; the estimated receptive vocabulary (eRVS) is a
// GROUNDED lower bound — known words plus words met repeatedly (likely-known
// passive vocab) — shown only once there is enough signal to be meaningful, else
// "calibrating". Never a fabricated headline number.

const CALIBRATION_MIN_KNOWN = 25;

export function computeHorizon(input: {
  wordsKnown: number;
  learning: number;
  exposed: number; // distinct words met repeatedly but not yet promoted
  dueCount: number;
}): VocabHorizonData {
  const calibrated = input.wordsKnown >= CALIBRATION_MIN_KNOWN;
  const eRVS = calibrated ? input.wordsKnown + input.exposed : null;
  return {
    wordsKnown: input.wordsKnown,
    learning: input.learning,
    eRVS,
    dueCount: input.dueCount,
  };
}
