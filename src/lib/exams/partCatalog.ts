import type { Exam, PartId } from "@/lib/exercises/types";
import { EXAM_ORDER, examLanguage, examScale, examSupportsPart } from "@/lib/exams/registry";

// Single source of truth for the per-exam part catalog and the exam-family
// grouping used by every exam picker (practice selector, custom-test builder,
// timed-mock picker). A new exam family plugs its slugs in here once and appears
// in all three surfaces. `examSupportsPart` (registry) still gates which parts a
// given exam actually shows, so this list can hold every family's slugs.

export type PartGroupKey = "useOfEnglish" | "reading" | "writing" | "listening" | "speaking";

export interface CatalogPart {
  id: string;
  // "Part N" — the badge/chip label. Intrinsic to the slug (Cambridge keeps its
  // real part number; IELTS/DELE/DELF/TOEFL number their own tasks from 1), so it
  // is NOT computed from position.
  label: string;
  // Indexes practice.partNames.<nameKey>. Writing parts override name/label at
  // render from the exam spec (CEFR-specific), so `nameKey` there is a fallback.
  nameKey: string;
  group: PartGroupKey;
}

export const PART_CATALOG: CatalogPart[] = [
  { id: "part1", label: "Part 1", nameKey: "part1", group: "useOfEnglish" },
  { id: "part2", label: "Part 2", nameKey: "part2", group: "useOfEnglish" },
  { id: "part3", label: "Part 3", nameKey: "part3", group: "useOfEnglish" },
  { id: "part4", label: "Part 4", nameKey: "part4", group: "useOfEnglish" },
  { id: "part5", label: "Part 5", nameKey: "part5", group: "reading" },
  { id: "part6", label: "Part 6", nameKey: "part6", group: "reading" },
  { id: "part7", label: "Part 7", nameKey: "part7", group: "reading" },
  // IELTS Reading task types (each a standalone practice item under the Reading paper).
  { id: "ielts_reading_tfng", label: "Part 1", nameKey: "ielts_reading_tfng", group: "reading" },
  { id: "ielts_reading_headings", label: "Part 2", nameKey: "ielts_reading_headings", group: "reading" },
  { id: "ielts_reading_completion", label: "Part 3", nameKey: "ielts_reading_completion", group: "reading" },
  // DELE Reading task types (each a standalone practice item under the Reading paper).
  { id: "dele_reading_matching", label: "Part 1", nameKey: "dele_reading_matching", group: "reading" },
  { id: "dele_reading_gapped", label: "Part 2", nameKey: "dele_reading_gapped", group: "reading" },
  { id: "dele_reading_cloze", label: "Part 3", nameKey: "dele_reading_cloze", group: "reading" },
  // DELF Reading task types (each a standalone practice item under the Reading paper).
  { id: "delf_reading_mcq", label: "Part 1", nameKey: "delf_reading_mcq", group: "reading" },
  { id: "delf_reading_matching", label: "Part 2", nameKey: "delf_reading_matching", group: "reading" },
  // DELF Listening task types (each a standalone practice item under the Listening paper).
  { id: "delf_listening_mcq", label: "Part 1", nameKey: "delf_listening_mcq", group: "listening" },
  { id: "delf_listening_matching", label: "Part 2", nameKey: "delf_listening_matching", group: "listening" },
  // DELF Speaking tasks (each a standalone live practice under the Speaking paper).
  { id: "delf_speaking_monologue", label: "Part 1", nameKey: "delf_speaking_monologue", group: "speaking" },
  { id: "delf_speaking_interaction", label: "Part 2", nameKey: "delf_speaking_interaction", group: "speaking" },
  // Goethe-Zertifikat task types (each a standalone practice item under its paper).
  { id: "goethe_reading_mcq", label: "Part 1", nameKey: "goethe_reading_mcq", group: "reading" },
  { id: "goethe_reading_matching", label: "Part 2", nameKey: "goethe_reading_matching", group: "reading" },
  { id: "goethe_listening_mcq", label: "Part 1", nameKey: "goethe_listening_mcq", group: "listening" },
  { id: "goethe_listening_matching", label: "Part 2", nameKey: "goethe_listening_matching", group: "listening" },
  { id: "goethe_speaking_monolog", label: "Part 1", nameKey: "goethe_speaking_monolog", group: "speaking" },
  { id: "goethe_speaking_interaction", label: "Part 2", nameKey: "goethe_speaking_interaction", group: "speaking" },
  // TOEFL iBT task types (each a standalone practice item under its section).
  // Label is "Part N" so the 36px badge shows a clean number (it strips "Part ").
  { id: "toefl_reading_mcq", label: "Part 1", nameKey: "toefl_reading_mcq", group: "reading" },
  { id: "toefl_listening_mcq", label: "Part 1", nameKey: "toefl_listening_mcq", group: "listening" },
  { id: "toefl_speaking_independent", label: "Part 1", nameKey: "toefl_speaking_independent", group: "speaking" },
  { id: "toefl_speaking_integrated", label: "Part 2", nameKey: "toefl_speaking_integrated", group: "speaking" },
  { id: "writing_part1", label: "Part 1", nameKey: "writing_part1", group: "writing" },
  { id: "writing_part2", label: "Part 2", nameKey: "writing_part2", group: "writing" },
  // IELTS Listening task types (each a standalone practice item under the Listening paper).
  { id: "ielts_listening_completion", label: "Part 1", nameKey: "ielts_listening_completion", group: "listening" },
  { id: "ielts_listening_mcq", label: "Part 2", nameKey: "ielts_listening_mcq", group: "listening" },
  { id: "listening_part1", label: "Part 1", nameKey: "listening_part1", group: "listening" },
  { id: "listening_part2", label: "Part 2", nameKey: "listening_part2", group: "listening" },
  { id: "listening_part3", label: "Part 3", nameKey: "listening_part3", group: "listening" },
  { id: "listening_part4", label: "Part 4", nameKey: "listening_part4", group: "listening" },
  // DELE Listening task types (each a standalone practice item under the Listening paper).
  { id: "dele_listening_mcq", label: "Part 1", nameKey: "dele_listening_mcq", group: "listening" },
  { id: "dele_listening_matching", label: "Part 2", nameKey: "dele_listening_matching", group: "listening" },
  { id: "speaking_part1", label: "Part 1", nameKey: "speaking_part1", group: "speaking" },
  { id: "speaking_part2", label: "Part 2", nameKey: "speaking_part2", group: "speaking" },
  { id: "speaking_part3", label: "Part 3", nameKey: "speaking_part3", group: "speaking" },
  { id: "speaking_part4", label: "Part 4", nameKey: "speaking_part4", group: "speaking" },
  // IELTS Speaking parts (each a standalone live practice under the Speaking paper).
  { id: "ielts_speaking_part1", label: "Part 1", nameKey: "ielts_speaking_part1", group: "speaking" },
  { id: "ielts_speaking_part2", label: "Part 2", nameKey: "ielts_speaking_part2", group: "speaking" },
  { id: "ielts_speaking_part3", label: "Part 3", nameKey: "ielts_speaking_part3", group: "speaking" },
  // DELE Speaking tasks (each a standalone live practice under the Speaking paper).
  { id: "dele_speaking_monologo", label: "Part 1", nameKey: "dele_speaking_monologo", group: "speaking" },
  { id: "dele_speaking_photo", label: "Part 2", nameKey: "dele_speaking_photo", group: "speaking" },
];

