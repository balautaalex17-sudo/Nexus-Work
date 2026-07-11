import { describe, expect, it } from "vitest";
import { initialSrs, isDue, isGraduated, schedule } from "./srs";

const NOW = new Date("2026-07-11T12:00:00.000Z");

describe("srs", () => {
  it("initialSrs is due today with default ease", () => {
    const s = initialSrs(NOW);
    expect(s.reps).toBe(0);
    expect(s.ease).toBe(2.5);
    expect(isDue(s, NOW)).toBe(true);
  });

  it("a recall (grade >= 3) grows reps and pushes the due date out", () => {
    let s = initialSrs(NOW);
    s = schedule(s, 4, NOW);
    expect(s.reps).toBe(1);
    expect(s.intervalDays).toBe(1);
    expect(isDue(s, NOW)).toBe(false);

    s = schedule(s, 4, NOW);
    expect(s.reps).toBe(2);
    expect(s.intervalDays).toBe(6);

    s = schedule(s, 5, NOW);
    expect(s.reps).toBe(3);
    expect(s.intervalDays).toBeGreaterThan(6);
  });

  it("a lapse (grade < 3) resets reps and shortens ease, but never below MIN_EASE", () => {
    let s = initialSrs(NOW);
    s = schedule(s, 5, NOW);
    s = schedule(s, 5, NOW);
    const easeBefore = s.ease;
    s = schedule(s, 1, NOW);
    expect(s.reps).toBe(0);
    expect(s.lapses).toBe(1);
    expect(s.intervalDays).toBe(1);
    expect(s.ease).toBeLessThan(easeBefore);
    expect(s.ease).toBeGreaterThanOrEqual(1.3);
  });

  it("graduates only after 3 reps AND an interval >= 21 days", () => {
    let s = initialSrs(NOW);
    expect(isGraduated(s)).toBe(false);
    s = schedule(s, 5, NOW); // reps 1, interval 1
    s = schedule(s, 5, NOW); // reps 2, interval 6
    expect(isGraduated(s)).toBe(false);
    s = schedule(s, 5, NOW); // reps 3, interval >= 21 (6 * ease, ease > 2.5)
    expect(s.reps).toBe(3);
    expect(isGraduated(s)).toBe(s.intervalDays >= 21);
  });

  it("isDue compares by UTC calendar day, not exact timestamp", () => {
    const s = { reps: 1, ease: 2.5, intervalDays: 1, due: "2026-07-12T00:00:00.000Z", lapses: 0 };
    expect(isDue(s, new Date("2026-07-12T23:59:59.000Z"))).toBe(true);
    expect(isDue(s, new Date("2026-07-11T23:59:59.000Z"))).toBe(false);
  });
});
