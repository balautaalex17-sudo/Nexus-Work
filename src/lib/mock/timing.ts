import type { Exam, PartId } from "@/lib/exercises/types";

// Transparent, hardcoded timing tables for the timed mock + pacing trainer.
// NO AI (R2 risk-killer): every number here is a fixed, auditable value.
//
// Durations approximate the published Cambridge paper times. The app renders
// the FCE 7-part Reading & Use of English shape for ALL exams (KET/PET use the
// same structural format at their CEFR difficulty), so KET/PET reading_uoe is
// given enough time for 7 in-app parts rather than the shorter real KET R&W
// paper. These are practice budgets, not official limits.

export type PaperTimeKey = "reading_uoe" | "writing" | "listening" | "speaking";

const PAPER_TIME_MIN: Record<Exam, Record<PaperTimeKey, number>> = {
  KET: { reading_uoe: 60, writing: 60, listening: 30, speaking: 12 },
  PET: { reading_uoe: 60, writing: 45, listening: 35, speaking: 14 },
  FCE: { reading_uoe: 75, writing: 80, listening: 40, speaking: 14 },
  CAE: { reading_uoe: 90, writing: 90, listening: 40, speaking: 15 },
  CPE: { reading_uoe: 90, writing: 90, listening: 40, speaking: 16 },
  // IELTS Writing is 60 min. Other papers are placeholders — IELTS is
  // Writing-only here and is excluded from the timed mock templates.
  IELTS_A: { reading_uoe: 60, writing: 60, listening: 30, speaking: 14 },
  IELTS_GT: { reading_uoe: 60, writing: 60, listening: 30, speaking: 14 },
  // DELE writing time (Tarea 1 + Tarea 2): B1 ≈ 60 min, B2 ≈ 80 min. Other papers
  // are placeholders — DELE is Writing-only here and is excluded from timed mocks.
  DELE_A1: { reading_uoe: 60, writing: 40, listening: 30, speaking: 12 },
  DELE_A2: { reading_uoe: 60, writing: 50, listening: 35, speaking: 12 },
  DELE_B1: { reading_uoe: 70, writing: 60, listening: 40, speaking: 15 },
  DELE_B2: { reading_uoe: 70, writing: 80, listening: 40, speaking: 15 },
  DELE_C1: { reading_uoe: 90, writing: 150, listening: 40, speaking: 20 },
  DELE_C2: { reading_uoe: 90, writing: 150, listening: 45, speaking: 20 },
  // DELF production écrite: B1 ≈ 45 min, B2 ≈ 60 min. Other papers are
  // placeholders — DELF is excluded from timed mocks (the mock guard gates on
  // language !== "en").
  DELF_A1: { reading_uoe: 60, writing: 30, listening: 30, speaking: 12 },
  DELF_A2: { reading_uoe: 60, writing: 45, listening: 35, speaking: 12 },
  DELF_B1: { reading_uoe: 70, writing: 45, listening: 40, speaking: 15 },
  DELF_B2: { reading_uoe: 70, writing: 60, listening: 40, speaking: 15 },
  DALF_C1: { reading_uoe: 90, writing: 150, listening: 40, speaking: 20 },
  DALF_C2: { reading_uoe: 90, writing: 210, listening: 45, speaking: 20 },
  // Goethe-Zertifikat module times (Lesen/Schreiben/Hören/Sprechen). Live for
  // the timed mock's reading/listening/writing papers (the mock guard now only
  // drops exams with an empty roster); Sprechen is excluded from mocks, so its
  // value is an unused placeholder.
  GOETHE_A1: { reading_uoe: 25, writing: 20, listening: 20, speaking: 15 },
  GOETHE_A2: { reading_uoe: 30, writing: 30, listening: 30, speaking: 15 },
  GOETHE_B1: { reading_uoe: 65, writing: 60, listening: 40, speaking: 15 },
  GOETHE_B2: { reading_uoe: 65, writing: 75, listening: 40, speaking: 15 },
  GOETHE_C1: { reading_uoe: 65, writing: 75, listening: 40, speaking: 20 },
  GOETHE_C2: { reading_uoe: 80, writing: 80, listening: 35, speaking: 15 },
  // TOEFL iBT section times (Reading 35, Writing ~29, Listening 36, Speaking 16).
  // Placeholders for now — TOEFL parts are not the Cambridge roster, so it is
  // excluded from the timed mock templates (full mock assembly is deferred).
  TOEFL: { reading_uoe: 35, writing: 29, listening: 36, speaking: 16 },
};

export function paperTimeSec(exam: Exam, key: PaperTimeKey): number {
  return PAPER_TIME_MIN[exam][key] * 60;
}

// Suggested split of the Reading & Use of English paper across its 7 parts, as
// fractions that sum to 1.0. Used ONLY by the pacing trainer (guidance, not a
// hard limit). Shared across exams; the actual budget scales by each exam's
// reading_uoe paper time. Listening/writing/speaking have no per-part budget.
const PART_WEIGHTS: Partial<Record<PartId, number>> = {
  part1: 0.12,
  part2: 0.12,
  part3: 0.12,
  part4: 0.15,
  part5: 0.18,
  part6: 0.16,
  part7: 0.15,
};

/** Suggested per-part budget in seconds, or null when the part has no budget. */
export function partBudgetSec(exam: Exam, part: PartId): number | null {
  const weight = PART_WEIGHTS[part];
  if (weight == null) return null;
  return Math.round(weight * paperTimeSec(exam, "reading_uoe"));
}

export function hasPartBudget(part: PartId): boolean {
  return PART_WEIGHTS[part] != null;
}
