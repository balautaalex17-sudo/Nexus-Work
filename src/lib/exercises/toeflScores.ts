// Transparent raw-%-to-section relabel for TOEFL iBT (the toefl_30 scale).
//
// TOEFL iBT reports each of the four sections (Reading, Listening, Speaking,
// Writing) on a 0-30 scale, summed to a 0-120 total. This is the direct twin of
// ieltsBands.ts: a stepped table mapping a learner's share of marks to a 0-30
// section estimate, reproducible with NO AI. It is NOT an official ETS
// conversion — the app scores single-task exercises, not full sections, so this
// relabels a learner's % of marks in the section units TOEFL learners think in,
// matching the readiness layer's "transparent, never a predicted official score"
// rule.
//
// Used for raw-scored skills (reading, listening). Band-scored skills (writing,
// speaking) carry a stored holistic band and are mapped to /30 directly in
// readiness.ts (skillBandLabel), never through this relabel.

// Descending % thresholds → 0-30 section estimate. Compressed near the top
// (the gap from 28→30 needs near-perfect accuracy), looser in the middle, as the
// public TOEFL raw→scaled guides behave. Tunable; clearly an estimate.
const SECTION_THRESHOLDS: ReadonlyArray<{ minPct: number; score: number }> = [
  { minPct: 95, score: 30 },
  { minPct: 88, score: 29 },
  { minPct: 83, score: 28 },
  { minPct: 78, score: 27 },
  { minPct: 73, score: 26 },
  { minPct: 68, score: 25 },
  { minPct: 63, score: 24 },
  { minPct: 58, score: 23 },
  { minPct: 53, score: 22 },
  { minPct: 48, score: 21 },
  { minPct: 43, score: 20 },
  { minPct: 38, score: 18 },
  { minPct: 33, score: 16 },
  { minPct: 28, score: 14 },
  { minPct: 23, score: 12 },
  { minPct: 18, score: 10 },
  { minPct: 12, score: 8 },
  { minPct: 6, score: 5 },
  { minPct: 0, score: 2 },
];

/** Stepped, monotonic %→TOEFL-section estimate. Clamps to [2, 30]. */
export function toeflSectionForPercent(pct: number): number {
  const clamped = Math.max(0, Math.min(100, pct));
  for (const row of SECTION_THRESHOLDS) {
    if (clamped >= row.minPct) return row.score;
  }
  return 2;
}

/** Map a stored holistic band (writing 0-5, speaking 0-4) to a 0-30 section. */
export function toeflSectionForBand(band: number, scaleMax: number): number {
  if (scaleMax <= 0) return 0;
  return Math.round((Math.max(0, Math.min(scaleMax, band)) / scaleMax) * 30);
}
