import "server-only";

import crypto from "crypto";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { warmDisabled, acquireWarmLock, consumeWarmBudget } from "@/lib/teaching/news/warmGuards";
import type { FeedArticle, ReadableArticle, WordEntry } from "@/lib/teaching/feedTypes";
import type { DerivedTopic } from "@/lib/teaching/forYouTopics";
import { runWithConcurrency } from "@/lib/concurrency";
import { fetchCandidates, type RawNewsItem } from "./provider";
import { enrichArticle } from "./enrich";
import { fetchArticleContext } from "./enrich";
import { cacheNewsImage } from "./imageCache";
import { levelArticleBody, levelHeadlines, type LeveledBody } from "./leveling";
import { rankAndSelect } from "./rank";
import { learnLangName } from "@/lib/teaching/language";
import {
  articleDeliveryProfile,
  articleGenerationKey,
  estimateArticleMinutes,
  normalizeArticleTuning,
  type ArticleTuning,
} from "@/lib/teaching/articleProfiles";
import { ARTICLE_GENERATION_VERSION } from "./generation";
import { runInteractiveFeedGeneration } from "./interactiveGeneration";
import { articleGlossText } from "@/lib/teaching/words";

// The feed orchestrator. A topic's leveled feed is generated once and reused for
// an hour (across all learners at that level). Headlines are leveled at feed
// time (one batched call); the article BODY is leveled on demand when opened
// (cached forever). Uses the admin client because leveled_articles is a shared
// cache written by the service role (RLS allows authenticated reads only).

const FEED_TTL_MS = 60 * 60 * 1000; // freshness mark: past this, serve + background top-up (no longer a serve gate)
/** Article-bank viability (Instant Learn spec §1): banked rows are feed-servable
 *  this long. Matches RECENT_WINDOW_MS so feeds and rails agree on "current". */
export const FEED_VIABLE_MS = 3 * 24 * 60 * 60 * 1000;
export const FEED_REFRESH_LOCK_TTL = 180; // seconds; one background top-up per topic cell
export const FEED_REFRESH_COST = 3; // expandQueries + levelHeadlines ≈ 2-3 AI calls
export const FEED_MIN_CACHED = 6; // a "warm" feed needs at least this many recent rows
const FEED_LIMIT = 14; // portal depth: hero + rail + top picks + latest list
const ENRICH_CONCURRENCY = 18; // ≥ candidate pool → a single best-effort enrich wave
// Partition window for most-read / related / neighbors: wider than the 1h feed
// TTL so those rails stay populated between fresh fetches, bounded so they never
// surface stale news.
const RECENT_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

function readMinutes(level: string, tuning?: ArticleTuning): number {
  return estimateArticleMinutes(articleDeliveryProfile(level, tuning).targetWords);
}

function articleId(
  topicNorm: string,
  profileKey: string,
  language: string,
  url: string,
  editionKey: string | null = null,
): string {
  return crypto
    .createHash("sha256")
    .update(`${editionKey ?? "legacy"}|${ARTICLE_GENERATION_VERSION}|${topicNorm}|${profileKey}|${language}|${url}`)
    .digest("hex");
}

interface ArticleBody {
  raw_title?: string;
  raw_description?: string;
  leveled?: LeveledBody | null;
  // The CONTENT language the article is written in (en/es/fr). Drives body leveling
  // and the gloss source language. Absent on old (English) rows → treated as "en".
  language?: string;
  // Versioned generation identity. It prevents reuse across incompatible
  // level, length-feedback, and difficulty-feedback settings.
  profile_key?: string;
  length_adjustment?: number;
  difficulty_adjustment?: number;
  // RSS <pubDate> as ISO (from the provider), or null/absent when unknown.
  published_at?: string | null;
  // Per-L1 pre-glossed word maps, keyed by language code (e.g. "ro" -> { word -> gloss }).
  // Shared across all learners with the same native language (U5).
  glosses?: Record<string, Record<string, string>>;
  // Per-L1 cached word ENTRIES (second-tap sense+POS+example), keyed by language
  // code then by wordEntryKey ("word#sentenceHash"). Shared across learners (F1).
  entries?: Record<string, Record<string, WordEntry>>;
}

