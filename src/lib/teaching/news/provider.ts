import "server-only";

import { runWithConcurrency } from "@/lib/concurrency";
import { enrichArticle } from "./enrich";

// News provider seam — now KEYLESS. Discovery uses Bing News RSS (no API key,
// any free-form topic, ~0.5s), then each item is enriched once from the
// publisher's own OpenGraph tags for a real photo + a short factual summary
// (enrich.ts). We keep ONLY title + url + source + image + that summary — never
// the provider's article body (copyright; the body is an original AI retelling,
// KTD1). One swappable function so the source can change without touching the
// leveling / cache / feed. (Was NewsData.io + an API key; GDELT was rejected —
// rate-limited to 1 req/5s and ~11s slow.)

export interface RawNewsItem {
  title: string;
  description: string; // factual seed (may be "" → headline-only leveling)
  source: string;
  url: string;
  imageUrl: string | null;
}

const MAX_ITEMS = 9;
const CANDIDATES = 14; // discover a few extra; some enrich/dedup away
const ENRICH_CONCURRENCY = 8;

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

// Drop titles that are mostly non-Latin (Bing occasionally leaks a localized
// item despite the en-US params). Keeps accented English, drops other scripts.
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

export async function fetchNewsItems(topic: string): Promise<RawNewsItem[]> {
  const t = topic.trim();
  const params = new URLSearchParams({
    q: t,
    format: "rss",
    cc: "US",
    mkt: "en-US",
    setlang: "en-US",
  });

  const res = await fetch(`https://www.bing.com/news/search?${params.toString()}`, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
      "accept-language": "en-US,en;q=0.9",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`Bing News ${res.status}`);

  const xml = await res.text();
  const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);

  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  for (const it of blocks) {
    const title = decodeEntities((it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const link = decodeEntities((it.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || "");
    const rssImg = (it.match(/url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i) || [])[1] || null;
    if (!title || !link || !isEnglishish(title)) continue;

    const norm = title.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(norm)) continue;
    seen.add(norm);

    candidates.push({ title, link, rssImg });
    if (candidates.length >= CANDIDATES) break;
  }
  if (candidates.length === 0) return [];

  // Enrich in parallel: real photo + factual summary from each publisher page.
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

  // Photo-bearing tiles first so the masonry reads visually rich; the rest are
  // headline-only reads with a gradient tile. Stable within each group.
  const withPhoto = items.filter((it) => it.imageUrl);
  const withoutPhoto = items.filter((it) => !it.imageUrl);
  return [...withPhoto, ...withoutPhoto].slice(0, MAX_ITEMS);
}
