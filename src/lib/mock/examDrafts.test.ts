import { describe, expect, it } from "vitest";
import type { Exercise } from "@/lib/exercises/types";
import {
  applyQuestionEdit,
  estimatedDurationMinutes,
  mergeRegeneratedQuestions,
  questionRef,
  validateExamDraft,
  validationPassed,
  type ExamDraftSettings,
} from "@/lib/mock/examDrafts";

type Part4Exercise = Extract<Exercise, { type: "use_of_english_part4" }>;

function part4Exercise(label: string): Part4Exercise {
  return {
    type: "use_of_english_part4",
    exam: "FCE",
    title: `${label} key word transformations`,
    topic: "school and learning",
    items: Array.from({ length: 6 }, (_, index) => ({
      id: `item${index + 1}`,
      originalSentence: `${label} original sentence number ${index + 1} has a distinct idea.`,
      keyWord: `WORD${index + 1}`,
      startFragment: `${label} rewritten sentence ${index + 1}`,
      endFragment: "with the same meaning.",
      correctAnswer: `WORD${index + 1} correct phrase`,
      wordLimit: [2, 5],
    })),
  };
}

const settings: ExamDraftSettings = {
  exam: "FCE",
  topics: ["school and learning"],
  parts: ["part4"],
  difficulty: "standard",
  durationMinutes: estimatedDurationMinutes("FCE", ["part4"]),
  questionTarget: 6,
  targetFormat: "exam_style",
};

describe("exam draft safety", () => {
  it("passes all ten checks for a consistent draft", () => {
    const checks = validateExamDraft({ settings, exercises: [part4Exercise("First")] });

    expect(checks).toHaveLength(10);
    expect(validationPassed(checks)).toBe(true);
  });

  it("rejects a duplicate question inside one section", () => {
    const duplicate = part4Exercise("Repeated");
    duplicate.items[1] = structuredClone(duplicate.items[0]);
    const duplicateCheck = validateExamDraft({ settings, exercises: [duplicate] }).find(
      (check) => check.key === "duplicates",
    );

    expect(duplicateCheck?.passed).toBe(false);
  });

  it("edits a cloned question and detects a changed lock", () => {
    const original = part4Exercise("Original");
    const edited = applyQuestionEdit({
      exercise: original,
      itemKey: "item1",
      prompt: "A teacher explained the new topic clearly.",
      correctAnswer: "WORD1 replacement phrase",
    });
    const lockCheck = validateExamDraft({
      settings,
      exercises: [edited],
      previousExercises: [original],
      lockedQuestions: [questionRef("part4", "item1")],
    }).find((check) => check.key === "locks");

    expect(original.items[0].originalSentence).toContain("Original original");
    expect((edited as Part4Exercise).items[0].originalSentence).toBe(
      "A teacher explained the new topic clearly.",
    );
    expect(lockCheck?.passed).toBe(false);
  });

  it("replaces only selected independent questions and preserves locks", () => {
    const original = part4Exercise("Original");
    const replacement = part4Exercise("Replacement");
    const merged = mergeRegeneratedQuestions({
      previous: original,
      replacement,
      selectedKeys: ["item2"],
    }) as Part4Exercise;
    const lockCheck = validateExamDraft({
      settings,
      exercises: [merged],
      previousExercises: [original],
      lockedQuestions: [questionRef("part4", "item1")],
    }).find((check) => check.key === "locks");

    expect(merged.items[0]).toEqual(original.items[0]);
    expect(merged.items[1]).toEqual(replacement.items[1]);
    expect(original.items[1].originalSentence).toContain("Original original");
    expect(lockCheck?.passed).toBe(true);
  });
});