interface ArticleRow {
  id: string;
  topic: string;
  level: string;
  title: string;
  source_name: string | null;
  source_url: string | null;
  image_url: string | null;
  body: ArticleBody;
}

function readableArticle(data: ArticleRow, leveled: LeveledBody): ReadableArticle {
  const body = data.body ?? {};
  const paragraphs = leveled.paragraphs ?? [];
  const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  const tuning = normalizeArticleTuning({
    length: body.length_adjustment,
    difficulty: body.difficulty_adjustment,
  });
  const minutes = words > 0 ? Math.min(20, Math.max(1, Math.round(words / 170))) : readMinutes(data.level, tuning);
  return {
    title: leveled.title || data.title,
    source: data.source_name ?? "News",
    sourceUrl: data.source_url ?? null,
    topic: data.topic,
    language: body.language ?? "en",
    level: data.level,
    minutes,
    image: data.image_url,
    publishedAt: body.published_at ?? null,
    paragraphs,
    blocks: leveled.blocks ?? null,
    keyPoints: leveled.keyPoints ?? [],
    tags: leveled.tags ?? [],
    profileKey: body.profile_key ?? null,
    questions: leveled.questions ?? [],
  };
}

/** Database-only reader lookup. It never fetches news or calls a model. */
export async function getStoredArticle(id: string): Promise<ReadableArticle | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("leveled_articles")
    .select("id, topic, level, title, source_name, source_url, image_url, body")
    .eq("id", id)
    .maybeSingle<ArticleRow>();
  if (error) throw error;
  const leveled = data?.body?.leveled;
  return data && leveled ? readableArticle(data, leveled) : null;
}

/** Refresh options (A3): `force` skips the warm-cache early return; `excludeIds`
 *  drops already-shown stories so a re-fetch actually varies the set. `model`
 *  overrides the leveling model for THIS call only (the landing demo passes its
 *  cheapest model; absent = the pipeline default, unchanged for real users). */
export interface FeedOpts {
  force?: boolean;
  excludeIds?: string[];
  model?: string;
  tuning?: ArticleTuning;
}

