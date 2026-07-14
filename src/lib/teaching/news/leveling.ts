import "server-only";

import { chatJson } from "@/lib/gemini/client";
import type { ArticleBlock } from "@/lib/teaching/feedTypes";
import { blocksToParagraphs, cleanStrings, normalizeBlocks } from "./bodyBlocks";
import type { RawNewsItem } from "./provider";

// AI leveling (KTD1/KTD6). Reuses the OpenRouter chatJson call. We write an
// ORIGINAL leveled retelling from the real headline + summary — never copy the
// provider's text. Headlines are leveled in one batched call (cheap, at feed
// time); the body is leveled on demand when the article is opened (cached).

const LEVEL_GUIDANCE: Record<string, string> = {
  A1: "very simple: short present-tense sentences and the ~500 most common words",
  A2: "simple: short sentences, common everyday words, basic past tense",
  B1: "clear and straightforward: common words, simple linking, mostly familiar structures",
  B2: "natural but accessible: a good range of vocabulary and varied sentences, no rare idioms",
  C1: "rich and nuanced, but still clear",
  C2: "sophisticated and idiomatic",
};

function guidance(level: string): string {
  return LEVEL_GUIDANCE[level] ?? LEVEL_GUIDANCE.B1;
}

export interface LeveledHeadline {
  headline: string;
  /** 0..1 interestingness (specific + substantive + fresh; anti-sensational). */
  interest: number;
}

function clamp01(n: unknown): number {
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x)) return 0.5;
  return Math.min(1, Math.max(0, x));
}

/**
 * Level a batch of headlines AND score how interesting each story is in ONE call
 * (A2 — no extra round-trip). Returns leveled titles + interest in input order.
 * On any failure, degrades to the original headlines at a neutral 0.5 interest
 * (ranking then falls back to photo-first via the bounded photo penalty).
 */
export async function levelHeadlines(
  items: RawNewsItem[],
  level: string,
  language = "English",
  model?: string,
): Promise<LeveledHeadline[]> {
  if (items.length === 0) return [];
  const list = items
    .map((it, i) => `${i + 1}. ${it.title}${it.description ? `\n   (summary: ${it.description.slice(0, 200)})` : ""}`)
    .join("\n");
  const prompt = `For each news item below: (1) rewrite the HEADLINE in clear ${language} at CEFR level ${level} (${guidance(level)}), and (2) rate how INTERESTING and worth-reading the story is for a curious learner.

HEADLINE rules: KEEP the single most interesting concrete detail — the name, place, number, or surprising fact that makes the story worth reading — and lead with it. Simplify the WORDS to the level, but NEVER flatten a headline into something generic (do not turn "NASA rover finds strange rock on Mars" into "Scientists study space"). Short and punchy. CRITICAL: keep the claim EXACTLY as strong as the original — never overstate or sensationalize it ("organic molecules" is NOT "signs of life"; "may" stays "may"). Do not add facts.

INTEREST score (0.0-1.0) is based ONLY on: SPECIFICITY (concrete named people/places/numbers/events → higher; vague/generic → lower), SUBSTANCE (a real development, finding, or consequence → higher; fluff, promo, listicle, opinion roundup → lower), and FRESHNESS (a current concrete event → higher). A SENSATIONAL, clickbait, or overstated framing is a STRONG NEGATIVE signal — score it LOW even if it sounds exciting. Routine wire copy and generic roundups score low; a specific, substantive, fresh story scores high.

Return JSON exactly: {"items": [{"headline": "...", "interest": 0.0}, ...]} with exactly ${items.length} entries in the same order as the input.\n\n${list}`;

  try {
    const out = await chatJson<{ items?: { headline?: string; interest?: number }[] }>({
      prompt,
      model,
      temperature: 0.4,
      maxTokens: 1200,
    });
    const arr = out.items;
    if (Array.isArray(arr) && arr.length === items.length) {
      return arr.map((x, i) => ({
        headline: String(x?.headline ?? items[i].title).trim() || items[i].title,
        interest: clamp01(x?.interest),
      }));
    }
  } catch (error) {
    console.error("[leveling] levelHeadlines failed", error);
  }
  // Graceful: original headlines at neutral interest → photo-first ranking.
  return items.map((it) => ({ headline: it.title, interest: 0.5 }));
}

