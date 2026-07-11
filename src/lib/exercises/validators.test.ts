import { describe, expect, it } from "vitest";
import type { Exercise } from "@/lib/exercises/types";
import { scoreExercise, totalsFromPerItem } from "./validators";

function readingPart5(): Exercise {
  return {
    type: "reading_part5",
    exam: "FCE",
    title: "Test paper",
    topic: "General",
    text: "Some passage.",
    questions: Array.from({ length: 6 }, (_, i) => ({
      id: `q${i + 1}`,
      options: ["A", "B", "C", "D"],
      correctAnswer: "B",
    })),
  } as unknown as Exercise;
}

describe("scoreExercise", () => {
  it("scores reading_part5 by exact match against each question's correctAnswer", () => {
    const exercise = readingPart5();
    const result = scoreExercise(exercise, { q1: "B", q2: "A", q3: "B", q4: "B", q5: "B", q6: "B" });
    expect(result.maxScore).toBe(6);
    expect(result.score).toBe(5);
    expect(result.perItem).toEqual({ q1: true, q2: false, q3: true, q4: true, q5: true, q6: true });
  });

  it("treats a missing answer as wrong, not a crash", () => {
    const exercise = readingPart5();
    const result = scoreExercise(exercise, {});
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(6);
  });
});

describe("totalsFromPerItem", () => {
  it("derives score/maxScore from a perItem map", () => {
    expect(totalsFromPerItem({ a: true, b: false, c: true })).toEqual({ score: 2, maxScore: 3 });
    expect(totalsFromPerItem({})).toEqual({ score: 0, maxScore: 0 });
  });
});
