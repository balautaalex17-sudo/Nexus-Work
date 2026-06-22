import { EXAM_CODES, type Exam, type PartId } from "@/lib/exercises/types";

// ── Exam registry ─────────────────────────────────────────────────────────
// The single source of per-exam facts that are NOT generation content:
// the scoring scale, the readiness target descriptor, which parts the exam
// offers in the selector, and the selector display metadata.
//
// A new exam family plugs in here once. The scale is read by the readiness
// layer (band labels) and the writing grader (rubric + band range), so adding
// IELTS/TOEFL later is a registry entry + filling the other Record<Exam> maps,
// not scattered `exam === "…"` branches. Widening EXAM_CODES turns this
// Record<Exam> red until every new exam is wired (compiler-enforced).

// The scoring scale an exam is graded on. CEFR exams (Cambridge) express
// readiness relative to a CEFR level; IELTS uses the 0-9 band scale.
export type ScoringScale = "cefr" | "ielts_9band";

export interface ExamRegistryEntry {
  // Drives readiness band labels and (via the rubric spec) the writing grader.
  scale: ScoringScale;
  // Shown in readiness band labels: a CEFR letter ("B2") for cefr-scale exams,
  // or a target band ("Band 7") for IELTS.
  targetDescriptor: string;
  // Part slugs this exam offers in the practice selector. Cambridge exams offer
  // the full roster; narrower exams declare a subset.
  supportedParts: PartId[];
  // Practice-selector display metadata. `title`/`subtitle` are product proper
  // nouns (kept untranslated); `blurbKey` indexes practice.exams.<key>.blurb.
  display: { title: string; subtitle: string; blurbKey: string };
}

// The full Cambridge part roster, offered by every Cambridge exam (preserves
// the pre-registry selector behaviour, which showed all parts for all exams).
const CAMBRIDGE_PARTS: PartId[] = [
  "part1",
  "part2",
  "part3",
  "part4",
  "part5",
  "part6",
  "part7",
  "writing_part1",
  "writing_part2",
  "listening_part1",
  "listening_part2",
  "listening_part3",
  "listening_part4",
  "speaking_part1",
  "speaking_part2",
  "speaking_part3",
  "speaking_part4",
];

export const EXAM_REGISTRY: Record<Exam, ExamRegistryEntry> = {
  KET: {
    scale: "cefr",
    targetDescriptor: "A2",
    supportedParts: CAMBRIDGE_PARTS,
    display: { title: "KET", subtitle: "A2 Key", blurbKey: "ket" },
  },
  PET: {
    scale: "cefr",
    targetDescriptor: "B1",
    supportedParts: CAMBRIDGE_PARTS,
    display: { title: "PET", subtitle: "B1 Preliminary", blurbKey: "pet" },
  },
  FCE: {
    scale: "cefr",
    targetDescriptor: "B2",
    supportedParts: CAMBRIDGE_PARTS,
    display: { title: "FCE", subtitle: "B2 First", blurbKey: "fce" },
  },
  CAE: {
    scale: "cefr",
    targetDescriptor: "C1",
    supportedParts: CAMBRIDGE_PARTS,
    display: { title: "CAE", subtitle: "C1 Advanced", blurbKey: "cae" },
  },
  CPE: {
    scale: "cefr",
    targetDescriptor: "C2",
    supportedParts: CAMBRIDGE_PARTS,
    display: { title: "CPE", subtitle: "C2 Proficiency", blurbKey: "cpe" },
  },
  // IELTS — Writing only for now (9-band scale). Academic Task 1 (charts) is
  // writing_part1 and is enabled in Phase C; until then IELTS_A offers Task 2
  // (essay) only. General Training offers Task 1 (letter) + Task 2 (essay).
  // IELTS Reading (Phase 6.3a) + Writing. Reading task types are shared across
  // both variants; the Reading passage GENRE differs by variant via a prompt-frame
  // switch (Academic = academic passages; GT = workplace/everyday), not new slugs.
  IELTS_A: {
    scale: "ielts_9band",
    targetDescriptor: "Band 7",
    supportedParts: [
      "ielts_reading_tfng",
      "ielts_reading_headings",
      "ielts_reading_completion",
      "ielts_listening_completion",
      "ielts_listening_mcq",
      "writing_part1",
      "writing_part2",
      "ielts_speaking_part1",
      "ielts_speaking_part2",
      "ielts_speaking_part3",
    ],
    display: { title: "IELTS Academic", subtitle: "University & study", blurbKey: "ieltsAcademic" },
  },
  IELTS_GT: {
    scale: "ielts_9band",
    targetDescriptor: "Band 7",
    supportedParts: [
      "ielts_reading_tfng",
      "ielts_reading_headings",
      "ielts_reading_completion",
      "ielts_listening_completion",
      "ielts_listening_mcq",
      "writing_part1",
      "writing_part2",
      "ielts_speaking_part1",
      "ielts_speaking_part2",
      "ielts_speaking_part3",
    ],
    display: { title: "IELTS General", subtitle: "Work & migration", blurbKey: "ieltsGeneral" },
  },
};

// Selector / settings exam order. Derived from EXAM_CODES so a new exam appears
// automatically once it is added to the enum.
export const EXAM_ORDER: readonly Exam[] = EXAM_CODES;

export function examEntry(exam: Exam): ExamRegistryEntry {
  return EXAM_REGISTRY[exam];
}

export function examScale(exam: Exam): ScoringScale {
  return EXAM_REGISTRY[exam].scale;
}

export function examTargetDescriptor(exam: Exam): string {
  return EXAM_REGISTRY[exam].targetDescriptor;
}

export function examSupportsPart(exam: Exam, part: PartId): boolean {
  return EXAM_REGISTRY[exam].supportedParts.includes(part);
}
