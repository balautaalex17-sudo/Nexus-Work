import "server-only";

// News provider seam. One implementation (NewsData.io) behind a single function
// so the provider is swappable without touching the leveling/cache/feed. We use
// qInTitle (the topic word must be in the HEADLINE, far more on-topic than a
// full-text `q`) + image + dedup. We keep ONLY title + description + image +
// source + url — never the provider's article body (copyright; we AI-rewrite an
// original retelling, KTD1).

export interface RawNewsItem {
  title: string;
  description: string;
  source: string;
  url: string;
  imageUrl: string | null;
}

interface NewsDataResult {
  title?: string;
  description?: string;
  link?: string;
  image_url?: string | null;
  source_id?: string;
  source_name?: string;
}

const MAX_ITEMS = 9;

export async function fetchNewsItems(topic: string): Promise<RawNewsItem[]> {
  const key = process.env.NEWSDATA_API_KEY;
  if (!key) throw new Error("NEWSDATA_API_KEY is not configured.");

  const t = topic.trim();
  const params = new URLSearchParams({
    apikey: key,
    language: "en",
    qInTitle: t,
    image: "1",
    removeduplicate: "1",
  });

  const res = await fetch(`https://newsdata.io/api/1/latest?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`NewsData ${res.status}`);

  const data = (await res.json()) as { status?: string; results?: NewsDataResult[] };
  if (data.status !== "success" || !Array.isArray(data.results)) {
    throw new Error("NewsData returned no results.");
  }

  const seen = new Set<string>();
  const items: RawNewsItem[] = [];
  for (const r of data.results) {
    const title = (r.title ?? "").trim();
    const description = (r.description ?? "").trim();
    // Need a real factual seed to write a leveled article from.
    if (!title || description.length < 40) continue;

    const norm = title.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(norm)) continue;
    seen.add(norm);

    items.push({
      title,
      description,
      source: (r.source_name ?? r.source_id ?? "News").trim(),
      url: r.link ?? "",
      imageUrl: r.image_url ?? null,
    });
    if (items.length >= MAX_ITEMS) break;
  }
  return items;
}
