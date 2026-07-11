import { describe, expect, it } from "vitest";
import { ieltsBandForPercent, roundToHalfBand } from "./ieltsBands";
import { toeflSectionForPercent } from "./toeflScores";

describe("ieltsBandForPercent", () => {
  it("is monotonic non-decreasing as pct rises", () => {
    let prev = ieltsBandForPercent(0);
    for (let pct = 5; pct <= 100; pct += 5) {
      const band = ieltsBandForPercent(pct);
      expect(band).toBeGreaterThanOrEqual(prev);
      prev = band;
    }
  });

  it("clamps to [3.5, 9.0]", () => {
    expect(ieltsBandForPercent(-50)).toBe(3.5);
    expect(ieltsBandForPercent(0)).toBe(3.5);
    expect(ieltsBandForPercent(100)).toBe(9.0);
    expect(ieltsBandForPercent(150)).toBe(9.0);
  });

  it("hits the documented boundary examples", () => {
    expect(ieltsBandForPercent(97.5)).toBe(9.0);
    expect(ieltsBandForPercent(75)).toBe(7.0);
    expect(ieltsBandForPercent(37.5)).toBe(5.0);
  });
});

describe("roundToHalfBand", () => {
  it("rounds to the nearest 0.5 and clamps to [0, 9]", () => {
    expect(roundToHalfBand(6.24)).toBe(6.0);
    expect(roundToHalfBand(6.26)).toBe(6.5);
    expect(roundToHalfBand(-2)).toBe(0);
    expect(roundToHalfBand(12)).toBe(9);
  });
});

describe("toeflSectionForPercent", () => {
  it("is monotonic non-decreasing and bounded to [0, 30]", () => {
    let prev = toeflSectionForPercent(0);
    expect(prev).toBeGreaterThanOrEqual(0);
    for (let pct = 5; pct <= 100; pct += 5) {
      const section = toeflSectionForPercent(pct);
      expect(section).toBeGreaterThanOrEqual(prev);
      expect(section).toBeLessThanOrEqual(30);
      prev = section;
    }
    expect(toeflSectionForPercent(100)).toBe(30);
  });
});
