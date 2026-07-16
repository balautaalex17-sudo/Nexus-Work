import { describe, expect, it, vi } from "vitest";
import { ARTICLE_LEVELS, articleLevelProfile } from "@/lib/teaching/articleProfiles";
import { articleWords, validateArticleDraft } from "@/lib/teaching/articleValidation";

vi.mock("server-only", () => ({}));

const SOURCE_CONTEXT = `
The Riverton City Council approved the Cool Corridors 2035 plan by eight votes to three on Tuesday. The five-year programme has a budget of 42 million euros. It aims to plant 18,000 trees, redesign 24 kilometres of streets, add shaded bus stops, and replace dark asphalt in several public squares with lighter surfaces that absorb less heat.

The plan follows a two-year university study using street sensors and satellite images. During three heatwaves, researchers measured afternoon temperatures up to 6.1 degrees Celsius higher in the Eastbank and South Market neighbourhoods than near the wooded North Park district. Eastbank and South Market have fewer mature trees, more paved land, older apartment buildings, and a larger share of residents over 65. The study did not claim that trees alone caused the difference. Building density, traffic, wind, and access to air conditioning also mattered.

The first construction phase begins next March around twelve schools, two hospitals, and the central bus interchange. Planners selected routes used by many pedestrians and places where people often wait outside. The city says each redesigned corridor will combine trees with drinking-water points, benches, rain gardens, safer crossings, and shade structures. Young trees will not provide full shade for years, so temporary fabric canopies will be installed where immediate protection is needed.

Funding comes from three sources: 18 million euros from the city capital budget, 14 million from a national climate-adaptation fund, and 10 million from a regional transport grant. The transport grant can pay for crossings and bus stops but not long-term tree care. Riverton therefore reserved 6.5 million euros of its own contribution for watering, pruning, soil replacement, and the removal of failed trees during the first seven years.

The parks department tested the approach in Harbor Street in 2023. That pilot added 240 trees, two rain gardens, pale paving, and a protected cycle lane. Sensor readings showed an average afternoon surface-temperature reduction of 2.4 degrees on clear summer days. Pedestrian counts rose by 17 percent, but nearby shop owners reported mixed results. Cafes with outdoor seating gained visitors while two delivery-dependent businesses said the narrower loading area created delays.

Supporters argue that the programme joins public health, transport, flood control, and neighbourhood renewal instead of treating them separately. Hospital director Mara Ionescu told the council that emergency admissions rise during severe heat, especially among older people and patients with heart or lung conditions. School leaders also asked for safer, shaded walking routes after parents reported avoiding hot playgrounds in late afternoon.

Critics questioned both cost and fairness. Councillor Daniel Rees said the city should repair leaking water pipes and poorly insulated housing before spending money on redesigned streets. A tenants' group supported the cooling work but asked for protections against rent increases if greener streets make the selected neighbourhoods more desirable. The approved plan requires annual rent and displacement monitoring, but it does not create new rent controls because the council says that needs separate legislation.

Water use is another point of debate. Riverton has had summer restrictions in two of the past five years. The plan prioritises drought-tolerant native species, underground water bags, captured rainwater, and moisture sensors that prevent unnecessary irrigation. No single species may account for more than ten percent of the trees, reducing the risk that one disease destroys much of the canopy. Even so, officials estimate that ten to fifteen percent of young trees may fail and need replacement.

Residents will help choose exact locations through workshops and an online map. Utility companies must check underground cables and pipes before planting. Some narrow streets cannot support large trees, so designers may use climbing plants, awnings, or smaller species. The city promises that at least sixty percent of investment in the first three years will go to districts ranked in the hottest third of the university study.

Progress will be published every six months. Measures include trees planted and surviving, shade coverage, surface and air temperature, pedestrian injuries, bus-stop use, maintenance cost, local business activity, and resident satisfaction. The university team warned that weather varies from year to year, so a single cooler summer would not prove success. It recommends comparing redesigned corridors with similar untreated streets over several years.

Construction will cause disruption and the full environmental effect will take time. The central question is whether Riverton can maintain the programme after the political attention moves elsewhere. The council's decision supplies money and targets, but implementation will depend on careful design, reliable maintenance, public trust, and honest reporting of failures as well as successes.
`.trim();