export async function getFeed(
  topic: string,
  level: string,
  language: string,
  opts?: FeedOpts,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const topicNorm = topic.toLowerCase().trim();
  const tuning = normalizeArticleTuning(opts?.tuning);
  const profileKey = articleGenerationKey(language, level, tuning);
  const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
  const exclude = new Set(opts?.excludeIds ?? []);

  // Prefer the newest atomically-published daily edition. Rows for an edition
  // still being built are never served, so yesterday remains the safe fallback.
  const { data: edition } = await admin
    .from("news_editions")
    .select("edition_key")
    .eq("status", "published")
    .order("edition_date", { ascending: false })
    .limit(1)
    .maybeSingle<{ edition_key: string }>();
  if (edition?.edition_key) {
    const { data: editionRows } = await admin
      .from("leveled_articles")
      .select("id, title, source_name, image_url, source_url, level, created_at, published_at:body->>published_at")
      .eq("edition_key", edition.edition_key)
      .eq("topic", topicNorm)
      .eq("level", level)
      .eq("content_language", language)
      .eq("profile_key", profileKey)
      .order("created_at", { ascending: false })
      .limit(FEED_LIMIT);
    const visible = (editionRows ?? []).filter((row) => !exclude.has(row.id));
    if (visible.length > 0) {
      return visible.map((row, index) =>
        toFeedArticle(row.id, row.title, row.source_name, row.image_url, row.source_url, level, index, row.published_at, tuning),
      );
    }
  }

  // Bank-first (Instant Learn spec §1-2): serve any VIABLE banked rows
  // immediately — the 3-day window, not the old 1h TTL. The 1h mark now only
  // decides whether a silent background top-up runs. A forced refresh (the
  // user's refresh button) still skips the cache and blocks, preserving its
  // "visibly new stories" contract. The topic column stays clean (For-you
  // derivation reads it); language partitions via the body JSONB (no
  // migration). Old English rows have no body.language → they don't match
  // "en" and re-level once.
  if (!opts?.force) {
    const { data: cached } = await admin
      .from("leveled_articles")
      .select(
        "id, title, source_name, image_url, source_url, level, created_at, published_at:body->>published_at",
      )
      .eq("topic", topicNorm)
      .eq("level", level)
      .eq("body->>language", language)
      .eq("body->>profile_key", profileKey)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(FEED_LIMIT);

    if (cached && cached.length >= FEED_MIN_CACHED) {
      const newest = Date.parse(cached[0].created_at);
      if (Number.isFinite(newest) && Date.now() - newest > FEED_TTL_MS) {
        // Exclude the currently-banked ids so the top-up genuinely VARIES the
        // bank (re-upserting the same stories would only bump created_at).
        scheduleFeedRefresh(topic, level, language, cached.map((r) => r.id), tuning);
      }
      return cached.map((r, i) =>
        toFeedArticle(r.id, r.title, r.source_name, r.image_url, r.source_url, level, i, r.published_at, tuning),
      );
    }
  }

  // No external request or AI call may block a page response. Return any older
  // published/banked rows and let a bounded post-response top-up do the work.
  const { data: fallback } = await admin
    .from("leveled_articles")
    .select("id, title, source_name, image_url, source_url, level, created_at, published_at:body->>published_at")
    .eq("topic", topicNorm)
    .eq("level", level)
    .eq("body->>language", language)
    .eq("body->>profile_key", profileKey)
    .order("created_at", { ascending: false })
    .limit(FEED_LIMIT * 2);
  scheduleFeedRefresh(topic, level, language, [...exclude], tuning);
  return (fallback ?? [])
    .filter((row) => !exclude.has(row.id))
    .slice(0, FEED_LIMIT)
    .map((row, index) =>
      toFeedArticle(row.id, row.title, row.source_name, row.image_url, row.source_url, level, index, row.published_at, tuning),
    );
}

/** Background top-up: re-run the cold pipeline post-response. Budget + lock +
 *  kill-switch guarded; best-effort (a failure just leaves the stale-but-viable
 *  feed serving until the next trigger). Only called from request scope. */
function scheduleFeedRefresh(
  topic: string,
  level: string,
  language: string,
  excludeIds: string[],
  tuning: ArticleTuning,
): void {
  if (warmDisabled()) return;
  after(async () => {
    try {
      const profileKey = articleGenerationKey(language, level, tuning);
      const key = `feed:${topic.toLowerCase().trim()}:${profileKey}`;
      // Check spend before taking the shared lock. When the optional warm
      // budget is exhausted, holding the lock would block the learner-initiated
      // cold path below for the full three-minute TTL without doing any work.
      if (!(await consumeWarmBudget(FEED_REFRESH_COST))) return;
      if (!(await acquireWarmLock(key, FEED_REFRESH_LOCK_TTL))) return;
      await fetchAndStoreFeed(topic, level, language, new Set(excludeIds), undefined, tuning);
    } catch (error) {
      console.error("[warm] feed refresh failed", topic, error);
    }
  });
}

/**
 * Reliable cold path for a real learner request. The caller applies the
 * existing per-user AI quota before reaching this function, so interactive
 * generation cannot be starved by the separate speculative-warm budget.
 */
