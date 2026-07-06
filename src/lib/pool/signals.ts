// Collects the caller's personalization signal bundle for pool fit scoring.
// All three lookups run CONCURRENTLY, each individually caught to an empty
// default (doc-review fix #4) — a slow or failed signal can never erode the
// <1s serve, it only makes the pick less personal. Reads are one-way
// teaching→exam crossings approved as KTD3; the exam-history read keeps the
// mode='exam' seam filter like every other exam aggregate.

import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { normalizeMistakeLog } from "@/lib/exercises/mistakeLog";
import type { Exam, PartId } from "@/lib/exercises/types";
import { EMPTY_SIGNALS, type FitSignals } from "@/lib/pool/poolFit";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

const HISTORY_ROWS = 20;
const MAX_LEARNING_LEMMAS = 200;

async function weakGrammarAndAccuracy(
  supabase: ServerSupabase,
  userId: string,
  exam: Exam,
  part: PartId,
): Promise<{ weakGrammar: string[]; partAccuracy: number | null }> {
  try {
    const { data } = await supabase
      .from("history")
      .select("score, max_score, mistake_log")
      .eq("user_id", userId)
      .eq("exam", exam)
      .eq("part", part)
      .eq("mode", "exam")
      .order("created_at", { ascending: false })
      .limit(HISTORY_ROWS);
    if (!data || data.length === 0) return { weakGrammar: [], partAccuracy: null };

    let score = 0;
    let max = 0;
    const weak = new Set<string>();
    for (const row of data) {
      score += Number(row.score ?? 0);
      max += Number(row.max_score ?? 0);
      for (const entry of normalizeMistakeLog(row.mistake_log)) {
        if (!entry.resolvedAt && entry.pattern) {
          weak.add(entry.pattern.category);
          weak.add(entry.pattern.label);
        }
      }
    }
    return {
      weakGrammar: Array.from(weak),
      partAccuracy: max > 0 ? score / max : null,
    };
  } catch {
    return { weakGrammar: [], partAccuracy: null };
  }
}

async function learningLemmas(supabase: ServerSupabase, userId: string): Promise<string[]> {
  try {
    const { data } = await supabase
      .from("word_knowledge")
      .select("lemma")
      .eq("user_id", userId)
      .eq("status", "learning")
      .limit(MAX_LEARNING_LEMMAS);
    return (data ?? []).map((row) => row.lemma as string);
  } catch {
    return [];
  }
}

async function interestTopics(supabase: ServerSupabase, userId: string): Promise<string[]> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle();
    const prefs = (data?.preferences ?? {}) as { learn?: { topic?: string } };
    const topic = typeof prefs.learn?.topic === "string" ? prefs.learn.topic.trim() : "";
    return topic ? [topic] : [];
  } catch {
    return [];
  }
}

export async function collectFitSignals(
  supabase: ServerSupabase,
  userId: string,
  exam: Exam,
  part: PartId,
): Promise<FitSignals> {
  try {
    const [history, lemmas, topics] = await Promise.all([
      weakGrammarAndAccuracy(supabase, userId, exam, part),
      learningLemmas(supabase, userId),
      interestTopics(supabase, userId),
    ]);
    return {
      weakGrammar: history.weakGrammar,
      learningLemmas: lemmas,
      interestTopics: topics,
      partAccuracy: history.partAccuracy,
    };
  } catch {
    return EMPTY_SIGNALS;
  }
}
