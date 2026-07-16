import { describe, expect, it } from "vitest";
import { updateStandaloneMistakeLog } from "@/lib/exercises/mistakeLog";
import { placementMistakeLogEntries, placementMistakeSource } from "./mistakes";

describe("placement review mistakes", () => {
  it("resolves a curated placement item with its original question number", () => {
    const source = placementMistakeSource("FCE", "a1-uoe-1", {
      askedIds: ["a1-reading-1", "a1-uoe-1"],
    });

    expect(source).toMatchObject({
      exam: "FCE",
      part: "placement",
      itemKey: "a1-uoe-1",
      questionNumber: 2,
      prompt: "______ name is Maria and she is from Spain.",
      correctAnswer: "Her",
    });
    expect(source?.choices).toContain("Her");
  });

  it("tracks a wrong answer and resolves it after a correct retry", () => {
    const missed = updateStandaloneMistakeLog({
      currentLog: [],
      itemKey: "a1-uoe-1",
      userAnswer: "Their",
      correctAnswer: "Her",
      accepted: false,
      now: "2026-07-16T08:00:00.000Z",
    });

    expect(missed).toEqual([
      expect.objectContaining({
        itemKey: "a1-uoe-1",
        firstAnswer: "Their",
        lastAnswer: "Their",
        correctAnswer: "Her",
        timesMissed: 1,
        resolvedAt: undefined,
      }),
    ]);

    const resolved = updateStandaloneMistakeLog({
      currentLog: missed,
      itemKey: "a1-uoe-1",
      userAnswer: "Her",
      correctAnswer: "Her",
      accepted: true,
      now: "2026-07-16T08:05:00.000Z",
    });

    expect(resolved[0]).toMatchObject({
      itemKey: "a1-uoe-1",
      timesMissed: 1,
      resolvedAt: "2026-07-16T08:05:00.000Z",
    });
  });

  it("reconstructs wrong items from a pre-migration placement state", () => {
    const log = placementMistakeLogEntries({
      currentLog: null,
      rawExam: "FCE",
      state: {
        askedIds: ["a1-uoe-1", "a1-uoe-2"],
        answers: [
          { id: "a1-uoe-1", correct: false },
          { id: "a1-uoe-2", correct: true },
        ],
      },
      occurredAt: "2026-07-15T10:00:00.000Z",
    });

    expect(log).toEqual([
      expect.objectContaining({
        itemKey: "a1-uoe-1",
        lastAnswer: "",
        correctAnswer: "Her",
        lastMissedAt: "2026-07-15T10:00:00.000Z",
      }),
    ]);
  });
});
