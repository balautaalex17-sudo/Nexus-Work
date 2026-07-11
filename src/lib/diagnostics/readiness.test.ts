import { describe, expect, it } from "vitest";
import { bandForAccuracy, overallReadiness, skillAccuracy, skillBandLabel } from "./readiness";

describe("skillAccuracy", () => {
  it("rounds score/max to a whole percent, 0 when max is 0", () => {
    expect(skillAccuracy(3, 4)).toBe(75);
    expect(skillAccuracy(1, 3)).toBe(33);
    expect(skillAccuracy(0, 0)).toBe(0);
  });
});

describe("bandForAccuracy", () => {
  it("labels a CEFR exam with the tier word + target descriptor", () => {
    const label = bandForAccuracy("FCE", 80);
    expect(label.startsWith("Strong")).toBe(true);
  });

  it("labels an IELTS exam with an estimated band, not a CEFR descriptor", () => {
    const label = bandForAccuracy("IELTS_A", 80);
    expect(label).toMatch(/Band \d\.\d/);
  });

  it("labels a TOEFL exam with an estimated /30 section score", () => {
    const label = bandForAccuracy("TOEFL", 80);
    expect(label).toMatch(/~\d+\/30/);
  });
});

describe("skillBandLabel", () => {
  it("for IELTS writing/speaking, derives the band directly from the stored accuracy (no double relabel)", () => {
    // A stored band of 6.5/9 => accuracyPct = 6.5/9*100 ≈ 72.2, which should
    // round-trip back to ~Band 6.5, not the raw-%-to-band relabel (which would
    // read ~72% as Band 7.0 on the reading table and inflate the shown band).
    const accuracyPct = (6.5 / 9) * 100;
    expect(skillBandLabel("IELTS_A", "writing", accuracyPct)).toBe("Band 6.5");
  });

  it("for IELTS reading, falls through to the raw-%-to-band relabel", () => {
    expect(skillBandLabel("IELTS_A", "reading", 80)).toMatch(/Band \d\.\d/);
  });

  it("for CEFR exams, any skill falls through to bandForAccuracy unchanged", () => {
    expect(skillBandLabel("FCE", "writing", 80)).toBe(bandForAccuracy("FCE", 80));
  });
});

describe("overallReadiness", () => {
  it("renormalizes weights over only the attempted skills (an untested skill doesn't drag to 0)", () => {
    const onlyReading = overallReadiness("FCE", [
      { skill: "reading", accuracyPct: 80, attempts: 3 },
      { skill: "writing", accuracyPct: 0, attempts: 0 },
    ]);
    expect(onlyReading).toBe(80);
  });

  it("returns 0 when nothing has been attempted", () => {
    expect(overallReadiness("FCE", [{ skill: "reading", accuracyPct: 80, attempts: 0 }])).toBe(0);
  });

  it("weights multiple attempted skills proportionally", () => {
    const mixed = overallReadiness("FCE", [
      { skill: "reading", accuracyPct: 100, attempts: 1 },
      { skill: "writing", accuracyPct: 0, attempts: 1 },
    ]);
    // With equal renormalized weight, the average sits strictly between 0 and 100.
    expect(mixed).toBeGreaterThan(0);
    expect(mixed).toBeLessThan(100);
  });
});