export function scheduleInteractiveFeedGeneration(
  topic: string,
  level: string,
  language: string,
  tuningInput?: ArticleTuning,
): void {
  if (warmDisabled()) return;
  const tuning = normalizeArticleTuning(tuningInput);
  after(async () => {
    try {
      const profileKey = articleGenerationKey(language, level, tuning);
      const key = `feed:${topic.toLowerCase().trim()}:${profileKey}`;
      if (!(await acquireWarmLock(key, FEED_REFRESH_LOCK_TTL))) return;
      const generated = await runInteractiveFeedGeneration(() =>
        fetchAndStoreFeed(topic, level, language, new Set(), undefined, tuning),
      );
      if (generated.length === 0) {
        console.warn("[feed] interactive generation returned no stories", topic);
      }
    } catch (error) {
      console.error("[feed] interactive generation failed", topic, error);
    }
  });
}

// Cold / stale / forced path: fetch the candidate pool (fast — no publisher
// fetch), then level headlines and enrich photos IN PARALLEL (independent:
// leveling needs only the title + Bing's description seed; enrich UPGRADES
// image/summary/source). Merge with the Bing-provided floor, drop
// already-shown stories, rank interest-first, proxy images for the chosen
// stories, and store. Shared by the blocking cold serve and the background
// top-up above.
export async function fetchAndStoreFeed(
  topic: string,
  level: string,
  language: string,
  exclude: Set<string>,
  model?: string,
  tuningInput?: ArticleTuning,
  editionKey: string | null = null,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const topicNorm = topic.toLowerCase().trim();
  const langName = learnLangName(language);
  const tuning = normalizeArticleTuning(tuningInput);
  const profileKey = articleGenerationKey(language, level, tuning);

  const pool = await fetchCandidates(topic, language);
  if (pool.length === 0) return [];

  const preItems: RawNewsItem[] = pool.map((c) => ({
    title: c.title,
    description: c.description ?? "",
    source: c.sourceName ?? "News",
    url: c.link,
    imageUrl: c.thumb,
    publishedAt: c.pubDate,
  }));
  const [leveled, enriched] = await Promise.all([
    levelHeadlines(preItems, level, langName, model, tuning),
    runWithConcurrency(pool, ENRICH_CONCURRENCY, (c) => enrichArticle(c.link)),
  ]);

  // Merge: enrich UPGRADES; the Bing-provided values are the guaranteed floor so a
  // bot-blocked/slow enrich never costs the card its photo, source, or seed.
  const merged = pool.map((c, i) => {
    const e = enriched[i];
    return {
      item: {
        title: c.title,
        description: e.summary ?? c.description ?? "",
        source: e.host ?? c.sourceName ?? "News",
        url: e.finalUrl ?? c.link,
        imageUrl: e.imageUrl ?? c.thumb ?? null,
        publishedAt: c.pubDate,
      } as RawNewsItem,
      headline: leveled[i]?.headline ?? c.title,
      interest: leveled[i]?.interest ?? 0.5,
    };
  });

  // Drop already-shown stories (a forced refresh varies the set). The id basis is
  // the final (merged) url — same as before, so client excludeIds still match.
  const kept =
    exclude.size > 0
      ? merged.filter((m) => !exclude.has(articleId(topicNorm, profileKey, language, m.item.url, editionKey)))
      : merged;
  if (kept.length === 0) return [];

  const chosen = rankAndSelect(
    kept.map((m) => ({
      hasPhoto: Boolean(m.item.imageUrl),
      hasSummary: Boolean(m.item.description),
      source: m.item.source,
      interest: m.interest,
    })),
    { max: FEED_LIMIT },
  );
  const selected = chosen.map((i) => ({ item: kept[i].item, headline: kept[i].headline }));

  const images = await Promise.all(selected.map((s) => cacheNewsImage(s.item.imageUrl)));

  // Stagger created_at by rank (item 0 newest) so warm-cache reads — which order
  // by created_at desc — reproduce this exact display order, and prev/next
  // neighbors in the reader follow the feed's own sequence.
  const now = Date.now();
  const rows = selected.map((s, i) => ({
    id: articleId(topicNorm, profileKey, language, s.item.url, editionKey),
    topic: topicNorm,
    level,
    title: s.headline,
    source_name: s.item.source,
    source_url: s.item.url,
    image_url: images[i],
    edition_key: editionKey,
    generation_version: ARTICLE_GENERATION_VERSION,
    content_language: language,
    profile_key: profileKey,
    body: {
      raw_title: s.item.title,
      raw_description: s.item.description,
      leveled: null,
      language,
      profile_key: profileKey,
      length_adjustment: tuning.length ?? 0,
      difficulty_adjustment: tuning.difficulty ?? 0,
      published_at: s.item.publishedAt ?? null,
    } as ArticleBody,
    created_at: new Date(now - i * 1000).toISOString(),
  }));

  const { error: persistError } = await admin.from("leveled_articles").upsert(rows, { onConflict: "id" });
  if (persistError) throw persistError;

  return rows.map((r, i) =>
    toFeedArticle(
      r.id,
      r.title,
      r.source_name,
      r.image_url,
      r.source_url,
      level,
      i,
      r.body.published_at ?? null,
      tuning,
    ),
  );
}

