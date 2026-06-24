import { EXAM_ORDER, examEntry } from "@/lib/exams/registry";
import { isWritingPart } from "@/lib/exercises/writing";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import type { Exam, PartId } from "@/lib/exercises/types";

// Homework is launched as a normal auto-graded attempt (submitAttemptAction), so
// only auto-gradable parts are assignable — writing and speaking go through their
// own grade paths and are excluded. Pure + client-safe (the registry, slug
// helpers, and PART_NAMES are all client-importable), so the teacher's assign
// form can compute the options itself.

export interface AssignablePart {
  part: PartId;
  label: string;
}
export interface AssignableExam {
  exam: Exam;
  label: string;
  parts: AssignablePart[];
}

export function assignableExams(): AssignableExam[] {
  return EXAM_ORDER.map((exam) => ({
    exam,
    label: exam,
    parts: examEntry(exam)
      .supportedParts.filter((p) => !isWritingPart(p) && !isSpeakingSlug(p))
      .map((part) => ({ part, label: PART_NAMES[part] ?? part })),
  })).filter((e) => e.parts.length > 0);
}

/** Whether a (exam, part) is a valid homework target (auto-graded + supported). */
export function isAssignablePart(exam: Exam, part: PartId): boolean {
  return (
    !isWritingPart(part) &&
    !isSpeakingSlug(part) &&
    examEntry(exam).supportedParts.includes(part)
  );
}
