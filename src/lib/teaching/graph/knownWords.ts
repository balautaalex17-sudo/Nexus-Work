import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeWord } from "@/lib/teaching/words";
import type { VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";

// The Personal Language Graph read/write layer (U6 — the keystone table). Every
// call uses the REQUEST-SCOPED supabase client so RLS scopes rows to the
// authenticated user. Lemmatization is best-effort here (the normalized surface
// form); real AI lemmatization + SRS scheduling arrive in U7 on the same row.

export type { VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";

interface WordRow {
  lemma: string;
  display: string | null;
  status: WordStatus;
  gloss: string | null;
  first_context: string | null;
  created_at: string;
}

export interface SaveWordInput {
  word: string;
  gloss?: string | null;
  context?: string | null;
  articleId?: string | null;
}

/**
 * Save a word into the graph. Idempotent per (user, lemma): a re-save bumps
 * times_seen + last_seen and keeps the ORIGINAL first context, never duplicating
 * the row. Status starts at 'learning' (promotion to 'known' is the SRS's job, U7).
 */
export async function saveWord(
  supabase: SupabaseClient,
  userId: string,
  input: SaveWordInput,
): Promise<{ ok: true } | { error: string }> {
  const lemma = normalizeWord(input.word);
  if (!lemma) return { error: "Empty word." };
  const display = input.word.trim().slice(0, 80);
  const context = input.context?.trim().slice(0, 400) || null;
  const gloss = input.gloss?.trim() || null;

  const { data: existing } = await supabase
    .from("word_knowledge")
    .select("id, first_context, gloss, times_seen")
    .eq("user_id", userId)
    .eq("lemma", lemma)
    .maybeSingle<{ id: string; first_context: string | null; gloss: string | null; times_seen: number }>();

  if (existing) {
    const patch: Record<string, unknown> = {
      last_seen: new Date().toISOString(),
      times_seen: (existing.times_seen ?? 1) + 1,
    };
    if (gloss && !existing.gloss) patch.gloss = gloss;
    if (context && !existing.first_context) patch.first_context = context;
    const { error } = await supabase.from("word_knowledge").update(patch).eq("id", existing.id);
    if (error) return { error: error.message };
    return { ok: true };
  }

  const { error } = await supabase.from("word_knowledge").insert({
    user_id: userId,
    lemma,
    display,
    status: "learning",
    gloss,
    first_context: context,
    source_article_id: input.articleId ?? null,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

/** The learner's saved words (most recent first) + real counts for the tab. */
export async function getVocabulary(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ words: VocabularyWord[]; stats: VocabularyStats }> {
  const { data } = await supabase
    .from("word_knowledge")
    .select("lemma, display, status, gloss, first_context, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<WordRow[]>();

  const rows = data ?? [];
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const words: VocabularyWord[] = rows.map((r) => ({
    word: r.display ?? r.lemma,
    gloss: r.gloss ?? "",
    status: r.status,
    sentence: r.first_context ?? "",
  }));
  const stats: VocabularyStats = {
    known: rows.filter((r) => r.status === "known").length,
    learning: rows.filter((r) => r.status !== "known").length,
    thisWeek: rows.filter((r) => new Date(r.created_at).getTime() >= weekAgo).length,
  };
  return { words, stats };
}

/** Statuses for a set of lemmas (so the reader can mark already-saved words). */
export async function getWordStatuses(
  supabase: SupabaseClient,
  userId: string,
  lemmas: string[],
): Promise<Record<string, WordStatus>> {
  const uniq = Array.from(new Set(lemmas.map(normalizeWord).filter(Boolean)));
  if (uniq.length === 0) return {};
  const { data } = await supabase
    .from("word_knowledge")
    .select("lemma, status")
    .eq("user_id", userId)
    .in("lemma", uniq)
    .returns<{ lemma: string; status: WordStatus }[]>();
  const out: Record<string, WordStatus> = {};
  for (const r of data ?? []) out[r.lemma] = r.status;
  return out;
}