function toFeedArticle(
  id: string,
  title: string,
  source: string | null,
  image: string | null,
  sourceUrl: string | null,
  level: string,
  index: number,
  publishedAt?: string | null,
  tuning?: ArticleTuning,
): FeedArticle {
  return {
    id,
    title,
    source: source ?? "News",
    level,
    minutes: readMinutes(level, tuning),
    image,
    publishedAt: publishedAt ?? null,
    sourceUrl: sourceUrl ?? null,
    tall: index % 3 === 0, // every third tile taller for masonry rhythm
  };
}

// --- "For you" blended feed (U3) ---

const FORYOU_MAX = FEED_LIMIT; // total items in the blended stream (portal depth)
const FORYOU_TOPIC_CONCURRENCY = 3; // all three stored-news topics resolve in one bounded wave
const FORYOU_TOPIC_TIMEOUT_MS = 12000; // drop a slow topic, ship what resolved

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error("topic timeout")), ms)),
  ]);
}

/**
 * Blend the learner's derived topics into ONE coherence-anchored stream: the
 * interest (topics[0]) supplies the dominant share, the rest are interleaved.
 * Each topic is fetched via the existing getFeed (1h cached) with capped
 * concurrency + a per-topic time budget; deduped across topics by source URL
 * (a story's id/leveled-title differs per topic, so only URL catches cross-topic
 * dupes); each item is tagged with its sourceTopic + reason chip.
 */
export async function getForYouFeed(
  level: string,
  language: string,
  topics: DerivedTopic[],
  opts?: FeedOpts,
): Promise<FeedArticle[]> {
  if (topics.length === 0) return [];

  const lists = await runWithConcurrency(topics, FORYOU_TOPIC_CONCURRENCY, async (t, i) => {
    try {
      // Forcing every topic cold on each refresh is heavy (N cold pipelines); only
      // force the anchor (topics[0], ~60% of the stream) so refresh stays fast and
      // still visibly varies. excludeIds applies to every topic.
      const topicOpts: FeedOpts | undefined = opts
        ? {
            force: opts.force && i === 0,
            excludeIds: opts.excludeIds,
            model: opts.model,
            tuning: opts.tuning,
          }
        : undefined;
      const feed = await withTimeout(getFeed(t.topic, level, language, topicOpts), FORYOU_TOPIC_TIMEOUT_MS);
      return feed.map((a) => ({ ...a, sourceTopic: t.topic, reason: t.reason }));
    } catch {
      return [] as FeedArticle[];
    }
  });

  return interleaveCoherent(lists, FORYOU_MAX);
}

/**
 * Coherence-anchored interleave: dedup by URL (then title), then pull from the
 * anchor (list 0) twice per cycle and once from each other topic — so the anchor
 * is ~60% of the stream but the topics visibly mix. Exhausted lists are skipped;
 * leftovers backfill to keep the count up.
 */
