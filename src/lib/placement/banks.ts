import { examEntry, type ExamLanguage } from "@/lib/exams/registry";
import { type Exam } from "@/lib/exercises/types";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/profile/types";
import { PLACEMENT_ITEMS, type PlacementItem } from "./bank";
import { GERMAN_PLACEMENT_ITEMS } from "./bank.de";
import { SPANISH_PLACEMENT_ITEMS } from "./bank.es";
import { FRENCH_PLACEMENT_ITEMS } from "./bank.fr";

export const PLACEMENT_BANKS: Record<ExamLanguage, PlacementItem[]> = {
  en: PLACEMENT_ITEMS,
  es: SPANISH_PLACEMENT_ITEMS,
  fr: FRENCH_PLACEMENT_ITEMS,
  de: GERMAN_PLACEMENT_ITEMS,
};

// Exhaustive on purpose: adding an exam cannot silently route a non-English
// learner to the old English bank.
export const PLACEMENT_LANGUAGE_BY_EXAM: Record<Exam, ExamLanguage> = {
  KET: "en",
  PET: "en",
  FCE: "en",
  CAE: "en",
  CPE: "en",
  IELTS_A: "en",
  IELTS_GT: "en",
  DELE_A1: "es",
  DELE_A2: "es",
  DELE_B1: "es",
  DELE_B2: "es",
  DELE_C1: "es",
  DELE_C2: "es",
  DELF_A1: "fr",
  DELF_A2: "fr",
  DELF_B1: "fr",
  DELF_B2: "fr",
  DALF_C1: "fr",
  DALF_C2: "fr",
  GOETHE_A1: "de",
  GOETHE_A2: "de",
  GOETHE_B1: "de",
  GOETHE_B2: "de",
  GOETHE_C1: "de",
  GOETHE_C2: "de",
  TOEFL: "en",
};

export function placementItemsForExam(exam: Exam): PlacementItem[] {
  return PLACEMENT_BANKS[PLACEMENT_LANGUAGE_BY_EXAM[exam]];
}

/** Start near the selected exam's target, then adapt up or down. */
export function placementStartLevelForExam(exam: Exam): CefrLevel {
  const target = examEntry(exam).targetDescriptor;
  if (CEFR_LEVELS.includes(target as CefrLevel)) return target as CefrLevel;

  // IELTS Band 7 and TOEFL section score 24 are advanced targets. The result
  // remains an estimated CEFR language level, not an official score conversion.
  return "C1";
}

export function placementExamLabel(exam: Exam): string {
  return examEntry(exam).display.title;
}
