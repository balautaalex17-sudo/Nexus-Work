import { describe, expect, it } from "vitest";
import {
  ARTICLE_LEVELS,
  applyArticleFeedback,
  articleGenerationKey,
  articleLevelProfile,
  levelForLanguage,
  preserveLegacyLanguageLevel,
  tuningForLanguage,
} from "./articleProfiles";

describe("article level profiles", () => {
  it("uses the requested default bands and grows strictly from A1 to C2", () => {
    const expected = [
      [200, 350],
      [350, 550],
      [550, 800],
      [800, 1200],
      [1200, 1700],
      [1600, 2200],
    ];
    const profiles = ARTICLE_LEVELS.map((level) => articleLevelProfile(level));
    expect(profiles.map(({ minWords, maxWords }) => [minWords, maxWords])).toEqual(expected);
    for (let index = 1; index < profiles.length; index += 1) {
      expect(profiles[index].targetWords).toBeGreaterThan(profiles[index - 1].targetWords);
      expect(profiles[index].minParagraphs).toBeGreaterThanOrEqual(profiles[index - 1].minParagraphs);
      expect(profiles[index].questionCount).toBeGreaterThanOrEqual(profiles[index - 1].questionCount);
    }
  });

  it("keeps length and difficulty feedback independent", () => {
    const base = articleLevelProfile("B2");
    const longerTuning = applyArticleFeedback(base.tuning, "too_short");
    const harderTuning = applyArticleFeedback(base.tuning, "too_easy");
    const longer = articleLevelProfile("B2", longerTuning);
    const harder = articleLevelProfile("B2", harderTuning);

    expect(longer.minWords).toBeGreaterThan(base.minWords);
    expect(longer.tuning.difficulty).toBe(0);
    expect(harder.minWords).toBe(base.minWords);
    expect(harder.maxWords).toBe(base.maxWords);
    expect(harder.tuning.difficulty).toBe(1);
  });

  it("handles conflicting feedback gradually and within bounds", () => {
    const longer = applyArticleFeedback({ length: 0, difficulty: 0 }, "too_short");
    expect(applyArticleFeedback(longer, "too_long")).toEqual({ length: 0, difficulty: 0 });
    const harder = applyArticleFeedback({ length: 0, difficulty: 0 }, "too_easy");
    expect(applyArticleFeedback(harder, "too_difficult")).toEqual({ length: 0, difficulty: 0 });
    let bounded = { length: 0, difficulty: 0 };
    for (let index = 0; index < 10; index += 1) bounded = applyArticleFeedback(bounded, "too_short");
    expect(bounded.length).toBe(2);
  });

  it("resolves levels and tuning per target language with a legacy fallback", () => {
    const levels = { en: "C1", es: "A2" };
    const tuning = { en: { length: 1 }, es: { difficulty: -1 } };
    expect(levelForLanguage("en", levels, "B1")).toBe("C1");
    expect(levelForLanguage("es", levels, "B1")).toBe("A2");
    expect(levelForLanguage("fr", levels, "B1")).toBe("B1");
    expect(levelForLanguage("de", null, null)).toBe("B1");
    expect(tuningForLanguage("en", tuning)).toEqual({ length: 1, difficulty: 0 });
    expect(tuningForLanguage("es", tuning)).toEqual({ length: 0, difficulty: -1 });
  });

  it("preserves an existing user's global level when they first switch languages", () => {
    expect(preserveLegacyLanguageLevel("de", { en: "B1" }, "B2")).toEqual({
      en: "B1",
      de: "B2",
    });
    expect(preserveLegacyLanguageLevel("de", { de: "C1" }, "B2")).toEqual({ de: "C1" });
  });

  it("partitions generation keys by language, level, and both feedback axes", () => {
    const keys = new Set([
      articleGenerationKey("en", "B1"),
      articleGenerationKey("es", "B1"),
      articleGenerationKey("en", "B2"),
      articleGenerationKey("en", "B1", { length: 1, difficulty: 0 }),
      articleGenerationKey("en", "B1", { length: 0, difficulty: 1 }),
    ]);
    expect(keys.size).toBe(5);
  });
});
