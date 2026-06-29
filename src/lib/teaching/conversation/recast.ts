import "server-only";

import { chatJson } from "@/lib/gemini/client";
import type { Recast } from "@/lib/teaching/feedTypes";
import { THEORY_TOPIC_IDS } from "@/lib/teaching/theory/types";

const TOPIC_IDS = THEORY_TOPIC_IDS as readonly string[];

// Build ONE gentle recast from the learner's spoken turns (Phase E / KTD4): pick
// the single most useful correction and return it as a said->natural diff with a
// short friendly note. Best-effort — returns null when there is nothing worth
// correcting or the model fails, so the surface degrades to praise only.

function recastSignal(): AbortSignal {
  const ms = Number(process.env.AI_RECAST_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

export async function buildRecast(candidateUtterances: string[]): Promise<Recast | null> {
  const text = candidateUtterances.map((s) => s.trim()).filter(Boolean).join(" ");
  if (text.length < 8) return null;

  const prompt = [
    "You are a kind language coach. Below is what an English learner SAID OUT LOUD during a friendly conversation.",
    'Pick the SINGLE most useful correction (a grammar slip or unnatural phrasing). If their English is already fine, return {"none": true}.',
    'Return strict JSON exactly: {"said": "<short phrase they actually said, containing the error>", "wrong": "<exact substring of said that is wrong>", "natural": "<the natural way to say that whole phrase>", "note": "<one short, friendly sentence explaining the fix>", "topic": "<grammar topic id, or null>"}.',
    "Keep `said` short (just the clause with the error, not the whole speech). `wrong` MUST be an exact substring of `said`. Do not invent errors.",
    `For "topic", classify the grammar point of the correction as EXACTLY ONE of these ids, or null if none fits: ${TOPIC_IDS.join(", ")}.`,
    `Learner said: ${JSON.stringify(text)}`,
  ].join("\n");

  try {
    const out = await chatJson<{
      none?: boolean;
      said?: string;
      wrong?: string;
      natural?: string;
      note?: string;
      topic?: string | null;
    }>({ prompt, temperature: 0.2, maxTokens: 400, signal: recastSignal() });

    if (out.none || !out.said || !out.natural) return null;
    const said = String(out.said);
    const wrong = String(out.wrong ?? "");
    const natural = String(out.natural).trim();
    const note = String(out.note ?? "").trim();
    if (!natural) return null;
    // Only keep a topic that is a real taxonomy id (deterministic deep-link).
    const topic = typeof out.topic === "string" && TOPIC_IDS.includes(out.topic) ? out.topic : undefined;

    const spans: Recast["said"] = [];
    const idx = wrong ? said.indexOf(wrong) : -1;
    if (idx >= 0 && wrong) {
      if (idx > 0) spans.push({ text: said.slice(0, idx), type: "keep" });
      spans.push({ text: wrong, type: "wrong" });
      if (idx + wrong.length < said.length) spans.push({ text: said.slice(idx + wrong.length), type: "keep" });
    } else {
      spans.push({ text: said, type: "keep" });
    }
    return { said: spans, natural, note, topic };
  } catch (error) {
    console.error("[recast] buildRecast failed", error);
    return null;
  }
}
