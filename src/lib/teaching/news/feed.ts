import "server-only";

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { FeedArticle, ReadableArticle } from "@/lib/teaching/feedTypes";
import { fetchNewsItems } from "./provider";
import { cacheNewsImage } from "./imageCache";
import { levelArticleBody, levelHeadlines, type LeveledBody } from "./leveling";

// The feed orchestrator. A topic's leveled feed is generated once and reused for
// an hour (across all learners at that level). Headlines are leveled at feed
// time (one batched call); the article BODY is leveled on demand when opened
// (cached forever). Uses the admin client because leveled_articles is a shared
// cache written by the service role (RLS allows authenticated reads only).

const FEED_TTL_MS = 60 * 60 * 1000; // reuse a topic+level feed within the hour
const FEED_MIN_CACHED = 6; // a "warm" feed needs at least this many recent rows

const READ_MINUTES: Record<string, number> = { A1: 2, A2: 2, B1: 3, B2: 3, C1: 4, C2: 4 };
function readMinutes(level: string): number {
  return READ_MINUTES[level] ?? 3;
}

function articleId(topicNorm: string, level: string, url: string): string {
  return crypto.createHash("sha256").update(`${topicNorm}|${level}|${url}`).digest("hex");
}

interface ArticleBody {
  raw_title?: string;
  raw_description?: string;
  leveled?: LeveledBody | null;
  // Per-L1 pre-glossed word maps, keyed by language code (e.g. "ro" -> { word -> gloss }).
  // Shared across all learners with the same native language (U5).
  glosses?: Record<string, Record<string, string>>;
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

export async function getFeed(topic: string, level: string): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const topicNorm = topic.toLowerCase().trim();
  const since = new Date(Date.now() - FEED_TTL_MS).toISOString();

  // Cache hit: recent leveled rows for this topic + level.
  const { data: cached } = await admin
    .from("leveled_articles")
    .select("id, title, source_name, image_url, level")
    .eq("topic", topicNorm)
    .eq("level", level)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(9);

  if (cached && cached.length >= FEED_MIN_CACHED) {
    return cached.map((r, i) => toFeedArticle(r.id, r.title, r.source_name, r.image_url, level, i));
  }

  // Cold / stale: fetch real news, level the headlines, proxy the images, store.
  const items = await fetchNewsItems(topic);
  if (items.length === 0) return [];

  const [headlines, images] = await Promise.all([
    levelHeadlines(items, level),
    Promise.all(items.map((it) => cacheNewsImage(it.imageUrl))),
  ]);

  const nowIso = new Date().toISOString();
  const rows = items.map((it, i) => ({
    id: articleId(topicNorm, level, it.url),
    topic: topicNorm,
    level,
    title: headlines[i] ?? it.title,
    source_name: it.source,
    source_url: it.url,
    image_url: images[i],
    body: { raw_title: it.title, raw_description: it.description, leveled: null } as ArticleBody,
    created_at: nowIso,
  }));

  await admin.from("leveled_articles").upsert(rows, { onConflict: "id" });

  return rows.map((r, i) => toFeedArticle(r.id, r.title, r.source_name, r.image_url, level, i));
}

function toFeedArticle(
  id: string,
  title: string,
  source: string | null,
  image: string | null,
  level: string,
  index: number,
): FeedArticle {
  return {
    id,
    title,
    source: source ?? "News",
    level,
    minutes: readMinutes(level),
    image,
    tall: index % 3 === 0, // every third tile taller for masonry rhythm
  };
}

/** Read an article, leveling its body on first open (then cached on the row). */
export async function getOrLevelArticle(id: string): Promise<ReadableArticle | null> {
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
      leveled = await levelArticleBody(
        { title: body.raw_title ?? data.title, description: body.raw_description ?? "" },
        data.level,
      );
      await admin
        .from("leveled_articles")
        .update({ body: { ...body, leveled }, last_used_at: new Date().toISOString() })
        .eq("id", id);
    } catch (error) {
      console.error("[feed] levelArticleBody failed", error);
      return null;
    }
  }

  return {
    title: leveled.title || data.title,
    source: data.source_name ?? "News",
    sourceUrl: data.source_url ?? null,
    level: data.level,
    minutes: readMinutes(data.level),
    image: data.image_url,
    paragraphs: leveled.paragraphs ?? [],
  };
}

export interface ArticleGlossSource {
  paragraphs: string[];
  /** Cached gloss map for the requested L1, or {} if not yet generated. */
  cached: Record<string, string>;
}

/**
 * The leveled paragraphs + any cached gloss map for one L1 (by language code).
 * Used by the gloss action to decide which words still need translating.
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
  const paragraphs = body.leveled?.paragraphs ?? [];
  const cached = body.glosses?.[langCode] ?? {};
  return { paragraphs, cached };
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
