// Transparent raw-%-to-band relabel for objective IELTS parts (KTD3).
//
// A stepped table whose boundaries approximate the official IELTS Academic
// Reading raw-score(/40) → band boundaries, expressed as a percentage of marks.
// This is NOT an official conversion: the app scores single-task exercises, not
// a full 40-question paper, so this relabels a learner's share of marks in the
// band units they think in. It is reproducible from this table (no AI), matching
// the readiness layer's "transparent, never a predicted official score" rule.
//
// Used ONLY for raw-scored skills (reading, listening). Band-scored skills
// (writing, speaking) carry a stored absolute band and are surfaced directly —
// they never pass through this relabel (KTD9).

// Descending % thresholds → band. Derived from the public IELTS Academic Reading
// band table (e.g. 30/40 ≈ Band 7, 23/40 ≈ Band 6), converted to % of marks.
const BAND_THRESHOLDS: ReadonlyArray<{ minPct: number; band: number }> = [
  { minPct: 97.5, band: 9.0 },
  { minPct: 92.5, band: 8.5 },
  { minPct: 87.5, band: 8.0 },
  { minPct: 82.5, band: 7.5 },
  { minPct: 75, band: 7.0 },
  { minPct: 67.5, band: 6.5 },
  { minPct: 57.5, band: 6.0 },
  { minPct: 47.5, band: 5.5 },
  { minPct: 37.5, band: 5.0 },
  { minPct: 32.5, band: 4.5 },
  { minPct: 25, band: 4.0 },
  { minPct: 0, band: 3.5 },
];

/** Stepped, monotonic %→IELTS-band estimate. Clamps to [3.5, 9.0]. */
export function ieltsBandForPercent(pct: number): number {
  const clamped = Math.max(0, Math.min(100, pct));
  for (const row of BAND_THRESHOLDS) {
    if (clamped >= row.minPct) return row.band;
  }
  return 3.5;
}

/** Round an absolute band average to the nearest half-band (IELTS reporting). */
export function roundToHalfBand(band: number): number {
  return Math.round(Math.max(0, Math.min(9, band)) * 2) / 2;
}
