import "server-only";

import { chatJson, generationModelFor } from "@/lib/gemini/client";
import { runWithConcurrency } from "@/lib/concurrency";
import { bingLocale, learnLangName } from "@/lib/teaching/language";

// News provider seam — KEYLESS, multi-source for real variety + non-mainstream
// reach (A2). Discovery combines:
//   • Bing News RSS (no key, any topic) — AI-expanded into specific/niche search
//     angles so a bare brand topic ("Space") surfaces many publishers + angles.
//   • A small curated set of NICHE_FEEDS (independent/quality outlets with plain
//     RSS) filtered to the topic — a rerank alone can't make a mainstream index
//     non-mainstream, so we add genuinely non-mainstream sources to the pool.
// Each item is enriched once from the publisher's OpenGraph tags for a real photo
// + factual summary (enrich.ts). We keep ONLY title + url + source + image +
// summary — never the provider's article body (copyright; the body is an original
// AI retelling). This module returns the enriched CANDIDATE POOL; interest-first
// selection happens in the feed (rank.ts) once headlines are scored.

export interface RawNewsItem {
  title: string;
  description: string; // factual seed (may be "" → headline-only leveling)
  source: string;
  url: string;
  imageUrl: string | null;
  /** RSS <pubDate> as ISO, when the item carried one. */
  publishedAt?: string | null;
}

// Pool > the feed's selection max (14) so rankAndSelect keeps slack to prefer
// per-host diversity + interest over mere availability.
const CANDIDATES = 18;

// Curated keyless RSS from independent / specialist / non-mainstream outlets.
// Whole-publication feeds, filtered to the topic by title-term overlap before
// merging (an off-topic niche story never pollutes a topic feed). All graceful:
// a dead/slow feed simply contributes nothing.
const NICHE_FEEDS: string[] = [
  "https://www.quantamagazine.org/feed/", // deep science & math
  "https://restofworld.org/feed/latest/", // tech & society outside the West
  "https://aeon.co/feed.rss", // ideas, science & culture essays
  "https://feeds.arstechnica.com/arstechnica/index", // in-depth tech
  "https://undark.org/feed/", // independent science journalism
  "https://www.themarkup.org/feeds/rss.xml", // tech accountability
];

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

function stripCdata(s: string): string {
  return s.replace(/^<!\[CDATA\[/, "").replace(/\]\]>$/, "").trim();
}

// Drop titles that are mostly non-Latin (Bing occasionally leaks a localized item).
function isEnglishish(title: string): boolean {
  if (!title) return false;
  const nonAscii = (title.match(/[^\x00-\x7F]/g) || []).length;
  return nonAscii / title.length < 0.2;
}

export interface Candidate {
  title: string;
  link: string;
  /** Real lead image from the feed itself: Bing's <News:Image> thumbnail (sized)
   *  or a niche feed's media tag. Guarantees a photo without a publisher fetch. */
  thumb: string | null;
  /** Source name from Bing's <News:Source> (e.g. "Space.com") — survives an
   *  enrich failure so the item is never demoted to the "News" backfill tier. */
  sourceName: string | null;
  /** The feed's own <description> snippet — a factual seed for leveling that does
   *  not depend on enrich succeeding. */
  description: string | null;
  /** RSS <pubDate> as ISO, or null when absent/unparseable (never fabricated). */
  pubDate: string | null;
}

