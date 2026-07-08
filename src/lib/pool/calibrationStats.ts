// Pure calibration verdict for a served pool row (Instant Item Bank U9). A
// row that seems to be miscalibrated — an answer key that's wrong or a
// difficulty that doesn't match the level — leaves a signature in aggregate
// serve outcomes: nearly everyone who was served it fails, or nearly
// everyone aces it. IMPORT-FREE (structural types only) so the node probe
// (active/probe-calibration.mjs) loads it directly via type-stripping, the
// planEngine.ts pattern.
//
// Volume-gated first: a single unlucky (or lucky) learner must never flag a
// row on their own, so a verdict only fires once at least MIN_ATTEMPTS
// attempts from at least MIN_USERS distinct learners have accumulated.
// Thresholds are deliberately extreme (<=20% or >=98% accuracy) — this is a
// coarse outlier alarm for a human re-judge, not a fine-grained difficulty
// estimator; anything in between is normal spread and gets no verdict.

export interface PoolRowStats {
  attempts: number;
  distinctUsers: number;
  scoreSum: number;
  maxSum: number;
}

const MIN_ATTEMPTS = 5;
const MIN_USERS = 3;
const LOW_ACCURACY = 0.2;
const HIGH_ACCURACY = 0.98;

export function calibrationVerdict(stats: PoolRowStats): "flag_low" | "flag_high" | null {
  if (stats.attempts < MIN_ATTEMPTS) return null;
  if (stats.distinctUsers < MIN_USERS) return null;
  if (stats.maxSum <= 0) return null;

  const accuracy = stats.scoreSum / stats.maxSum;
  if (accuracy <= LOW_ACCURACY) return "flag_low";
  if (accuracy >= HIGH_ACCURACY) return "flag_high";
  return null;
}
