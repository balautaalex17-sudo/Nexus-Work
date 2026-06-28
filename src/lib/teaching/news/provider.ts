import "server-only";

import { chatJson } from "@/lib/gemini/client";
import { runWithConcurrency } from "@/lib/concurrency";
import { enrichArticle } from "./enrich";

// News provider seam — KEYLESS, multi-query for source variety. Discovery uses
// Bing News RSS (no API key, any topic). A bare brand-name topic ("Space")
// returns a single publisher (space.com), so we first AI-expand the topic into a
// few related search angles ("space exploration NASA", "astronomy discoveries")
// and merge their results — the expanded queries surface DIFFERENT publishers
// that still carry OG photos (probe-confirmed: "astronomy"→7 hosts, "NASA"→10).
// (Bing News RSS IGNORES the `-site:` operator, so dominant-host exclusion was a
// dead end — query expansion is the working lever.) Each item is enriched once
// from the publisher's OpenGraph tags for a real photo + factual summary
// (enrich.ts). We keep ONLY title + url + source + image + summary — never the
// provider's article body (copyright; the body is an original AI retelling).

export interface RawNewsItem {
  title: string;
  description: string; // factual seed (may be "" → headline-only leveling)
  source: string;
  url: string;
  imageUrl: string | null;
}

const MAX_ITEMS = 9;
const CANDIDATES = 18; // merged pool across queries; bounded to one enrich wave
const ENRICH_CONCURRENCY = 18; // pool size → a single enrich wave (~1.5-2s)
const PER_HOST_CAP = 2; // soft cap per source label; relaxes to keep the feed full

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/gi, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

// Drop titles that are mostly non-Latin (Bing occasionally leaks a localized item).
function isEnglishish(title: string): boolean {
  if (!title) return false;
  const nonAscii = (title.match(/[^\x00-\x7F]/g) || []).length;
  return nonAscii / title.length < 0.2;
}

interface Candidate {
  title: string;
  link: string;
  rssImg: string | null;
}

// AI-expand a topic into a few related search queries that surface different
// publishers + angles on the SAME subject. Always includes the original topic.
// Graceful: on any failure, returns just the topic (today's single-query behavior).
async function expandQueries(topic: string): Promise<string[]> {
  try {
    const prompt = `A learner wants news about "${topic}". Give 2 alternative news SEARCH QUERIES that surface DIFFERENT publishers and angles on the SAME subject — use key entities, synonyms, or closely related terms. Do NOT change the subject, and do NOT return a single brand or website name. Return JSON exactly: {"queries":["...","..."]}.`;
    const out = await chatJson<{ queries?: string[] }>({ prompt, temperature: 0.5, maxTokens: 200 });
    const extra = Array.isArray(out.queries)
      ? out.queries.map((q) => String(q ?? "").trim()).filter(Boolean).slice(0, 2)
      : [];
    return [topic, ...extra];
  } catch {
    return [topic];
  }
}

// One Bing News RSS query → de-duplicated English candidates. A failed query
// returns [] (degrades to the other queries), never throws.
async function bingCandidates(query: string): Promise<Candidate[]> {
  const params = new URLSearchParams({ q: query, format: "rss", cc: "US", mkt: "en-US", setlang: "en-US" });
  try {
    const res = await fetch(`https://www.bing.com/news/search?${params.toString()}`, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
        "accept-language": "en-US,en;q=0.9",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
    const seen = new Set<string>();
    const out: Candidate[] = [];
    for (const it of blocks) {
      const title = decodeEntities((it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
      const link = decodeEntities((it.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "");
      const rssImg = (it.match(/url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i) || [])[1] || null;
      if (!title || !link || !isEnglishish(title)) continue;
      const norm = title.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(norm)) continue;
      seen.add(norm);
      out.push({ title, link, rssImg });
    }
    return out;
  } catch {
    return [];
  }
}

export async function fetchNewsItems(topic: string): Promise<RawNewsItem[]> {
  const t = topic.trim();

  // Expand the topic + fetch the base query concurrently (hide the AI latency).
  const [queries, baseList] = await Promise.all([expandQueries(t), bingCandidates(t)]);
  const extraQueries = queries.filter((q) => q && q !== t);
  const extraLists = await Promise.all(extraQueries.map((q) => bingCandidates(q)));
  const lists = [baseList, ...extraLists];

  // Round-robin merge so every query (incl. the expansions) is represented in the
  // pool; dedup by normalized title across queries.
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  const maxLen = lists.reduce((m, l) => Math.max(m, l.length), 0);
  for (let i = 0; i < maxLen && candidates.length < CANDIDATES; i++) {
    for (const list of lists) {
      if (i >= list.length) continue;
      const c = list[i];
      const norm = c.title.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(norm)) continue;
      seen.add(norm);
      candidates.push(c);
      if (candidates.length >= CANDIDATES) break;
    }
  }
  if (candidates.length === 0) return [];

  // Enrich in one wave: real photo + factual summary from each publisher page.
  const enriched = await runWithConcurrency(candidates, ENRICH_CONCURRENCY, (c) => enrichArticle(c.link));

  const items: RawNewsItem[] = candidates.map((c, i) => {
    const e = enriched[i];
    return {
      title: c.title,
      description: e.summary ?? "",
      source: e.host ?? "News",
      url: e.finalUrl ?? c.link,
      imageUrl: e.imageUrl ?? c.rssImg ?? null,
    };
  });

  return selectDiverse(items);
}

// Pick up to MAX_ITEMS, photo-first, with a per-host cap so no single source label
// dominates — but as a COUNT-PRESERVING backfill: the cap relaxes (2 → 3 → …) until
// we reach min(MAX_ITEMS, items). Invariant: result.length === min(MAX_ITEMS, items)
// — capping only reorders toward source diversity, it never thins the feed. Photo
// presence is the higher-priority key, so unknown-host items ("News", enrich failed
// → no photo/summary) only ever backfill at the end; label diversity never costs a
// photo.
function selectDiverse(items: RawNewsItem[]): RawNewsItem[] {
  const tier = (it: RawNewsItem) => (it.imageUrl && it.description ? 0 : it.imageUrl ? 1 : 2);
  const ordered = items
    .map((it, i) => ({ it, i }))
    .sort((a, b) => tier(a.it) - tier(b.it) || a.i - b.i)
    .map((x) => x.it);

  const target = Math.min(MAX_ITEMS, ordered.length);
  const chosen: RawNewsItem[] = [];
  const perHost = new Map<string, number>();

  for (let cap = PER_HOST_CAP; chosen.length < target && cap <= ordered.length; cap++) {
    for (const it of ordered) {
      if (chosen.length >= target) break;
      if (chosen.includes(it)) continue;
      // Only resolved hosts are capped; "News" (unresolved) is never collapsed.
      if (it.source !== "News") {
        const n = perHost.get(it.source) ?? 0;
        if (n >= cap) continue;
        perHost.set(it.source, n + 1);
      }
      chosen.push(it);
    }
  }
  return chosen;
}