// Exam families. English exams split by scale (Cambridge = CEFR, IELTS = 9-band);
// non-English exams (DELE = Spanish, DELF = French) get their own family so a
// Spanish/French exam never lands in the "Cambridge English" tab. Empty families
// are dropped, so a family only appears once its registry has an exam.
export const EXAM_FAMILIES: { labelKey: string; exams: Exam[] }[] = [
  {
    labelKey: "selector.familyCambridge",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "en" && examScale(e) === "cefr"),
  },
  {
    labelKey: "selector.familyIelts",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "en" && examScale(e) === "ielts_9band"),
  },
  {
    labelKey: "selector.familyDele",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "es"),
  },
  {
    labelKey: "selector.familyDelf",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "fr"),
  },
  {
    labelKey: "selector.familyGoethe",
    exams: EXAM_ORDER.filter((e) => examLanguage(e) === "de"),
  },
  {
    labelKey: "selector.familyToefl",
    exams: EXAM_ORDER.filter((e) => examScale(e) === "toefl_30"),
  },
].filter((family) => family.exams.length > 0);

/** Catalog parts an exam supports, in catalog order. */
export function catalogPartsForExam(exam: Exam): CatalogPart[] {
  return PART_CATALOG.filter((p) => examSupportsPart(exam, p.id as PartId));
}
