// Pure HTML-to-context extraction. The network wrapper lives in enrich.ts;
// keeping this import-free makes the parser testable with fixed fixtures.

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&#x27;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
    .replace(/&#x([0-9a-f]+);/gi, (_, number) => String.fromCodePoint(Number.parseInt(number, 16)));
}

function stripTags(value: string): string {
  return decodeEntities(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function findArticleBody(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findArticleBody(item);
      if (found) return found;
    }
    return null;
  }
  const object = value as Record<string, unknown>;
  if (typeof object.articleBody === "string" && object.articleBody.trim().length >= 300) {
    return object.articleBody;
  }
  for (const child of Object.values(object)) {
    const found = findArticleBody(child);
    if (found) return found;
  }
  return null;
}

function capContext(paragraphs: string[], maxChars: number): string | null {
  const unique: string[] = [];
  const seen = new Set<string>();
  let length = 0;
  for (const paragraph of paragraphs) {
    const clean = paragraph.replace(/\s+/g, " ").trim();
    if (clean.length < 40) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (length + clean.length > maxChars) break;
    unique.push(clean);
    length += clean.length + 2;
  }
  return unique.length > 0 ? unique.join("\n\n") : null;
}

/** Extract factual source context without retaining navigation, ads, or markup.
 * JSON-LD articleBody wins; otherwise use paragraph text inside article/main. */
export function extractArticleContextFromHtml(html: string, maxChars = 16_000): string | null {
  const scripts = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const match of scripts) {
    try {
      const body = findArticleBody(JSON.parse(match[1]));
      if (body) return capContext(body.split(/\n{2,}/), maxChars);
    } catch {
      // Malformed publisher JSON-LD is common; continue to semantic HTML.
    }
  }

  const semantic =
    html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] ??
    html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ??
    html;
  const paragraphs = [...semantic.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((match) => stripTags(match[1]));
  return capContext(paragraphs, maxChars);
}
