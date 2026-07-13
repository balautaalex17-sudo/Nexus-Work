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
// readiness relative to a CEFR level; IELTS uses the 0-9 band scale; TOEFL iBT
// uses 0-30 per section (0-120 total).
export type ScoringScale = "cefr" | "ielts_9band" | "toefl_30";

// The language an exam's CONTENT is generated and graded in (not the UI/L1
// language). English exams (Cambridge, IELTS) generate English; DELE generates
// Spanish; DELF generates French; Goethe generates German. Drives the generation
// prompt, the examiner identity in the graders, the explanation "language being
// taught", and the audio voice locale.
export type ExamLanguage = "en" | "es" | "fr" | "de";

// Per-language descriptor read by every seam that used to branch on
// `examLanguage === "es"`. Adding a language (French now, future ones later) is
// a profile entry, not a new `=== "fr"` clause scattered across the codebase.
//
// Two field classes:
//  - CONTENT-SHAPING (generationRole, contentDirective) — preserved VERBATIM per
//    language so a given exam's generated content is byte-identical.
//  - GRADER/EXPLAIN — `examinerLabel` is a standardized identity used across the
//    graders + key-check + explainer (English exams pass null → callers keep
//    their existing label); the `*Note` fields pin the FEEDBACK output language
//    and are authored per taught language.
// English resolves to all-null, so English exams take their existing code paths
// unchanged.
export interface LanguageProfile {
  name: string; // English name of the language, for prompt copy.
  generationRole: string | null; // prompts.roleFor persona; null = English default.
  contentDirective: string | null; // buildPrompt "write ALL content in X"; null = none.
  examinerLabel: string | null; // grader/key-check identity; null = caller's default.
  speakingGradeNote: string | null; // gradeTranscript output-language instruction.
  writingGradeNote: string | null; // aiWritingFeedback output-language instruction.
  explainTaughtNote: string | null; // aiExplain "keep quoted {lang} text {lang}" note.
}