export interface LeveledBody {
  title: string;
  /** Canonical flat text — the gloss/harvest/conversation seams read ONLY this.
   *  Always populated (derived from blocks on new rows; stored as-is on old). */
  paragraphs: string[];
  /** Structured layout blocks (portal reader). Absent on old cached rows. */
  blocks?: ArticleBlock[];
  /** 2-3 key takeaways for the "In brief" card. */
  keyPoints?: string[];
  /** 3-6 short related-topic tags in the content language. */
  tags?: string[];
}

// Level-appropriate STRUCTURE guidance. Beginners get plain short paragraphs;
// B1+ gets the magazine shape (sections, one list, an optional real quote).
function structureGuidance(level: string): string {
  if (level === "A1" || level === "A2") {
    return `Structure: 3 to 5 short "p" paragraphs. You MAY include ONE simple "ul" list with 2-3 very short items. Do NOT use "h2" or "quote" blocks.`;
  }
  return `Structure: an opening "p" paragraph that hooks the reader, then 1-2 short SECTIONS — each an "h2" heading block followed by one or two "p" paragraphs. Include ONE "ul" list of 3-5 short, concrete facts where it genuinely helps. Include a "quote" block ONLY if the summary contains an actual quoted or clearly attributed statement (set "by" to the speaker); NEVER invent a quotation — omit the quote block if the source has none.`;
}

/**
 * Level one article's body from its headline + summary (an original retelling),
 * as a STRUCTURED magazine body: layout blocks + key points + topic tags, plus
 * the flat `paragraphs` every existing seam keeps reading (KTD1).
 */
export async function levelArticleBody(
  item: { title: string; description: string },
  level: string,
  language = "English",
  model?: string,
): Promise<LeveledBody> {
  const hasSummary = item.description.trim().length >= 30;
  const shape = `Return JSON exactly: {"title": "a clear, specific leveled headline (in ${language}) that keeps the hook", "blocks": [{"t": "p", "text": "..."}, {"t": "h2", "text": "..."}, {"t": "ul", "items": ["...", "..."]}, {"t": "quote", "text": "...", "by": "..."}], "keyPoints": ["...", "...", "..."], "tags": ["...", "..."]}. "keyPoints" = 2-3 one-sentence takeaways of YOUR article (in ${language}, at the same level). "tags" = 3-6 SHORT related-topic tags in ${language} (1-3 words each: the subject, key entities, the field).`;
  const prompt = hasSummary
    ? `You are writing a SHORT, engaging news article IN ${language} for a learner at CEFR level ${level} (${guidance(level)}). Base it ONLY on the facts in the headline and summary below, but write a NEW article in your own words — do NOT copy the summary's wording. OPEN with the most interesting or surprising fact to hook the reader (a strong first line), then give the key details and why it matters. ${structureGuidance(level)} Write everything in ${language}. Accurate and neutral — engaging, never sensational. Use ONLY the facts, names, numbers, and quotes present in the headline and summary; do NOT invent product names, version numbers, figures, quotes, dates, or any other specifics the source does not state. If a detail is uncertain, stay general rather than guessing. ${shape}\n\nHeadline: ${item.title}\nSummary: ${item.description}`
    : `You are writing a SHORT, engaging news article IN ${language} for a learner at CEFR level ${level} (${guidance(level)}). You only have the real headline below — no summary. Write a NEW short article based on it. OPEN with what makes this interesting or why it matters (a strong first line), then explain. ${structureGuidance(level)} Stay GENERAL and accurate: do NOT invent specific facts, numbers, quotes, names, or dates you are not certain of (and do NOT use a "quote" block at all). Engaging but neutral. Write everything in ${language}. ${shape}\n\nHeadline: ${item.title}`;

  const out = await chatJson<{
    title?: string;
    blocks?: unknown;
    paragraphs?: string[];
    keyPoints?: unknown;
    tags?: unknown;
  }>({
    prompt,
    model,
    temperature: 0.5,
    maxTokens: 1400,
  });

  let blocks = normalizeBlocks(out.blocks);
  if (blocks.length === 0 && Array.isArray(out.paragraphs)) {
    // Model fell back to the old shape — accept it as plain paragraphs.
    blocks = out.paragraphs
      .map((p) => String(p ?? "").trim())
      .filter(Boolean)
      .map((text) => ({ t: "p", text }) as ArticleBlock);
  }
  const paragraphs = blocksToParagraphs(blocks);
  if (paragraphs.length === 0) throw new Error("Leveling produced no paragraphs.");

  return {
    title: (out.title ?? item.title).trim(),
    paragraphs,
    blocks,
    keyPoints: cleanStrings(out.keyPoints, 3, 220),
    tags: cleanStrings(out.tags, 6, 40),
  };
}
