import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { estimateArticleMinutes } from "@/lib/teaching/articleProfiles";
import { fetchArticleContext } from "./enrich";
import { fetchCandidates } from "./provider";
import {
  assembleLongArticle,
  enrichLongArticle,
  generateLongArticlePlan,
  generateLongArticleSection,
  validateLongArticleCore,
  type GeneratedLongSection,
  type GenerationSource,
} from "./generation";

const enabled = process.env.RUN_LIVE_LONG_ARTICLES === "1";
const levels = new Set((process.env.LIVE_LONG_LEVELS ?? "C1,C2").split(","));
const coreOnly = process.env.LIVE_LONG_CORE_ONLY === "1";

async function timed<T>(stage: string, run: () => Promise<T>) {
  const startedAt = Date.now();
  try {
    const value = await run();
    console.info("[live-long-article]", { stage, status: "complete", durationMs: Date.now() - startedAt });
    return value;
  } catch (error) {
    console.info("[live-long-article]", {
      stage,
      status: "failed",
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}

async function generate(level: "C1" | "C2", sourceBase: Omit<GenerationSource, "level" | "tuning">) {
  const startedAt = Date.now();
  const source: GenerationSource = {
    ...sourceBase,
    level,
    tuning: { length: level === "C1" ? 2 : 0, difficulty: 0 },
    correlationId: crypto.randomUUID(),
  };
  const plan = await timed(`${level}:deterministic_plan`, () => generateLongArticlePlan(source));
  const sections: GeneratedLongSection[] = await Promise.all(
    plan.sections.map((_section, index) =>
      timed(`${level}:section_${index + 1}_model+parse`, () =>
        generateLongArticleSection(source, plan, index, 0),
      ),
    ),
  );
  const article = assembleLongArticle(plan, sections);
  const validated = await timed(`${level}:validation`, () => validateLongArticleCore(source, article));
  const coreDurationMs = Date.now() - startedAt;
  console.info("[live-long-article]", {
    stage: `${level}:published_core`,
    status: "complete",
    correlationId: source.correlationId,
    wordCount: validated.wordCount,
    durationMs: coreDurationMs,
  });
  const enrichment = coreOnly
    ? null
    : await timed(`${level}:optional_enrichment`, () => enrichLongArticle(source, article));
  const minutes = estimateArticleMinutes(validated.wordCount);
  console.info("[live-long-article]", {
    stage: `${level}:published_sample`,
    status: "complete",
    correlationId: source.correlationId,
    title: article.title,
    wordCount: validated.wordCount,
    minutes,
    sections: sections.length,
    questions: enrichment?.questions?.length ?? 0,
    durationMs: Date.now() - startedAt,
  });
  return { article, enrichment, wordCount: validated.wordCount, minutes, coreDurationMs };
}

describe.skipIf(!enabled)("live C1/C2 section generation", () => {
  it(
    "retrieves current news and publishes shorter advanced articles in about ten seconds",
    async () => {
      const candidates = await timed("news_retrieval", () => fetchCandidates("technology", "en"));
      expect(candidates.length).toBeGreaterThan(0);
      const candidate = candidates[0];
      const sourceContext = await timed("source_retrieval", () => fetchArticleContext(candidate.link, 1_000));
      const source = {
        title: candidate.title,
        description: candidate.description ?? "",
        sourceContext,
        language: "en",
      };
      if (levels.has("C1")) {
        const c1 = await generate("C1", source);
        expect(c1.minutes).toBeGreaterThanOrEqual(4);
        expect(c1.minutes).toBeLessThanOrEqual(7);
        expect(c1.coreDurationMs).toBeLessThanOrEqual(10_000);
        if (!coreOnly) expect(c1.enrichment?.questions).toHaveLength(5);
      }
      if (levels.has("C2")) {
        const c2 = await generate("C2", source);
        expect(c2.minutes).toBeGreaterThanOrEqual(4);
        expect(c2.minutes).toBeLessThanOrEqual(8);
        expect(c2.coreDurationMs).toBeLessThanOrEqual(10_000);
        if (!coreOnly) expect(c2.enrichment?.questions).toHaveLength(6);
      }
    },
    12 * 60_000,
  );
});
