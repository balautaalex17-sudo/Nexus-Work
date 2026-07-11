import { describe, expect, it } from "vitest";
import type { MistakeRow } from "@/actions/history";
import { countDueForReview, isDueForReview, selectLooseEnd, selectReviewQueue } from "./reviewQueue";

const NOW = new Date("2026-07-11T12:00:00.000Z");

function mistake(overrides: Partial<MistakeRow> = {}): MistakeRow {
  return {
    attemptId: "attempt-1",
    exam: "FCE",
    part: "part1",
    partName: "Part 1",
    title: "Test paper",
    topic: "General",
    created_at: "2026-07-01T00:00:00.000Z",
    itemKey: "gap1",
    questionNumber: 1,
    prompt: "prompt",
    userAnswer: "wrong",
    correctAnswer: "right",
    ...overrides,
  };
}

describe("isDueForReview", () => {
  it("is due by default", () => {
    expect(isDueForReview(mistake(), NOW)).toBe(true);
  });

  it("is not due when resolved, dismissed, or explicitly not drillable", () => {
    expect(isDueForReview(mistake({ resolved: true }), NOW)).toBe(false);
    expect(isDueForReview(mistake({ dismissed: true }), NOW)).toBe(false);
    expect(isDueForReview(mistake({ drillable: false }), NOW)).toBe(false);
  });

  it("drains once drilled TODAY, but stays due if drilled on a prior day", () => {
    const drilledToday = mistake({
      similarPractice: { lastPracticedAt: "2026-07-11T08:00:00.000Z" } as never,
    });
    expect(isDueForReview(drilledToday, NOW)).toBe(false);

    const drilledYesterday = mistake({
      similarPractice: { lastPracticedAt: "2026-07-10T08:00:00.000Z" } as never,
    });
    expect(isDueForReview(drilledYesterday, NOW)).toBe(true);
  });
});

describe("selectReviewQueue", () => {
  it("orders oldest-missed-first and caps at the given size", () => {
    const rows = [
      mistake({ itemKey: "gap1", lastMissedAt: "2026-07-05T00:00:00.000Z" }),
      mistake({ itemKey: "gap2", lastMissedAt: "2026-07-01T00:00:00.000Z" }),
      mistake({ itemKey: "gap3", lastMissedAt: "2026-07-09T00:00:00.000Z" }),
    ];
    const queue = selectReviewQueue(rows, { now: NOW, cap: 2 });
    expect(queue.map((m) => m.itemKey)).toEqual(["gap2", "gap1"]);
  });

  it("deduplicates by attemptId + itemKey", () => {
    const rows = [mistake({ itemKey: "gap1" }), mistake({ itemKey: "gap1" })];
    expect(selectReviewQueue(rows, { now: NOW })).toHaveLength(1);
  });
});

describe("selectLooseEnd", () => {
  it("requires at least 2 misses and prefers the most-recently-missed", () => {
    const rows = [
      mistake({ itemKey: "gap1", timesMissed: 1, lastMissedAt: "2026-07-09T00:00:00.000Z" }),
      mistake({ itemKey: "gap2", timesMissed: 3, lastMissedAt: "2026-07-08T00:00:00.000Z" }),
      mistake({ itemKey: "gap3", timesMissed: 2, lastMissedAt: "2026-07-10T00:00:00.000Z" }),
    ];
    const looseEnd = selectLooseEnd(rows, NOW);
    expect(looseEnd?.itemKey).toBe("gap3");
  });

  it("returns null when nothing qualifies", () => {
    expect(selectLooseEnd([mistake({ timesMissed: 1 })], NOW)).toBeNull();
  });
});

describe("countDueForReview", () => {
  it("counts deduplicated due mistakes, uncapped", () => {
    const rows = Array.from({ length: 20 }, (_, i) => mistake({ itemKey: `gap${i}` }));
    expect(countDueForReview(rows, NOW)).toBe(20);
  });
});
