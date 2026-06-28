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
  const prompt = `Rewrite each news HEADLINE in English at CEFR level ${level} (${guidance(level)}). Keep the meaning and the key facts, and make it clear and inviting for a language learner. Do not add facts. Return JSON exactly: {"headlines": ["...", "..."]} with exactly ${items.length} items in the same order as the input.\n\n${list}`;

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
    ? `You are writing a SHORT original news article for an English learner at CEFR level ${level} (${guidance(level)}). Base it ONLY on the facts in the headline and summary below, but write a NEW article in your own words — do NOT copy the summary's wording. 2 to 3 short paragraphs. Keep it accurate and neutral. Return JSON exactly: {"title": "a clear leveled headline", "paragraphs": ["...", "..."]}.\n\nHeadline: ${item.title}\nSummary: ${item.description}`
    : `You are writing a SHORT original news article for an English learner at CEFR level ${level} (${guidance(level)}). You only have the real headline below — no summary. Write a NEW 2 to 3 short paragraph article based on it. Stay GENERAL and accurate: explain what the headline is about and why it matters, but do NOT invent specific facts, numbers, quotes, names, or dates you are not certain of. Keep it neutral. Return JSON exactly: {"title": "a clear leveled headline", "paragraphs": ["...", "..."]}.\n\nHeadline: ${item.title}`;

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