function interleaveCoherent(lists: FeedArticle[][], max: number): FeedArticle[] {
  const seen = new Set<string>();
  const queues = lists.map((list) =>
    list.filter((a) => {
      const key = (a.sourceUrl || a.title || "").toLowerCase().trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    }),
  );
  const idx = queues.map(() => 0);
  const out: FeedArticle[] = [];

  // Pull order: each cycle = anchor, anchor, then one of each other topic.
  const order: number[] = [];
  const cycleLen = 2 + Math.max(0, queues.length - 1);
  const cycles = Math.ceil(max / Math.max(1, cycleLen)) + 1;
  for (let c = 0; c < cycles; c++) {
    order.push(0, 0);
    for (let t = 1; t < queues.length; t++) order.push(t);
  }
  for (const t of order) {
    if (out.length >= max) break;
    if (idx[t] < queues[t].length) out.push(queues[t][idx[t]++]);
  }
  // Backfill from any list with items left (handles short/exhausted lists).
  for (let t = 0; t < queues.length && out.length < max; t++) {
    while (idx[t] < queues[t].length && out.length < max) out.push(queues[t][idx[t]++]);
  }
  return out.slice(0, max);
}

/** Read an article, leveling its body on first open (then cached on the row). */
export async function getOrLevelArticle(id: string, model?: string): Promise<ReadableArticle | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("leveled_articles")
    .select("id, topic, level, title, source_name, source_url, image_url, body")
    .eq("id", id)
    .maybeSingle<ArticleRow>();

  if (!data) return null;

  const body = data.body ?? {};
  let leveled = body.leveled ?? null;

  if (!leveled) {
    try {
      const tuning = normalizeArticleTuning({
        length: body.length_adjustment,
        difficulty: body.difficulty_adjustment,
      });
      const sourceContext = data.source_url ? await fetchArticleContext(data.source_url) : null;
      leveled = await levelArticleBody(
        { title: body.raw_title ?? data.title, description: body.raw_description ?? "" },
        data.level,
        learnLangName(body.language ?? "en"),
        model,
        { tuning, sourceContext },
      );
      await admin
        .from("leveled_articles")
        .update({ body: { ...body, leveled }, last_used_at: new Date().toISOString() })
        .eq("id", id);
    } catch (error) {
      console.error("[feed] levelArticleBody failed", error);
      // The row is real (found above) — this is a transient AI-call failure
      // (rate limit, provider outage, etc.), not a missing article. Throw
      // instead of returning null so the caller can tell "doesn't exist"
      // (true 404) apart from "temporarily unavailable" (retry-able).
      throw new Error("LEVEL_FAILED");
    }
  }

  const paragraphs = leveled.paragraphs ?? [];
  // Real read time from the actual leveled text; level estimate as fallback.
  const words = paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
  const tuning = normalizeArticleTuning({
    length: body.length_adjustment,
    difficulty: body.difficulty_adjustment,
  });
  const minutes = words > 0 ? Math.min(20, Math.max(1, Math.round(words / 170))) : readMinutes(data.level, tuning);

  return {
    title: leveled.title || data.title,
    source: data.source_name ?? "News",
    sourceUrl: data.source_url ?? null,
    topic: data.topic,
    language: body.language ?? "en",
    level: data.level,
    minutes,
    image: data.image_url,
    publishedAt: body.published_at ?? null,
    paragraphs,
    // Old cached rows have no blocks — the reader renders plain paragraphs and
    // hides the In-brief/tags cards.
    blocks: leveled.blocks ?? null,
    keyPoints: leveled.keyPoints ?? [],
    tags: leveled.tags ?? [],
    profileKey: body.profile_key ?? null,
    questions: leveled.questions ?? [],
  };
}