const runLive = process.env.RUN_LIVE_ARTICLE_SAMPLES === "1";
const selectedLevels = process.env.LIVE_SAMPLE_LEVELS
  ? ARTICLE_LEVELS.filter((level) => process.env.LIVE_SAMPLE_LEVELS?.split(",").includes(level))
  : [...ARTICLE_LEVELS];
const selectedLanguages = process.env.LIVE_SAMPLE_LANGUAGES?.split(",") ?? ["es", "fr", "de"];

describe.runIf(runLive)("live CEFR article progression", () => {
  it(
    "generates one topic from A1 through C2 with progressive length and complexity",
    async () => {
      const { levelArticleBody } = await import("./leveling");
      const summaries: Array<Record<string, string | number>> = [];

      for (const level of selectedLevels) {
        const profile = articleLevelProfile(level);
        const article = await levelArticleBody(
          {
            title: "Riverton approves a long-term plan to cool its hottest streets",
            description: "The city will combine trees, shade, street redesign, and heat monitoring.",
          },
          level,
          "English",
          undefined,
          { sourceContext: SOURCE_CONTEXT },
        );
        const validation = validateArticleDraft(
          {
            title: article.title,
            paragraphs: article.paragraphs,
            blocks: article.blocks ?? [],
            questions: article.questions ?? [],
          },
          profile,
          "en",
        );
        expect(validation.issues).toEqual([]);
        summaries.push({
          level,
          words: validation.wordCount,
          averageSentenceWords: Number(validation.averageSentenceWords.toFixed(1)),
          headings: article.blocks?.filter((block) => block.t === "h2").length ?? 0,
          questions: article.questions?.length ?? 0,
        });
      }

      for (let index = 1; index < summaries.length; index += 1) {
        expect(Number(summaries[index].words)).toBeGreaterThan(Number(summaries[index - 1].words));
      }
      if (summaries.length > 1) {
        expect(Number(summaries.at(-1)?.averageSentenceWords)).toBeGreaterThan(
          Number(summaries[0].averageSentenceWords),
        );
      }
      console.info("CEFR_SAMPLE_SUMMARY", JSON.stringify(summaries));
    },
    900_000,
  );

  it(
    "validates requested language and level in Spanish, French, and German",
    async () => {
      const { levelArticleBody } = await import("./leveling");
      const cases = [
        { code: "es", name: "Spanish", level: "B1" },
        { code: "fr", name: "French", level: "B2" },
        { code: "de", name: "German", level: "A2" },
      ] as const;
      const summaries: Array<Record<string, string | number>> = [];

      for (const sample of cases.filter((item) => selectedLanguages.includes(item.code))) {
        const profile = articleLevelProfile(sample.level);
        const article = await levelArticleBody(
          {
            title: "Riverton approves a long-term plan to cool its hottest streets",
            description: "The city will combine trees, shade, street redesign, and heat monitoring.",
          },
          sample.level,
          sample.name,
          undefined,
          { sourceContext: SOURCE_CONTEXT },
        );
        const validation = validateArticleDraft(
          {
            title: article.title,
            paragraphs: article.paragraphs,
            blocks: article.blocks ?? [],
            questions: article.questions ?? [],
          },
          profile,
          sample.code,
        );
        expect(validation.issues).toEqual([]);
        const summary = {
          language: sample.code,
          level: sample.level,
          words: articleWords(article.paragraphs.join(" ")).length,
        };
        summaries.push(summary);
        console.info("LANGUAGE_SAMPLE", JSON.stringify(summary));
      }
      console.info("LANGUAGE_SAMPLE_SUMMARY", JSON.stringify(summaries));
    },
    900_000,
  );
});
