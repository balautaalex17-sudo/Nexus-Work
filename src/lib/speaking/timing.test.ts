import { describe, expect, it } from "vitest";
import { speakingTiming } from "@/lib/speaking/timing";

describe("speaking endpoint timing", () => {
  it("allows a natural thinking pause in discussion tasks", () => {
    const timing = speakingTiming("speaking_part3", "practice");
    expect(timing.silenceMs).toBe(4_500);
    expect(timing.maxTurnMs).toBe(120_000);
  });

  it("keeps extended answers open longer than short interview answers", () => {
    const interview = speakingTiming("speaking_part1", "practice");
    const longTurn = speakingTiming("ielts_speaking_part2", "practice");
    expect(longTurn.silenceMs).toBeGreaterThan(interview.silenceMs);
    expect(longTurn.maxTurnMs).toBeGreaterThan(interview.maxTurnMs);
  });

  it("retains a finite safety cap in every mode", () => {
    expect(speakingTiming("speaking_part4", "exam").maxTurnMs).toBe(90_000);
    expect(speakingTiming("speaking_part4", "practice").maxTurnMs).toBe(120_000);
  });
});