/** Bump the real "opens" counter (best-effort, never blocks). Called from a
 *  client-mount action so <Link> prefetches never inflate it (KTD3). */
export async function recordArticleOpen(id: string): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.rpc("increment_article_opens", { p_id: id });
  } catch {
    /* a popularity counter must never break reading */
  }
}

// Shared row shape for the partition rails (most-read / related / neighbors).
interface RailRow {
  id: string;
  title: string;
  source_name: string | null;
  image_url: string | null;
  source_url: string | null;
  level: string;
  published_at: string | null;
  length_adjustment: string | null;
  difficulty_adjustment: string | null;
}

const RAIL_SELECT = "id, title, source_name, image_url, source_url, level, published_at:body->>published_at, length_adjustment:body->>length_adjustment, difficulty_adjustment:body->>difficulty_adjustment";

function railToArticles(rows: RailRow[] | null): FeedArticle[] {
  return (rows ?? []).map((r, i) =>
    toFeedArticle(
      r.id,
      r.title,
      r.source_name,
      r.image_url,
      r.source_url,
      r.level,
      i,
      r.published_at,
      normalizeArticleTuning({
        length: r.length_adjustment,
        difficulty: r.difficulty_adjustment,
      }),
    ),
  );
}

/**
 * "Most read": the genuinely most-opened recent articles in the viewer's
 * (level, language) partition — topic-scoped in topic mode. Only rows with real
 * opens qualify; the bundle pads from the current feed when tracking is young,
 * so no fake ordering is ever shown.
 */
export async function getMostRead(
  topic: string | null,
  level: string,
  language: string,
  limit = 5,
  tuning?: ArticleTuning,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - RECENT_WINDOW_MS).toISOString();
  let q = admin
    .from("leveled_articles")
    .select(RAIL_SELECT)
    .eq("level", level)
    .eq("body->>language", language)
    .eq("body->>profile_key", articleGenerationKey(language, level, tuning))
    .gt("opens", 0)
    .gte("created_at", since)
    .order("opens", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (topic) q = q.eq("topic", topic.toLowerCase().trim());
  const { data } = await q;
  return railToArticles(data as RailRow[] | null);
}

/** Other recent articles from the SAME (topic, level, language) partition. */
export async function getRelatedArticles(
  topic: string,
  level: string,
  language: string,
  excludeId: string,
  limit = 3,
  profileKey?: string | null,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - RECENT_WINDOW_MS).toISOString();
  let query = admin
    .from("leveled_articles")
    .select(RAIL_SELECT)
    .eq("topic", topic.toLowerCase().trim())
    .eq("level", level)
    .eq("body->>language", language)
    .neq("id", excludeId)
    .gte("created_at", since);
  if (profileKey) query = query.eq("body->>profile_key", profileKey);
  const { data } = await query
    .order("created_at", { ascending: false })
    .limit(limit);
  return railToArticles(data as RailRow[] | null);
}

export interface ArticleNeighbors {
  prev: FeedArticle | null;
  next: FeedArticle | null;
}

/**
 * The previous/next article in the article's own feed order (created_at is
 * staggered by rank at write time, so adjacency IS the feed sequence). Both
 * sides null when the partition has aged out — the reader hides the nav.
 */
export async function getArticleNeighbors(id: string): Promise<ArticleNeighbors> {
  const none: ArticleNeighbors = { prev: null, next: null };
  const admin = createAdminClient();
  const { data: cur } = await admin
    .from("leveled_articles")
    .select("topic, level, created_at, language:body->>language, profile_key:body->>profile_key")
    .eq("id", id)
    .maybeSingle<{
      topic: string;
      level: string;
      created_at: string;
      language: string | null;
      profile_key: string | null;
    }>();
  if (!cur) return none;

  const since = new Date(Date.now() - RECENT_WINDOW_MS).toISOString();
  const lang = cur.language ?? "en";
  const base = () =>
    admin
      .from("leveled_articles")
      .select(RAIL_SELECT)
      .eq("topic", cur.topic)
      .eq("level", cur.level)
      .eq("body->>language", lang)
      .match(cur.profile_key ? { "body->>profile_key": cur.profile_key } : {})
      .gte("created_at", since)
      .limit(1);

  const [prevRes, nextRes] = await Promise.all([
    base().gt("created_at", cur.created_at).order("created_at", { ascending: true }),
    base().lt("created_at", cur.created_at).order("created_at", { ascending: false }),
  ]);
  const prev = railToArticles(prevRes.data as RailRow[] | null)[0] ?? null;
  const next = railToArticles(nextRes.data as RailRow[] | null)[0] ?? null;
  return { prev, next };
}

