import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { FEED_VIABLE_MS } from "@/lib/teaching/news/feed";
import type { LiveDemoArticle } from "@/components/landing/learn-demo/demoData";

// Landing "Learn Showcase" preload: REAL stories straight from the shared
// leveled_articles bank (the Instant Learn article bank), so the logged-out
// demo shows the same fresh content the app serves — at zero AI cost (pure
// cache read). Falls back to null (→ the preset demo stories) whenever the
// bank is thin or unreachable, so the landing never depends on it.

/** The model the landing demo's AI calls run on (search leveling, on-open body
 *  leveling, glossing). Deliberately the cheapest known-good slug — the demo is
 *  a public unauthenticated surface. Override via OPENROUTER_LANDING_MODEL. */
export const LANDING_DEMO_MODEL =
  process.env.OPENROUTER_LANDING_MODEL?.trim() || "google/gemini-3.5-flash";

export const DEMO_CONTENT_LANG = "en";
export const CEFR_LEVELS = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);

const PRELOAD_LIMIT = 8;
const READ_MINUTES: Record<string, number> = { A1: 2, A2: 2, B1: 3, B2: 3, C1: 4, C2: 4 }; // mirrors feed.ts

function displayTopic(topic: string): string {
  const t = topic.trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Recent viable bank rows with a photo, from the bank's MOST-POPULATED level
 *  (the demo follows wherever real content already is — hardcoding one level
 *  would miss the whole bank whenever learners read at another). Already-leveled
 *  rows first (those open instantly and cost nothing). Returns null when fewer
 *  than 3 usable rows exist at any level. */
export async function loadDemoArticles(): Promise<LiveDemoArticle[] | null> {
  try {
    const admin = createAdminClient();
    const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
    const { data } = await admin
      .from("leveled_articles")
      .select("id, topic, title, source_name, image_url, level, leveledTitle:body->leveled->>title")
      .eq("body->>language", DEMO_CONTENT_LANG)
      .not("image_url", "is", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(60);
    if (!data || data.length < 3) return null;

    // Pick the level with the most recent viable rows — one coherent partition.
    const byLevel = new Map<string, typeof data>();
    for (const row of data) {
      const list = byLevel.get(row.level) ?? [];
      list.push(row);
      byLevel.set(row.level, list);
    }
    const dominant = [...byLevel.entries()].sort((a, b) => b[1].length - a[1].length)[0];
    if (!dominant || dominant[1].length < 3) return null;
    const [level, rows] = dominant;

    // Stable partition: leveled-body rows first (recency preserved within each
    // group — Array.prototype.sort is stable), dedupe by headline.
    const sorted = [...rows].sort(
      (a, b) => Number(Boolean(b.leveledTitle)) - Number(Boolean(a.leveledTitle)),
    );
    const seen = new Set<string>();
    const items: LiveDemoArticle[] = [];
    for (const row of sorted) {
      const headline = row.title?.trim();
      if (!headline || seen.has(headline) || !row.image_url) continue;
      seen.add(headline);
      items.push({
        id: row.id,
        topicLabel: displayTopic(row.topic),
        image: row.image_url,
        headline,
        source: row.source_name ?? "News",
        minutes: READ_MINUTES[level] ?? 3,
        level,
      });
      if (items.length >= PRELOAD_LIMIT) break;
    }
    return items.length >= 3 ? items : null;
  } catch (error) {
    console.error("[landing-demo] bank preload failed", error);
    return null;
  }
}
