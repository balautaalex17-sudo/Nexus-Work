import "server-only";

import { chatJson } from "@/lib/gemini/client";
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

/** Level a batch of headlines in ONE call. Returns leveled titles in input order. */
export async function levelHeadlines(items: RawNewsItem[], level: string): Promise<string[]> {
  if (items.length === 0) return [];
  const list = items.map((it, i) => `${i + 1}. ${it.title}`).join("\n");
  const prompt = `Rewrite each news HEADLINE in clear English at CEFR level ${level} (${guidance(level)}). Make it SPECIFIC and curiosity-sparking, like a great news feed: KEEP the single most interesting concrete detail — the name, place, number, or surprising fact that makes the story worth reading — and lead with it. Simplify the WORDS to the level, but NEVER flatten a headline into something generic (e.g. do not turn "NASA rover finds strange rock on Mars" into "Scientists study space"). Keep it short and punchy. CRITICAL: keep the claim EXACTLY as strong as the original — never overstate or sensationalize it (e.g. "organic molecules" is NOT "signs of life"; "may" stays "may"). Do not add facts. Return JSON exactly: {"headlines": ["...", "..."]} with exactly ${items.length} items in the same order as the input.\n\n${list}`;

  try {
    const out = await chatJson<{ headlines?: string[] }>({ prompt, temperature: 0.4, maxTokens: 800 });
    const h = out.headlines;
    if (Array.isArray(h) && h.length === items.length) {
      return h.map((x, i) => String(x ?? items[i].title).trim() || items[i].title);
    }
  } catch (error) {
    console.error("[leveling] levelHeadlines failed", error);
  }
  // Graceful: fall back to the original headlines.
  return items.map((it) => it.title);
}

export interface LeveledBody {
  title: string;
  paragraphs: string[];
}

/** Level one article's body from its headline + summary (an original retelling). */
export async function levelArticleBody(
  item: { title: string; description: string },
  level: string,
): Promise<LeveledBody> {
  const hasSummary = item.description.trim().length >= 30;
  const prompt = hasSummary
    ? `You are writing a SHORT, engaging news article for an English learner at CEFR level ${level} (${guidance(level)}). Base it ONLY on the facts in the headline and summary below, but write a NEW article in your own words — do NOT copy the summary's wording. OPEN with the most interesting or surprising fact to hook the reader (a strong first line), then give the key details and why it matters. 2 to 3 short paragraphs. Accurate and neutral — engaging, never sensational or invented. Return JSON exactly: {"title": "a clear, specific leveled headline that keeps the hook", "paragraphs": ["...", "..."]}.\n\nHeadline: ${item.title}\nSummary: ${item.description}`
    : `You are writing a SHORT, engaging news article for an English learner at CEFR level ${level} (${guidance(level)}). You only have the real headline below — no summary. Write a NEW 2 to 3 short paragraph article based on it. OPEN with what makes this interesting or why it matters (a strong first line), then explain. Stay GENERAL and accurate: do NOT invent specific facts, numbers, quotes, names, or dates you are not certain of. Engaging but neutral. Return JSON exactly: {"title": "a clear, specific leveled headline that keeps the hook", "paragraphs": ["...", "..."]}.\n\nHeadline: ${item.title}`;

  const out = await chatJson<{ title?: string; paragraphs?: string[] }>({
    prompt,
    temperature: 0.5,
    maxTokens: 1000,
  });
  const paragraphs = Array.isArray(out.paragraphs)
    ? out.paragraphs.map((p) => String(p).trim()).filter(Boolean)
    : [];
  if (paragraphs.length === 0) throw new Error("Leveling produced no paragraphs.");
  return { title: (out.title ?? item.title).trim(), paragraphs };
}
