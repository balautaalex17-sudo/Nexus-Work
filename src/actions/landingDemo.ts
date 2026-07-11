"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { getFeed, getOrLevelArticle, getArticleGlossSource, FEED_VIABLE_MS } from "@/lib/teaching/news/feed";
import { ensureArticleGlosses } from "@/lib/teaching/news/warm";
import { languageName } from "@/lib/teaching/translate";
import {
  warmDisabled,
  consumeWarmBudget,
  demoWarmDailyLimit,
  LANDING_DEMO_BUCKET,
} from "@/lib/teaching/news/warmGuards";
import { LANDING_DEMO_MODEL, DEMO_CONTENT_LANG, CEFR_LEVELS } from "@/lib/landing/demoBank";
import { PRESET_LEVEL, type LiveDemoArticle, type LiveArticleContent } from "@/components/landing/learn-demo/demoData";

// PUBLIC (unauthenticated) actions behind the landing "Learn Showcase" demo.
// They only ever touch the shared leveled_articles bank (no user data), run on
// the cheapest model (LANDING_DEMO_MODEL), and all fresh AI work is triple-
// guarded: bank-first caching (a warm topic/article serves for $0), the
// DISABLE_LEARN_WARM kill switch, and the shared global daily warm budget
// (LEARN_WARM_DAILY_LIMIT) — so an abusive visitor can at worst exhaust the
// same bounded budget the background warmers already live under.

const SEARCH_RESULT_CAP = 8;
const MIN_CACHED_FOR_FREE = 6; // mirrors feed.ts FEED_MIN_CACHED
const SEARCH_COST = 2; // Bing is keyless; one levelHeadlines call + slack
const DEMO_LOCALES = new Set(["en", "ro", "es", "fr"]);

function demoLangKey(locale: string): string {
  return DEMO_LOCALES.has(locale) ? locale : "en";
}

/** Real topic search for the demo feed: bank-first via getFeed (warm topics are
 *  a pure cache read), cold topics charge the shared warm budget and level
 *  headlines on the cheapest model. Returns ok:false when search is unavailable
 *  (kill switch / budget spent / provider failure) — never throws. */
export async function demoSearchAction(
  rawQuery: string,
  rawLevel: string,
): Promise<{ ok: boolean; items: LiveDemoArticle[] }> {
  try {
    const query = String(rawQuery ?? "")
      .replace(/[<>{}[\]\\]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
    if (query.length < 2) return { ok: false, items: [] };
    // Search stays in the same bank partition the demo preloaded from, so warm
    // topics are pure cache hits. The level is client-supplied → validate.
    const level = CEFR_LEVELS.has(rawLevel) ? rawLevel : PRESET_LEVEL;

    // Cost gate: only a COLD topic (thin bank cell) needs AI. getFeed repeats
    // this peek internally, but the budget must be charged before its cold path
    // runs — this action has no authenticated caller to attribute spend to.
    const admin = createAdminClient();
    const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
    const { count } = await admin
      .from("leveled_articles")
      .select("id", { count: "exact", head: true })
      .eq("topic", query.toLowerCase())
      .eq("level", level)
      .eq("body->>language", DEMO_CONTENT_LANG)
      .gte("created_at", since);
    const cold = (count ?? 0) < MIN_CACHED_FOR_FREE;
    if (cold) {
      if (warmDisabled()) return { ok: false, items: [] };
      if (!(await consumeWarmBudget(SEARCH_COST, LANDING_DEMO_BUCKET, demoWarmDailyLimit())))
        return { ok: false, items: [] };
    }

    const articles = await getFeed(query, level, DEMO_CONTENT_LANG, {
      model: LANDING_DEMO_MODEL,
    });
    const topicLabel = query.charAt(0).toUpperCase() + query.slice(1);
    const items: LiveDemoArticle[] = articles.slice(0, SEARCH_RESULT_CAP).map((a) => ({
      id: a.id,
      topicLabel,
      image: a.image,
      headline: a.title,
      source: a.source,
      minutes: a.minutes,
      level,
    }));
    return { ok: true, items };
  } catch (error) {
    console.error("[landing-demo] search failed", error);
    return { ok: false, items: [] };
  }
}

/** Open one banked article for the demo reader: level the body if missing +
 *  gloss for the visitor's locale — both persisted on the shared row, so each
 *  article+language pair costs at most one round EVER, across all visitors.
 *  Returns null when the article can't be served (unknown id, or fresh AI work
 *  needed while the kill switch / budget forbids it). */
export async function demoOpenAction(
  id: string,
  locale: string,
): Promise<LiveArticleContent | null> {
  try {
    if (!/^[a-f0-9]{64}$/.test(id)) return null;
    const langKey = demoLangKey(locale);

    // Peek the shared row first (warmArticles' pattern): fully-warm articles
    // serve for free; charge only the work actually needed.
    const admin = createAdminClient();
    const { data: row } = await admin
      .from("leveled_articles")
      .select("body")
      .eq("id", id)
      .maybeSingle<{ body: { leveled?: unknown; glosses?: Record<string, unknown> } | null }>();
    if (!row) return null;
    const needLevel = !row.body?.leveled;
    const needGloss = !row.body?.glosses?.[langKey];
    const cost = (needLevel ? 1 : 0) + (needGloss ? 1 : 0);

    let allowAi = cost > 0 && !warmDisabled();
    if (allowAi) allowAi = await consumeWarmBudget(cost, LANDING_DEMO_BUCKET, demoWarmDailyLimit());
    if (needLevel && !allowAi) return null; // an unleveled body can't be served without AI

    const article = await getOrLevelArticle(id, LANDING_DEMO_MODEL);
    if (!article) return null;

    let glosses: Record<string, string> = {};
    if (allowAi) {
      glosses = await ensureArticleGlosses(id, langKey, languageName(langKey), LANDING_DEMO_MODEL);
    } else {
      // Budget spent / kill switch: serve whatever the shared cache already has.
      const src = await getArticleGlossSource(id, langKey);
      glosses = src?.cached ?? {};
    }

    return {
      headline: article.title,
      paragraphs: article.paragraphs,
      keyPoints: article.keyPoints,
      glosses,
      image: article.image,
      source: article.source,
      minutes: article.minutes,
      level: article.level,
    };
  } catch (error) {
    console.error("[landing-demo] open failed", error);
    return null;
  }
}
