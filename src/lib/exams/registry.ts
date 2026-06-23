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

// The language an exam's CONTENT is generated and graded in (not the UI/L1
// language). English exams (Cambridge, IELTS) generate English; DELE generates
// Spanish. Drives the generation prompt, the examiner identity in the graders,
// the explanation "language being taught", and the audio voice locale.
export type ExamLanguage = "en" | "es";

export interface ExamRegistryEntry {
  // Drives readiness band labels and (via the rubric spec) the writing grader.
  scale: ScoringScale;
  // Shown in readiness band labels: a CEFR letter ("B2") for cefr-scale exams,
  // or a target band ("Band 7") for IELTS.
  targetDescriptor: string;
  // Part slugs this exam offers in the practice selector. Cambridge exams offer
  // the full roster; narrower exams declare a subset.
  supportedParts: PartId[];
  // Content language. Optional: absent ⇒ "en" (every existing English exam), so
  // adding the axis is behaviour-preserving and only DELE declares "es".
  language?: ExamLanguage;
  // Azure voice locale for this exam's listening/speaking audio. Optional: absent
  // ⇒ "en-GB" (the historical default). DELE declares "es-ES".
  voiceLocale?: string;
  // Selector family grouping. Optional: absent ⇒ grouped by the UI's default
  // (language). Lets DELE sit in its own family rather than the Cambridge tab.
  family?: string;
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
  // DELE (Diplomas de Español, Instituto Cervantes) — the first non-English exam.
  // CEFR-native, so it reuses the whole readiness/scale path; content generates in
  // Spanish (language:"es") with es-ES audio. v1 ships Writing (the genuinely
  // exam-agnostic path, reused with Spanish specs); the real DELE reading/listening/
  // speaking task slugs are added in a later slice and join supportedParts then.
  DELE_B1: {
    scale: "cefr",
    targetDescriptor: "B1",
    language: "es",
    voiceLocale: "es-ES",
    family: "dele",
    supportedParts: [
      "dele_reading_matching",
      "dele_reading_gapped",
      "dele_reading_cloze",
      "dele_listening_mcq",
      "dele_listening_matching",
      "dele_speaking_monologo",
      "dele_speaking_photo",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELE B1", subtitle: "Español B1", blurbKey: "dele" },
  },
  DELE_B2: {
    scale: "cefr",
    targetDescriptor: "B2",
    language: "es",
    voiceLocale: "es-ES",
    family: "dele",
    supportedParts: [
      "dele_reading_matching",
      "dele_reading_gapped",
      "dele_reading_cloze",
      "dele_listening_mcq",
      "dele_listening_matching",
      "dele_speaking_monologo",
      "dele_speaking_photo",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELE B2", subtitle: "Español B2", blurbKey: "dele" },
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

/** Content language an exam generates/grades in (defaults to English). */
export function examLanguage(exam: Exam): ExamLanguage {
  return EXAM_REGISTRY[exam].language ?? "en";
}

/** Azure voice locale for an exam's listening/speaking audio (defaults en-GB). */
export function examVoiceLocale(exam: Exam): string {
  return EXAM_REGISTRY[exam].voiceLocale ?? "en-GB";
}

/** Selector family grouping key (defaults to the content language). */
export function examFamily(exam: Exam): string {
  return EXAM_REGISTRY[exam].family ?? examLanguage(exam);
}

/** Full English name of an exam's content language, for prompt copy. */
export function examLanguageName(exam: Exam): string {
  return examLanguage(exam) === "es" ? "Spanish" : "English";
}
