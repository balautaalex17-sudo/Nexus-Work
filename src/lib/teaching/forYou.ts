import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { WordStatus } from "@/lib/teaching/feedTypes";
import { buildForYouTopics, type TopicSignal } from "@/lib/teaching/forYouTopics";

export type { DerivedTopic } from "@/lib/teaching/forYouTopics";

// Derive the learner's "For you" topics from existing signals — NO extra AI call
// (the per-topic angle expansion already happens inside getFeed via expandQueries).
// All reads use the REQUEST-SCOPED client: word_knowledge is RLS-by-user;
// leveled_articles is a shared authenticated-read cache (no write here). Pure
// read — no migration. Ranking/ordering lives in the import-free forYouTopics.ts.

const ROW_LIMIT = 150; // recent word_knowledge rows to scan
const ARTICLE_LIMIT = 50; // distinct articles to weight

export async function deriveForYouTopics(
  supabase: SupabaseClient,
  userId: string,
  knownInterest?: string | null | Promise<string | null>,
) {
  // Callers that already load the profile pass its interest here. The interest
  // and word-history reads start together instead of forming a DB waterfall.
  const interestPromise =
    knownInterest === undefined
      ? supabase
          .from("profiles")
          .select("preferences")
          .eq("id", userId)
          .maybeSingle<{ preferences: { learn?: { topic?: string } } | null }>()
          .then(({ data: prof }) => prof?.preferences?.learn?.topic?.trim() || null)
      : Promise.resolve(knownInterest).then((interest) => interest?.trim() || null);

  // Articles the learner read (harvested 'new' words carry source_article_id) or
  // saved a word from (learning/known) — newest first.
  const wordKnowledgePromise = supabase
    .from("word_knowledge")
    .select("source_article_id, status, last_seen")
    .eq("user_id", userId)
    .not("source_article_id", "is", null)
    .order("last_seen", { ascending: false })
    .limit(ROW_LIMIT)
    .returns<{ source_article_id: string; status: WordStatus; last_seen: string | null }[]>();
  const [interest, { data: wk }] = await Promise.all([interestPromise, wordKnowledgePromise]);

  // One entry per distinct article (a saved word upgrades the article to "saved").
  const articleSaved = new Map<string, boolean>();
  for (const r of wk ?? []) {
    const id = r.source_article_id;
    if (!id) continue;
    const isSaved = r.status === "learning" || r.status === "known";
    if (!articleSaved.has(id)) articleSaved.set(id, isSaved);
    else if (isSaved) articleSaved.set(id, true);
  }
  const ids = [...articleSaved.keys()].slice(0, ARTICLE_LIMIT);

  const signals: TopicSignal[] = [];
  if (ids.length > 0) {
    const { data: arts } = await supabase
      .from("leveled_articles")
      .select("id, topic")
      .in("id", ids)
      .returns<{ id: string; topic: string }[]>();
    for (const a of arts ?? []) {
      const t = a.topic?.trim();
      if (t) signals.push({ topic: t, saved: articleSaved.get(a.id) ?? false });
    }
  }

  return buildForYouTopics(interest, signals);
}