export interface ArticleGlossSource {
  paragraphs: string[];
  /** Exact text rendered as tappable words, including structured block text. */
  text: string;
  /** Cached gloss map for the requested L1, or {} if not yet generated. */
  cached: Record<string, string>;
  /** The article's CONTENT language NAME (translate FROM this), e.g. "Spanish". */
  sourceLangName: string;
  /** The article's CONTENT language CODE ("en" | "es" | "fr"), for scoping the
   *  Personal Language Graph by language. */
  language: string;
}

/**
 * The leveled paragraphs + any cached gloss map for one L1 (by language code) +
 * the article's content language. Used by the gloss action to decide which words
 * still need translating and which language to translate from.
 */
export async function getArticleGlossSource(
  id: string,
  langCode: string,
): Promise<ArticleGlossSource | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("leveled_articles")
    .select("body")
    .eq("id", id)
    .maybeSingle<{ body: ArticleBody }>();
  if (!data) return null;
  const body = data.body ?? {};
  const leveled = body.leveled;
  const paragraphs = leveled?.paragraphs ?? [];
  const cached = body.glosses?.[langCode] ?? {};
  const language = body.language ?? "en";
  return {
    paragraphs,
    text: articleGlossText(paragraphs, leveled?.blocks),
    cached,
    sourceLangName: learnLangName(language),
    language,
  };
}

/** Persist a generated gloss map for one L1 onto the shared article row. */
export async function saveArticleGlosses(
  id: string,
  langCode: string,
  map: Record<string, string>,
): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("leveled_articles")
    .select("body")
    .eq("id", id)
    .maybeSingle<{ body: ArticleBody }>();
  if (!data) return;
  const body = data.body ?? {};
  const glosses = { ...(body.glosses ?? {}), [langCode]: map };
  await admin
    .from("leveled_articles")
    .update({ body: { ...body, glosses }, last_used_at: new Date().toISOString() })
    .eq("id", id);
}

/** Read one L1's cached second-tap word entries for an article (F1's durable
 *  layer — shared across every learner with that native language). */
export async function getArticleEntries(
  id: string,
  langCode: string,
): Promise<Record<string, WordEntry>> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("leveled_articles")
    .select("body")
    .eq("id", id)
    .maybeSingle<{ body: ArticleBody }>();
  if (!data) return {};
  return data.body?.entries?.[langCode] ?? {};
}

/** Persist one word entry into the shared article row's per-L1 entry cache.
 *  Bounded per language so the jsonb column can't grow unbounded on a
 *  heavily-tapped article. */
export async function saveArticleEntries(
  id: string,
  langCode: string,
  key: string,
  entry: WordEntry,
): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("leveled_articles")
    .select("body")
    .eq("id", id)
    .maybeSingle<{ body: ArticleBody }>();
  if (!data) return;
  const body = data.body ?? {};
  const forLang = { ...(body.entries?.[langCode] ?? {}) };
  if (Object.keys(forLang).length >= 400) return;
  forLang[key] = entry;
  const entries = { ...(body.entries ?? {}), [langCode]: forLang };
  await admin
    .from("leveled_articles")
    .update({ body: { ...body, entries }, last_used_at: new Date().toISOString() })
    .eq("id", id);
}
