import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { generationModelFor } from "@/lib/gemini/client";
import {
  ARTICLE_LEVELS,
  articleDeliveryProfile,
  type ArticleLevel,
} from "@/lib/teaching/articleProfiles";
import { validateArticleDraft } from "@/lib/teaching/articleValidation";
import { levelArticleBody, type LeveledBody } from "./leveling";
import {
  assembleLongArticle,
  generateLongArticlePlan,
  generateLongArticleSection,
  validateLongArticleCore,
  type GeneratedLongSection,
  type GenerationSource,
} from "./generation";

const enabled = process.env.RUN_LIVE_ARTICLE_MATRIX === "1";
const selectedLevels = new Set(
  (process.env.ARTICLE_MATRIX_LEVELS ?? ARTICLE_LEVELS.join(",")).split(","),
);
const selectedLanguages = new Set(
  (process.env.ARTICLE_MATRIX_LANGUAGES ?? "en,es,fr,de").split(","),
);
const runs = Math.max(1, Number.parseInt(process.env.ARTICLE_MATRIX_RUNS ?? "1", 10) || 1);
const enforceLimit = process.env.ARTICLE_MATRIX_ENFORCE_LIMIT === "1";
const traceRequests = process.env.ARTICLE_MATRIX_TRACE === "1";
const maximumGenerationMs = Math.max(
  1,
  Number.parseInt(process.env.ARTICLE_MATRIX_MAX_MS ?? "10000", 10) || 10_000,
);

const LANGUAGES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
} as const;

type LanguageCode = keyof typeof LANGUAGES;

const FIXED_SOURCE = {
  title: "Riverton approves a long-term plan to cool its hottest streets",
  description:
    "The city will combine trees, shade, street redesign, and heat monitoring in a five-year programme.",
  context: `The Riverton City Council approved the Cool Corridors 2035 plan by eight votes to three. The five-year programme has a budget of 42 million euros. It aims to plant 18,000 trees, redesign 24 kilometres of streets, add shaded bus stops, and replace dark asphalt in public squares with lighter surfaces.

The plan follows a two-year university study using street sensors and satellite images. During three heatwaves, researchers measured afternoon temperatures up to 6.1 degrees Celsius higher in Eastbank and South Market than near the wooded North Park district. The study said trees were not the only cause. Building density, traffic, wind, and access to air conditioning also mattered.

The first construction phase begins next March around twelve schools, two hospitals, and the central bus interchange. Each corridor will combine trees with drinking-water points, benches, rain gardens, safer crossings, and temporary shade structures. Young trees will not provide full shade for several years.

Funding comes from the city capital budget, a national climate-adaptation fund, and a regional transport grant. Riverton reserved part of its own contribution for watering, pruning, soil replacement, and replacing failed trees during the first seven years.

A 2023 pilot on Harbor Street added trees, rain gardens, pale paving, and a protected cycle lane. Sensors showed lower afternoon surface temperatures and pedestrian counts rose, but local businesses reported mixed effects. Supporters connect the programme to health, transport, flood control, and neighbourhood renewal. Critics question the cost and warn that greener streets could increase rents.

The plan prioritises drought-tolerant native species, captured rainwater, and moisture sensors. Residents will help choose exact locations. The city promises that most early investment will go to districts ranked among the hottest. Progress reports will track trees, shade, temperature, safety, costs, business activity, and resident satisfaction. Researchers warned that one cooler summer would not prove success, so results must be compared over several years.`,
};

function isAdvanced(level: ArticleLevel): level is "C1" | "C2" {
  return level === "C1" || level === "C2";
}

async function generateAdvanced(level: "C1" | "C2", language: LanguageCode) {
  const source: GenerationSource = {
    title: FIXED_SOURCE.title,
    description: FIXED_SOURCE.description,
    sourceContext: FIXED_SOURCE.context,
    level,
    language,
    tuning: { length: 0, difficulty: 0 },
  };
  const plan = await generateLongArticlePlan(source);
  const sections: GeneratedLongSection[] = await Promise.all(
    plan.sections.map((_section, index) => generateLongArticleSection(source, plan, index, 0)),
  );
  const article = assembleLongArticle(plan, sections);
  await validateLongArticleCore(source, article);
  return article;
}

async function generateStandard(level: ArticleLevel, language: LanguageCode) {
  return levelArticleBody(
    { title: FIXED_SOURCE.title, description: FIXED_SOURCE.description },
    level,
    LANGUAGES[language],
    generationModelFor(0),
    {
      sourceContext: FIXED_SOURCE.context,
      correlationId: traceRequests ? `matrix-${language}-${level}-${crypto.randomUUID()}` : undefined,
    },
  );
}

function qualityIssues(article: LeveledBody, level: ArticleLevel, language: LanguageCode) {
  const issues = validateArticleDraft(
    {
      title: article.title,
      paragraphs: article.paragraphs,
      blocks: article.blocks ?? [],
      questions: article.questions ?? [],
    },
    articleDeliveryProfile(level),
    language,
  ).issues;
  return isAdvanced(level) ? issues.filter((issue) => !/question|answer/i.test(issue)) : issues;
}

describe.runIf(enabled)("live article speed matrix", () => {
  it(
    "measures every selected level-language cell serially",
    async () => {
      const failedCells: string[] = [];
      const slowCells: string[] = [];
      for (let run = 1; run <= runs; run += 1) {
        for (const language of Object.keys(LANGUAGES) as LanguageCode[]) {
          if (!selectedLanguages.has(language)) continue;
          for (const level of ARTICLE_LEVELS) {
            if (!selectedLevels.has(level)) continue;
            const startedAt = performance.now();
            let article: LeveledBody | null = null;
            let error: unknown = null;
            try {
              article = isAdvanced(level)
                ? await generateAdvanced(level, language)
                : await generateStandard(level, language);
            } catch (caught) {
              error = caught;
            }
            const generationMs = Math.round(performance.now() - startedAt);
            const issues = article ? qualityIssues(article, level, language) : [];
            const sample = {
              run,
              language,
              level,
              generationMs,
              status: error ? "failed" : "complete",
              wordCount: article?.paragraphs.join(" ").match(/[\p{L}\p{M}]+/gu)?.length ?? 0,
              languageFailures: issues.some((issue) => /language/i.test(issue)) ? 1 : 0,
              cefrFailures: issues.some((issue) => /complexity|CEFR/i.test(issue)) ? 1 : 0,
              structureFailures: issues.filter((issue) => !/language|complexity|CEFR/i.test(issue)).length,
              error: error instanceof Error ? error.message : error ? String(error) : null,
            };
            console.info("ARTICLE_MATRIX_SAMPLE", JSON.stringify(sample));
            const cell = `${language}:${level}:run${run}`;
            if (error || issues.length > 0) failedCells.push(cell);
            if (enforceLimit && generationMs >= maximumGenerationMs) slowCells.push(cell);
          }
        }
      }
      expect(failedCells).toEqual([]);
      expect(slowCells).toEqual([]);
    },
    30 * 60_000,
  );
});
