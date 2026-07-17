import "server-only";

import { extractArticleContextFromHtml } from "./articleContext";

// Keyless per-article enrichment: fetch the article page once and read the
// publisher's own OpenGraph/meta tags to UPGRADE a feed item — a higher-res
// publisher og:image and a fuller og:description. The photo + source + a seed
// description already come from the feed itself (Bing News:Image/News:Source,
// niche media tags), so enrich is best-effort: a miss only forgoes the upgrade,
// never the photo. The summary is used ONLY as a factual seed for an original AI
// retelling (KTD1) — we never store or display the source's body text. Bounded by
// a short timeout (the Bing floor covers a slow/blocked publisher).

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

export interface Enriched {
  summary: string | null;
  imageUrl: string | null;
  /** Final resolved host (the real publisher), e.g. "nytimes.com". */
  host: string | null;
  /** Final resolved article URL after following redirects, or null on failure. */
  finalUrl: string | null;
}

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

/** Read a <meta> tag's content by property/name, tolerant of attribute order. */
function metaContent(tags: string[], keys: string[]): string | null {
  for (const key of keys) {
    const keyRe = new RegExp(`(?:property|name|itemprop)=["']${key}["']`, "i");
    for (const tag of tags) {
      if (!keyRe.test(tag)) continue;
      const c = tag.match(/content=["']([^"']*)["']/i);
      if (c && c[1].trim()) return decodeEntities(c[1]);
    }
  }
  return null;
}

function absolutize(src: string | null, base: string): string | null {
  if (!src) return null;
  try {
    return new URL(src, base).toString();
  } catch {
    return null;
  }
}

export async function enrichArticle(url: string): Promise<Enriched> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(2500),
    });
    const host = (() => {
      try {
        return new URL(res.url).host.replace(/^www\./, "");
      } catch {
        return null;
      }
    })();
    const finalUrl = res.url || null;
    const ct = res.headers.get("content-type") ?? "";
    if (!res.ok || !ct.includes("html")) return { summary: null, imageUrl: null, host, finalUrl };

    const html = (await res.text()).slice(0, 300_000);
    const tags = html.match(/<meta\b[^>]*>/gi) ?? [];

    const imageUrl = absolutize(
      metaContent(tags, ["og:image:secure_url", "og:image:url", "og:image", "twitter:image", "twitter:image:src"]) ||
        (html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i) || [])[1] ||
        null,
      res.url,
    );

    const rawSummary = metaContent(tags, ["og:description", "twitter:description", "description"]);
    const summary = rawSummary && rawSummary.length >= 30 ? rawSummary : null;

    return { summary, imageUrl, host, finalUrl };
  } catch {
    return { summary: null, imageUrl: null, host: null, finalUrl: null };
  }
}

/** Fetch richer factual context only when an article body is first generated.
 * The extracted publisher text is transient input: it is never stored or shown. */
export async function fetchArticleContext(url: string | null, timeoutMs = 7_000): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": UA, "accept-language": "en-US,en;q=0.9" },
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.includes("html")) return null;
    return extractArticleContextFromHtml((await res.text()).slice(0, 1_000_000));
  } catch {
    return null;
  }
}