export const LANGUAGE_PROFILES: Record<ExamLanguage, LanguageProfile> = {
  en: {
    name: "English",
    generationRole: null,
    contentDirective: null,
    examinerLabel: null,
    speakingGradeNote: null,
    writingGradeNote: null,
    explainTaughtNote: null,
  },
  es: {
    name: "Spanish",
    generationRole:
      "Eres un examinador experto del DELE (Diplomas de Español como Lengua Extranjera, Instituto Cervantes) con más de 20 años de experiencia creando materiales de examen de español de alta validez.",
    contentDirective:
      "\n\nIMPORTANT — CONTENT LANGUAGE: Write ALL exercise content — passages, questions, options, transcripts, model answers, and any instruction text the JSON contract asks you to produce — in SPANISH (en español). The learner is studying Spanish; do not write English in any content field. Only the JSON field NAMES stay exactly as the contract defines.",
    examinerLabel: "DELE Spanish examiner",
    speakingGradeNote:
      "This is a SPANISH (DELE) speaking test: the candidate speaks Spanish. Assess their Spanish; quote their Spanish wording in your notes. Write the feedback prose itself in English.",
    writingGradeNote:
      '\n\nSPANISH (DELE) task: the candidate response is in Spanish. Quote it in Spanish, and write "rewrites" and "modelParagraphs" in Spanish (correct, natural Spanish at the target level). Keep the "summary", "overall", "priorities", and "notes" explanations in English.',
    explainTaughtNote:
      "The exercise content and any quoted examples are in Spanish — keep all quoted Spanish text in Spanish; write your explanation prose in English (it may be translated to the learner's own language afterwards).",
  },
  de: {
    name: "German",
    generationRole:
      "Du bist ein erfahrener Prüfer des Goethe-Instituts (Goethe-Zertifikat) mit über 20 Jahren Erfahrung in der Erstellung hochwertiger Prüfungsmaterialien für Deutsch als Fremdsprache.",
    contentDirective:
      "\n\nIMPORTANT — CONTENT LANGUAGE: Write ALL exercise content — passages, questions, options, transcripts, model answers, and any instruction text the JSON contract asks you to produce — in GERMAN (auf Deutsch). The learner is studying German; do not write English in any content field. Only the JSON field NAMES stay exactly as the contract defines.",
    examinerLabel: "Goethe-Institut German examiner",
    speakingGradeNote:
      "This is a GERMAN (Goethe-Zertifikat) speaking test: the candidate speaks German. Assess their German; quote their German wording in your notes. Write the feedback prose itself in English.",
    writingGradeNote:
      '\n\nGERMAN (Goethe-Zertifikat) task: the candidate response is in German. Quote it in German, and write "rewrites" and "modelParagraphs" in German (correct, natural German at the target level). Keep the "summary", "overall", "priorities", and "notes" explanations in English.',
    explainTaughtNote:
      "The exercise content and any quoted examples are in German — keep all quoted German text in German; write your explanation prose in English (it may be translated to the learner's own language afterwards).",
  },
  fr: {
    name: "French",
    generationRole:
      "Tu es un examinateur expert du DELF (Diplôme d'études en langue française, France Éducation international) avec plus de 20 ans d'expérience dans la création de matériel d'examen de français à haute validité.",
    contentDirective:
      "\n\nIMPORTANT — CONTENT LANGUAGE: Write ALL exercise content — passages, questions, options, transcripts, model answers, and any instruction text the JSON contract asks you to produce — in FRENCH (en français). The learner is studying French; do not write English in any content field. Only the JSON field NAMES stay exactly as the contract defines.",
    examinerLabel: "DELF French examiner",
    speakingGradeNote:
      "This is a FRENCH (DELF) speaking test: the candidate speaks French. Assess their French; quote their French wording in your notes. Write the feedback prose itself in English.",
    writingGradeNote:
      '\n\nFRENCH (DELF) task: the candidate response is in French. Quote it in French, and write "rewrites" and "modelParagraphs" in French (correct, natural French at the target level). Keep the "summary", "overall", "priorities", and "notes" explanations in English.',
    explainTaughtNote:
      "The exercise content and any quoted examples are in French — keep all quoted French text in French; write your explanation prose in English (it may be translated to the learner's own language afterwards).",
  },
};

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
  DELE_A1: {
    scale: "cefr",
    targetDescriptor: "A1",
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
    display: { title: "DELE A1", subtitle: "Español A1", blurbKey: "dele" },
  },
  DELE_A2: {
    scale: "cefr",
    targetDescriptor: "A2",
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
    display: { title: "DELE A2", subtitle: "Español A2", blurbKey: "dele" },
  },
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
  DELE_C1: {
    scale: "cefr",
    targetDescriptor: "C1",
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
    display: { title: "DELE C1", subtitle: "Español C1", blurbKey: "dele" },
  },
  DELE_C2: {
    scale: "cefr",
    targetDescriptor: "C2",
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
    display: { title: "DELE C2", subtitle: "Español C2", blurbKey: "dele" },
  },
  // DELF (Diplôme d'études en langue française, France Éducation international) —
  // the second non-English exam. CEFR-native (reuses the readiness/scale path);
  // content generates in French (language:"fr") with fr-FR audio. v1 ships Writing
  // (the exam-agnostic path, reused with French specs); the delf_* reading/listening/
  // speaking task slugs are added in later units and join supportedParts then.
  DELF_A1: {
    scale: "cefr",
    targetDescriptor: "A1",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELF A1", subtitle: "Français A1", blurbKey: "delf" },
  },
  DELF_A2: {
    scale: "cefr",
    targetDescriptor: "A2",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELF A2", subtitle: "Français A2", blurbKey: "delf" },
  },
  DELF_B1: {
    scale: "cefr",
    targetDescriptor: "B1",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELF B1", subtitle: "Français B1", blurbKey: "delf" },
  },
  DELF_B2: {
    scale: "cefr",
    targetDescriptor: "B2",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DELF B2", subtitle: "Français B2", blurbKey: "delf" },
  },
  // DALF (Diplôme approfondi de langue française) — the French C1/C2 advanced
  // diploma (same institution as DELF). CEFR-native, French content with fr-FR
  // audio; reuses the delf_* task slugs at C-level difficulty. Grouped under the
  // "delf" selector family (the tab reads "DELF / DALF").
  DALF_C1: {
    scale: "cefr",
    targetDescriptor: "C1",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DALF C1", subtitle: "Français C1", blurbKey: "delf" },
  },
  DALF_C2: {
    scale: "cefr",
    targetDescriptor: "C2",
    language: "fr",
    voiceLocale: "fr-FR",
    family: "delf",
    supportedParts: [
      "delf_reading_mcq",
      "delf_reading_matching",
      "delf_listening_mcq",
      "delf_listening_matching",
      "delf_speaking_monologue",
      "delf_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "DALF C2", subtitle: "Français C2", blurbKey: "delf" },
  },
  // Goethe-Zertifikat (Goethe-Institut) — the German exam family, full A1-C2
  // ladder. CEFR-native (reuses the readiness/scale path); content generates in
  // German (language:"de") with de-DE audio. v1 ships Writing (the exam-agnostic
  // path with German specs); the goethe_* reading/listening/speaking task slugs
  // are added in the next slice and join supportedParts then.
  GOETHE_A1: {
    scale: "cefr",
    targetDescriptor: "A1",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe A1", subtitle: "Deutsch A1", blurbKey: "goethe" },
  },
  GOETHE_A2: {
    scale: "cefr",
    targetDescriptor: "A2",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe A2", subtitle: "Deutsch A2", blurbKey: "goethe" },
  },
  GOETHE_B1: {
    scale: "cefr",
    targetDescriptor: "B1",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe B1", subtitle: "Deutsch B1", blurbKey: "goethe" },
  },
  GOETHE_B2: {
    scale: "cefr",
    targetDescriptor: "B2",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe B2", subtitle: "Deutsch B2", blurbKey: "goethe" },
  },
  GOETHE_C1: {
    scale: "cefr",
    targetDescriptor: "C1",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe C1", subtitle: "Deutsch C1", blurbKey: "goethe" },
  },
  GOETHE_C2: {
    scale: "cefr",
    targetDescriptor: "C2",
    language: "de",
    voiceLocale: "de-DE",
    family: "goethe",
    supportedParts: [
      "goethe_reading_mcq",
      "goethe_reading_matching",
      "goethe_listening_mcq",
      "goethe_listening_matching",
      "goethe_speaking_monolog",
      "goethe_speaking_interaction",
      "writing_part1",
      "writing_part2",
    ],
    display: { title: "Goethe C2", subtitle: "Deutsch C2", blurbKey: "goethe" },
  },
  // TOEFL iBT (ETS) — the first non-CEFR, non-IELTS exam. Scored 0-30 per section
  // (0-120 total) on the toefl_30 scale. English content with en-US audio. v1 is
  // built across the Phase-6.7 units: supportedParts grows per unit (reading →
  // listening → writing → speaking); it starts empty so the foundation sweep
  // compiles before any task slug exists.
  TOEFL: {
    scale: "toefl_30",
    targetDescriptor: "Score 24",
    voiceLocale: "en-US",
    family: "toefl",
    supportedParts: [
      "toefl_reading_mcq",
      "toefl_listening_mcq",
      "writing_part1",
      "writing_part2",
      "toefl_speaking_independent",
      "toefl_speaking_integrated",
    ],
    display: { title: "TOEFL", subtitle: "TOEFL iBT", blurbKey: "toefl" },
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

/** The per-language descriptor for an exam's content language. */
export function languageProfile(exam: Exam): LanguageProfile {
  return LANGUAGE_PROFILES[examLanguage(exam)];
}

/** Full English name of an exam's content language, for prompt copy. */
export function examLanguageName(exam: Exam): string {
  return LANGUAGE_PROFILES[examLanguage(exam)].name;
}
