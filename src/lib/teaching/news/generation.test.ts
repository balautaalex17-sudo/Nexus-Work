import { describe, expect, it, vi } from "vitest";

const { chatJsonMock } = vi.hoisted(() => ({ chatJsonMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/gemini/client", () => ({
  chatJson: chatJsonMock,
  generationModelFor: () => "test-model",
  longArticleModelFor: () => "test-model",
}));

import {
  ARTICLE_GENERATION_VERSION,
  articleCacheKey,
  assembleLongArticle,
  editionDate,
  generateLongArticleSection,
  generateLongArticlePlan,
  newsEditionKey,
  type GeneratedLongSection,
  type LongArticlePlan,
} from "./generation";

describe("durable News identities", () => {
  const base = {
    language: "en",
    level: "C1",
    tuning: { length: 0, difficulty: 0 },
    editionKey: "news-v1:Europe/Bucharest:2026-07-17",
  };

  it("partitions cache by language, level, tuning, edition, and version", () => {
    const key = articleCacheKey(base);
    expect(articleCacheKey({ ...base, language: "fr" })).not.toBe(key);
    expect(articleCacheKey({ ...base, level: "C2" })).not.toBe(key);
    expect(articleCacheKey({ ...base, tuning: { length: 1, difficulty: 0 } })).not.toBe(key);
    expect(articleCacheKey({ ...base, editionKey: "next" })).not.toBe(key);
    expect(articleCacheKey({ ...base, generationVersion: "article-v4" })).not.toBe(key);
    expect(key).toContain(ARTICLE_GENERATION_VERSION);
  });

  it("uses the Bucharest calendar day across UTC midnight boundaries", () => {
    const instant = new Date("2026-01-01T22:30:00.000Z");
    expect(editionDate(instant)).toBe("2026-01-02");
    expect(newsEditionKey(instant)).toContain("2026-01-02");
  });
});

describe("section-based long article assembly", () => {
  it("builds the fast shared plan without a model round trip", async () => {
    const source = {
      title: "A current headline",
      description: "Verified context",
      sourceContext: null,
      language: "en",
      tuning: { length: 2, difficulty: 0 },
    };
    const c1 = await generateLongArticlePlan({ ...source, level: "C1" });
    const c2 = await generateLongArticlePlan({ ...source, level: "C2" });
    expect(c1.sections).toHaveLength(3);
    expect(c2.sections).toHaveLength(4);
    expect(c1.sections.reduce((sum, section) => sum + section.targetWords, 0)).toBe(820);
    expect(c2.sections.reduce((sum, section) => sum + section.targetWords, 0)).toBe(900);
  });

  it("preserves shared-plan order and exposes only the validated core", () => {
    const plan: LongArticlePlan = {
      title: "A shared title",
      thesis: "A shared thesis",
      terminology: ["term: meaning"],
      sections: [
        { heading: "First", purpose: "Open", targetWords: 100, paragraphCount: 2 },
        { heading: "Second", purpose: "Close", targetWords: 100, paragraphCount: 2 },
      ],
    };
    const sections: GeneratedLongSection[] = [
      { heading: "First", paragraphs: ["One.", "Two."], wordCount: 2 },
      { heading: "Second", paragraphs: ["Three.", "Four."], wordCount: 2 },
    ];
    const article = assembleLongArticle(plan, sections);
    expect(article.blocks?.map((block) => block.t)).toEqual(["h2", "p", "p", "h2", "p", "p"]);
    expect(article.paragraphs).toEqual(["One.", "Two.", "Three.", "Four."]);
    expect(article.questions).toEqual([]);
  });

  it("splits a valid single-paragraph model response into the required two paragraphs", async () => {
    chatJsonMock.mockResolvedValueOnce({
      heading: "First",
      paragraphs: ["One two three four five. Six seven eight nine ten."],
    });
    const plan: LongArticlePlan = {
      title: "A shared title",
      thesis: "A shared thesis",
      terminology: [],
      sections: [
        { heading: "First", purpose: "Open", targetWords: 10, paragraphCount: 2 },
      ],
    };

    const section = await generateLongArticleSection(
      {
        title: "A current headline",
        description: "Verified context",
        sourceContext: null,
        level: "C1",
        language: "en",
        tuning: { length: 0, difficulty: 0 },
      },
      plan,
      0,
    );

    expect(section.paragraphs).toEqual([
      "One two three four five.",
      "Six seven eight nine ten.",
    ]);
    expect(section.wordCount).toBe(10);
  });
});
