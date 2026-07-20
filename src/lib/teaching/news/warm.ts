import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  getOrLevelArticle,
  getArticleGlossSource,
  saveArticleGlosses,
  getFeed,
  FEED_MIN_CACHED,
  FEED_REFRESH_COST,
  FEED_VIABLE_MS,
} from "@/lib/teaching/news/feed";
import { translateWords, languageName } from "@/lib/teaching/translate";
import { extractAllWords, firstSentenceByWord } from "@/lib/teaching/words";
import { warmDisabled, acquireWarmLock, consumeWarmBudget } from "@/lib/teaching/news/warmGuards";
import {
  articleGenerationKey,
  normalizeArticleTuning,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";

// Background pre-warm job (Instant Learn spec §3-4). Runs inside next/server
// after() — post-response — so it must NEVER throw and never affects what the
// learner sees. Warming an article = level its body if missing (shared row,
// benefits every user) + pre-gloss for the triggering user's L1 (shared with
// every same-L1 learner). The on-open lazy paths remain the unchanged fallback.

/** Pre-gloss cap — includes function words (extractAllWords); sized above the
 *  content-word harvest cap (see actions/teaching.ts rationale). */
export const MAX_PREGLOSS_WORDS = 240;

const WARM_ARTICLE_LOCK_TTL = 120; // seconds; a level+gloss round is ~5-15s

/**
 * Gloss core used by warmArticles: translate the article's not-yet-cached
 * words into one L1 and persist the merged map on the shared row. Returns the
 * full gloss map. Same pipeline as glossArticleAction's inline block — both
 * converge on the shared body.glosses[langKey] cache.
 */
export async function ensureArticleGlosses(
  articleId: string,
  langKey: string,
  toLangName: string,
  model?: string,
): Promise<Record<string, string>> {
  const src = await getArticleGlossSource(articleId, langKey);
  if (!src) return {};
  const articleText = src.paragraphs.join("\n");
  const words = extractAllWords(articleText).slice(0, MAX_PREGLOSS_WORDS);
  const missing = words.filter((w) => !(w in src.cached));
  if (missing.length === 0) return src.cached;
  const fresh = await translateWords(
    missing,
    src.sourceLangName,
    toLangName,
    model,
    firstSentenceByWord(articleText),
  );
  if (Object.keys(fresh).length === 0) return src.cached;
  const merged = { ...src.cached, ...fresh };
  await saveArticleGlosses(articleId, langKey, merged);
  return merged;
}

/**
 * Warm a batch of articles for one learner's L1: body first (getOrLevelArticle
 * levels + caches if missing), then glosses. Sequential — after() has time and
 * sequential keeps provider pressure low. Per-article lock so concurrent users
 * triggering the same article don't double-spend. Best-effort throughout.
 */
export async function warmArticles(
  articleIds: string[],
  l1LangCode: string | null,
): Promise<void> {
  if (warmDisabled() || articleIds.length === 0) return;
  const langKey = l1LangCode ?? "en";
  const toLang = languageName(l1LangCode);

  const admin = createAdminClient();
  for (const id of articleIds) {
    try {
      // Peek the shared row FIRST (one cheap read, no AI): a fully-warmed
      // article (leveled body + this L1's gloss map present) costs nothing —
      // popular already-warm articles must not drain the daily budget on
      // no-ops. The gloss-map presence check is coarse (it may not cover every
      // word), but the on-open gloss action tops up any stragglers lazily.
      const { data: row } = await admin
        .from("leveled_articles")
        .select("body")
        .eq("id", id)
        .maybeSingle<{ body: { leveled?: unknown; glosses?: Record<string, unknown> } | null }>();
      if (!row) continue;
      const needLevel = !row.body?.leveled;
      const needGloss = !row.body?.glosses?.[langKey];
      if (!needLevel && !needGloss) continue;

      const locked = await acquireWarmLock(`article:${id}:${langKey}`, WARM_ARTICLE_LOCK_TTL);
      if (!locked) continue;
      // Charge only the work actually needed. On denial the just-taken lock
      // self-expires (120s) — an acceptable bound; budget denial means warming
      // is done for the day anyway.
      const cost = (needLevel ? 1 : 0) + (needGloss ? 1 : 0);
      if (!(await consumeWarmBudget(cost))) return;

      // Level the body if missing (no-op read when already leveled). Throws
      // LEVEL_FAILED on a transient AI failure — absorbed below, article stays lazy.
      await getOrLevelArticle(id);
      // Pre-gloss for this L1 (no-op when the cache already covers the words).
      await ensureArticleGlosses(id, langKey, toLang);
    } catch (error) {
      console.error("[warm] warmArticles failed for", id, error);
    }
  }
}

// Peek throttle for prewarmLearnLanguage: the alt-language hook fires on every
// feed load, so remember (per instance) which cells were checked recently and
// skip the count query for them. Purely an over-querying bound — a cold cell
// is still warmed the first time any instance sees it.
const PREWARM_PEEK_TTL_MS = 10 * 60 * 1000;
const prewarmPeekAt = new Map<string, number>();

/**
 * Bank a content language's feed cell(s) so a language switch serves from the
 * bank (~100ms) instead of the cold Bing+AI pipeline (~10s). Peek-before-charge:
 * an already-viable cell costs nothing. When `l1` is provided (the switch hook
 * resolves it in-request), also warm the first article's body + glosses so the
 * first open after the switch is instant. Best-effort throughout — runs inside
 * after() and must never throw.
 */
export async function prewarmLearnLanguage(
  language: string,
  topics: string[],
  level: string,
  l1: string | null = null,
  tuning?: ArticleTuning,
): Promise<void> {
  if (warmDisabled()) return;
  const admin = createAdminClient();
  const normalizedTuning = normalizeArticleTuning(tuning);
  const profileKey = articleGenerationKey(language, level, normalizedTuning);
  const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
  for (const rawTopic of topics.slice(0, 3)) {
    const topic = rawTopic?.trim();
    if (!topic) continue;
    const topicNorm = topic.toLowerCase();
    const cellKey = `${topicNorm}:${profileKey}`;
    try {
      const lastPeek = prewarmPeekAt.get(cellKey);
      if (lastPeek && Date.now() - lastPeek < PREWARM_PEEK_TTL_MS) continue;
      // Bounded map: this is a per-instance throttle, not a durable cache — clear
      // it wholesale past 500 entries rather than tracking per-key recency.
      if (prewarmPeekAt.size > 500) prewarmPeekAt.clear();
      prewarmPeekAt.set(cellKey, Date.now());

      const { count } = await admin
        .from("leveled_articles")
        .select("id", { count: "exact", head: true })
        .eq("topic", topicNorm)
        .eq("level", level)
        .eq("body->>language", language)
        .eq("body->>profile_key", profileKey)
        .gte("created_at", since);
      if ((count ?? 0) >= FEED_MIN_CACHED) continue;

      // Same lock key family as feed.ts's scheduleFeedRefresh -> the staleness
      // top-up and this prewarm can never double-spend on one cell.
      if (!(await acquireWarmLock(`feed:${topicNorm}:${profileKey}`))) continue;
      if (!(await consumeWarmBudget(FEED_REFRESH_COST))) return;

      const feed = await getFeed(topic, level, language, { tuning: normalizedTuning });
      if (l1 !== null && feed.length > 0) await warmArticles([feed[0].id], l1);
    } catch (error) {
      console.error("[warm] prewarmLearnLanguage failed", language, topic, error);
    }
  }
}
