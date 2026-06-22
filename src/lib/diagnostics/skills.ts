// Phase 2 diagnostics: a FIVE-skill taxonomy covering every part, including
// writing and speaking. This is deliberately broader than `MistakeSkillId` in
// mistakeGrouping.ts (which is narrow on purpose — mistakes never include
// writing/speaking). Do not widen MistakeSkillId; this is its own mapper.

import { isListeningSlug, isReadingSlug, isSpeakingSlug } from "@/lib/exams/slugs";

export type DiagnosticSkillId =
  | "reading"
  | "use-of-english"
  | "writing"
  | "listening"
  | "speaking";

// Display order mirrors the Cambridge statement of results
// (Reading, Grammar & Vocabulary = Use of English, Writing, Listening, Speaking).
export const DIAGNOSTIC_SKILL_ORDER: DiagnosticSkillId[] = [
  "reading",
  "use-of-english",
  "writing",
  "listening",
  "speaking",
];

export const diagnosticSkillLabels: Record<DiagnosticSkillId, string> = {
  reading: "Reading",
  "use-of-english": "Use of English",
  writing: "Writing",
  listening: "Listening",
  speaking: "Speaking",
};

export const diagnosticSkillDescriptions: Record<DiagnosticSkillId, string> = {
  reading: "Text meaning, paragraph logic, inference, and matching.",
  "use-of-english": "Grammar, vocabulary, word formation, and sentence transformation.",
  writing: "Task achievement, organisation, range, and accuracy in extended writing.",
  listening: "Gist, inference, attitude, and detail from spoken extracts.",
  speaking: "Fluency, range, accuracy, and interaction in spoken responses.",
};

/**
 * Map any part slug to one of the five diagnostic skills. Reading/Use of
 * English/Listening match the existing `skillForPart` logic; writing and
 * speaking are added here. Use-of-English is the bare `part1`–`part4` slugs;
 * reading is `part5`–`part7`.
 */
export function diagnosticSkillForPart(part: string): DiagnosticSkillId {
  if (part.startsWith("writing_")) return "writing";
  if (isSpeakingSlug(part)) return "speaking";
  if (isListeningSlug(part)) return "listening";
  if (isReadingSlug(part)) return "reading";
  return ["part1", "part2", "part3", "part4"].includes(part) ? "use-of-english" : "reading";
}
