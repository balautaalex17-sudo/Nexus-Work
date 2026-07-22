import "server-only";

import { chatJson, generationModelFor } from "@/lib/gemini/client";
import { learnLangName } from "@/lib/teaching/language";

// AI-derived subtopic display names for the topic portal's "Explore by category"
// band. ONE cheap call per (topic, language), cached in a module Map (warm Fluid
// instances reuse it; a cold instance re-spends one small call). Returns null on
// anything questionable — the band simply hides (never a broken/fabricated row).

const TTL_MS = 24 * 60 * 60 * 1000;
const FAIL_TTL_MS = 4 * 60 * 60 * 1000; // retry sooner after a failure
const cache = new Map<string, { at: number; ttl: number; value: string[] | null }>();

export async function getSubtopics(topic: string, language: string): Promise<string[] | null> {
  const key = `${topic.toLowerCase().trim()}|${language}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < hit.ttl) return hit.value;

  try {
    const langName = learnLangName(language);
    const out = await chatJson<{ subtopics?: unknown }>({
      model: generationModelFor(0),
      prompt: `A learner explores news about "${topic}". Give 5 SUBTOPIC display names within this subject (SHORT, 1-3 words each, written in ${langName}) that a news portal would use as category cards — concrete subdivisions of "${topic}", not synonyms of it. Example for "Space": Planets, Astronomy, Missions, Technology, Rockets. Return JSON exactly: {"subtopics": ["...", "...", "...", "...", "..."]}.`,
      temperature: 0.4,
      maxTokens: 200,
    });
    const subs = Array.isArray(out.subtopics)
      ? out.subtopics
          .map((s) => String(s ?? "").trim())
          .filter((s) => s.length > 0 && s.length <= 30)
          .slice(0, 5)
      : [];
    const value = subs.length >= 3 ? subs : null;
    cache.set(key, { at: Date.now(), ttl: value ? TTL_MS : FAIL_TTL_MS, value });
    return value;
  } catch {
    cache.set(key, { at: Date.now(), ttl: FAIL_TTL_MS, value: null });
    return null;
  }
}