// RFC-822 <pubDate> → ISO; null on absence or an unparseable value.
function parsePubDate(it: string): string | null {
  const raw = decodeEntities(stripCdata((it.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || ""));
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

// Bing News RSS hands every item a <News:Image> thumbnail (a th?id=… URL). The
// raw URL is a tiny (~4KB) preview; appending w/h/c yields a card-quality JPEG
// from Bing's own CDN (no publisher fetch, no bot-block). Force https.
function sizeBingThumb(raw: string): string {
  let u = raw.trim().replace(/^http:/i, "https:");
  if (/\/th\?/i.test(u) && !/[?&]w=/i.test(u)) u += "&w=1280&h=720&c=7";
  return u;
}

// Pull a real image from an <item>: Bing's <News:Image> first (present on ~every
// Bing item), then a niche feed's media:content / media:thumbnail / enclosure,
// then any legacy url="...jpg" attribute. Returns null when the feed carries none.
function extractImage(it: string): string | null {
  const bing = (it.match(/<News:Image>([\s\S]*?)<\/News:Image>/i) || [])[1];
  if (bing) {
    const url = decodeEntities(stripCdata(bing));
    if (url) return sizeBingThumb(url);
  }
  const mediaTags = it.match(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi) || [];
  for (const tag of mediaTags) {
    const url = (tag.match(/url=["']([^"']+)["']/i) || [])[1];
    if (!url) continue;
    const isImage =
      /type=["']image\//i.test(tag) ||
      /\.(?:jpg|jpeg|png|webp)(?:[?#]|$)/i.test(url) ||
      /<media:thumbnail/i.test(tag);
    if (isImage) return decodeEntities(url);
  }
  const ext = (it.match(/url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i) || [])[1];
  return ext ? decodeEntities(ext) : null;
}

// Parse RSS 2.0 <item> blocks → candidates (title/link/image/source/description).
// Handles CDATA; captures Bing's News:Image + News:Source so the feed has a photo
// and a source name even when the per-publisher enrich fetch fails.
function parseRssItems(xml: string): Candidate[] {
  const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  const out: Candidate[] = [];
  for (const it of blocks) {
    const title = decodeEntities(stripCdata((it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ""));
    let link = decodeEntities(stripCdata((it.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || ""));
    // Some feeds put the URL in <link href="..."/> (atom-in-rss); fall back to that.
    if (!link) link = decodeEntities((it.match(/<link[^>]*href=["']([^"']+)["']/) || [])[1] || "");
    if (!title || !link) continue;
    const sourceName =
      decodeEntities(stripCdata((it.match(/<News:Source>([\s\S]*?)<\/News:Source>/i) || [])[1] || "")) || null;
    const description =
      decodeEntities(stripCdata((it.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || "")) || null;
    out.push({ title, link, thumb: extractImage(it), sourceName, description, pubDate: parsePubDate(it) });
  }
  return out;
}

// AI-expand a topic into a few SPECIFIC / niche search angles that surface
// different publishers (incl. specialist outlets) on the SAME subject. Always
// includes the original topic. Graceful: on failure, returns just the topic.
async function expandQueries(topic: string, language: string): Promise<string[]> {
  try {
    const inLang = language === "en" ? "" : ` Write the queries in ${learnLangName(language)}.`;
    const prompt = `A curious learner wants news about "${topic}". Give 2 alternative news SEARCH QUERIES that surface DIFFERENT and more SPECIFIC angles on the SAME subject — use concrete named entities, sub-topics, specialist or technical terms a niche outlet would use (not generic words).${inLang} Do NOT change the subject, and do NOT return a single brand or website name. Return JSON exactly: {"queries":["...","..."]}.`;
    const out = await chatJson<{ queries?: string[] }>({
      model: generationModelFor(0),
      prompt,
      temperature: 0.6,
      maxTokens: 200,
    });
    const extra = Array.isArray(out.queries)
      ? out.queries.map((q) => String(q ?? "").trim()).filter(Boolean).slice(0, 2)
      : [];
    return [topic, ...extra];
  } catch {
    return [topic];
  }
}

// One Bing News RSS query → de-duplicated candidates in the requested language. A
// failed query returns [] (degrades to the other queries), never throws.
async function bingCandidates(query: string, language: string): Promise<Candidate[]> {
  const loc = bingLocale(language);
  const params = new URLSearchParams({ q: query, format: "rss", cc: loc.cc, mkt: loc.mkt, setlang: loc.setlang });
  try {
    const res = await fetch(`https://www.bing.com/news/search?${params.toString()}`, {
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
        "accept-language": `${loc.setlang},${language};q=0.9`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const seen = new Set<string>();
    const out: Candidate[] = [];
    for (const c of parseRssItems(await res.text())) {
      // For English we drop localized leaks; for other languages the localized
      // (accented, non-ASCII) items are exactly what we want, so skip the filter.
      if (language === "en" && !isEnglishish(c.title)) continue;
      const norm = c.title.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(norm)) continue;
      seen.add(norm);
      out.push(c);
    }
    return out;
  } catch {
    return [];
  }
}

function topicTerms(topic: string): string[] {
  return topic
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

// Pull recent items from the curated niche feeds and keep only those whose title
// matches the topic (term overlap). Off-topic niche stories never enter a topic
// feed; a topic with no niche match simply gets none. All graceful.
async function nicheCandidates(topic: string, language: string): Promise<Candidate[]> {
  if (language !== "en") return []; // the curated niche outlets are English-only
  const terms = topicTerms(topic);
  if (terms.length === 0) return [];
  const lists = await runWithConcurrency(NICHE_FEEDS, NICHE_FEEDS.length, async (url) => {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; NexasLearn/1.0)", accept: "application/rss+xml, application/xml, text/xml" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return [] as Candidate[];
      return parseRssItems(await res.text());
    } catch {
      return [] as Candidate[];
    }
  });
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const list of lists) {
    for (const c of list) {
      const lower = c.title.toLowerCase();
      if (!terms.some((t) => lower.includes(t))) continue;
      const norm = lower.replace(/\s+/g, " ");
      if (seen.has(norm)) continue;
      seen.add(norm);
      out.push(c);
    }
  }
  return out;
}

/**
 * Fetch the CANDIDATE POOL for a topic from Bing (base + expanded angles) + the
 * niche feeds, round-robin-merged so every source is represented, deduped by
 * title. FAST: no per-publisher enrich here — each candidate already carries a
 * Bing thumbnail + source + description, so the feed can level headlines and
 * enrich photos in parallel (feed.ts). Returns up to CANDIDATES items.
 */
export async function fetchCandidates(topic: string, language = "en"): Promise<Candidate[]> {
  const t = topic.trim();

  // Expand + fetch the base query + niche feeds concurrently (hide AI latency).
  const [queries, baseList, nicheList] = await Promise.all([
    expandQueries(t, language),
    bingCandidates(t, language),
    nicheCandidates(t, language),
  ]);
  const extraQueries = queries.filter((q) => q && q !== t);
  const extraLists = await Promise.all(extraQueries.map((q) => bingCandidates(q, language)));
  // Niche first in the round-robin so non-mainstream stories are represented even
  // when Bing returns a full pool; interest ranking decides final inclusion.
  const lists = [nicheList, baseList, ...extraLists];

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
  return candidates;
}
