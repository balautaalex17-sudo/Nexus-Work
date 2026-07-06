// Fill-time metadata for fit scoring. Two sources, per plan KTD6:
// - vocab_lemmas: DETERMINISTIC — the shared teaching tokenizer over the
//   exercise's text content (no AI call, no cost).
// - difficulty + grammar_focus: ONE small classify call, constrained to the
//   theory-topic vocabulary. Best-effort: any failure returns nulls and the
//   row is still inserted (missing metadata just scores 0 in poolFit).

import "server-only";

import { chatJson } from "@/lib/gemini/client";
import { extractWords } from "@/lib/teaching/words";
import { THEORY_TOPIC_IDS } from "@/lib/teaching/theory/types";
import type { Exam, Exercise } from "@/lib/exercises/types";

/** Recursively collect content-bearing strings (skips ids/letters/urls). */
function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    // Content strings are sentences/passages; short tokens (option letters,
    // ids, voice names) and URLs carry no vocabulary signal.
    if (value.length >= 20 && !value.startsWith("http")) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      if (key === "voiceId" || key === "id" || key === "imageUrl") continue;
      collectStrings(nested, out);
    }
  }
}

const MAX_LEMMAS = 80;

export function extractVocabLemmas(exercise: Exercise): string[] {
  const chunks: string[] = [];
  collectStrings(exercise, chunks);
  return extractWords(chunks.join(" ")).slice(0, MAX_LEMMAS);
}

export interface PoolClassification {
  difficulty: "support" | "standard" | "stretch" | null;
  grammarFocus: string[] | null;
}

const CLASSIFY_TIMEOUT_MS = 10000;

export async function classifyPoolMetadata(
  exercise: Exercise,
  exam: Exam,
): Promise<PoolClassification> {
  try {
    const sample: string[] = [];
    collectStrings(exercise, sample);
    const excerpt = sample.join("\n").slice(0, 4000);
    const parsed = await chatJson<{ difficulty?: string; grammar_focus?: string[] }>({
      prompt: [
        `You are tagging a generated ${exam} exam exercise for an item bank.`,
        `Exercise type: ${exercise.type}. Content excerpt:`,
        excerpt,
        "",
        `1. "difficulty": within this exam's level, is the item gentler than typical ("support"), typical ("standard"), or harder than typical ("stretch")?`,
        `2. "grammar_focus": the 1-3 grammar/lexis areas the item most tests, chosen ONLY from: ${THEORY_TOPIC_IDS.join(", ")}.`,
        `Reply with ONLY this JSON object: {"difficulty":"support|standard|stretch","grammar_focus":["..."]}`,
      ].join("\n"),
      temperature: 0,
      maxTokens: 200,
      signal: AbortSignal.timeout(CLASSIFY_TIMEOUT_MS),
    });
    const difficulty =
      parsed.difficulty === "support" || parsed.difficulty === "standard" || parsed.difficulty === "stretch"
        ? parsed.difficulty
        : null;
    const allowed = new Set<string>(THEORY_TOPIC_IDS);
    const grammarFocus = Array.isArray(parsed.grammar_focus)
      ? parsed.grammar_focus.filter((t): t is string => typeof t === "string" && allowed.has(t)).slice(0, 3)
      : null;
    return { difficulty, grammarFocus: grammarFocus && grammarFocus.length > 0 ? grammarFocus : null };
  } catch (error) {
    console.warn("[pool] metadata classify failed (row ships untagged)", {
      message: error instanceof Error ? error.message : String(error),
    });
    return { difficulty: null, grammarFocus: null };
  }
}
