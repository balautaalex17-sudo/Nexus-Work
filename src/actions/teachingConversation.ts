"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { examSchema, type Exam, type SpeakingExercise } from "@/lib/exercises/types";
import type { ConversationResult } from "@/lib/teaching/feedTypes";
import { getOrLevelArticle } from "@/lib/teaching/news/feed";
import { buildConversationSeed } from "@/lib/teaching/conversation/seed";
import { buildRecast } from "@/lib/teaching/conversation/recast";
import { getDueReviews, getGraphStats } from "@/lib/teaching/graph/knownWords";
import { extractWords } from "@/lib/teaching/words";
import { recordSessionAction } from "@/actions/teachingEngagement";

// Phase E — the live "Talk about this" conversation. The live loop reuses the
// speaking stack unchanged (Speaking.tsx + speakingOpeningAction/speakingTurnAction
// on a synthesized speaking_part1 seed); the grade persists with mode='teaching'
// (gradeSpeakingAction's mode flag) so it stays out of every exam analytic. Here
// we build the seed and, on completion, derive the recast + reward.

async function resolveExam(supabase: Awaited<ReturnType<typeof createClient>>, userId: string): Promise<Exam> {
  const { data } = await supabase
    .from("profiles")
    .select("target_exam")
    .eq("id", userId)
    .maybeSingle<{ target_exam: string | null }>();
  const parsed = examSchema.safeParse(data?.target_exam);
  return parsed.success ? parsed.data : "FCE";
}

/** Build an article-seeded conversation (the examiner becomes a chat partner). */
export async function startConversationAction(
  articleId: string,
): Promise<{ seed: SpeakingExercise } | { error: string }> {
  if (!z.string().min(10).max(80).safeParse(articleId).success) return { error: "Invalid article." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const article = await getOrLevelArticle(articleId);
    if (!article) return { error: "Article not found." };

    const [exam, dueReviews] = await Promise.all([
      resolveExam(supabase, userId),
      // Scoped to the article's own content language — a due Spanish word
      // shouldn't surface as a discussion prompt in an English conversation.
      getDueReviews(supabase, userId, new Date(), 6, article.language),
    ]);

    const dueWords = dueReviews.map((r) => r.word).filter(Boolean).slice(0, 3);
    const seed = buildConversationSeed(
      { title: article.title, paragraphs: article.paragraphs },
      dueWords,
      exam,
    );
    return { seed };
  } catch (error) {
    return { error: safeActionError(error, "Could not start the conversation.") };
  }
}

interface StoredTurn {
  role: "examiner" | "candidate" | "peer";
  text: string;
}

/**
 * After a graded conversation: derive the recast from the persisted transcript and
 * record the session (real streak + reward). One call per completed conversation.
 */
export async function completeConversationAction(
  attemptId: string,
): Promise<{ result: ConversationResult } | { error: string }> {
  if (!z.string().uuid().safeParse(attemptId).success) return { error: "Invalid attempt." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: row } = await supabase
      .from("history")
      .select("user_answers")
      .eq("id", attemptId)
      .eq("user_id", userId)
      .maybeSingle<{ user_answers: { transcript?: StoredTurn[] } | null }>();

    const transcript = row?.user_answers?.transcript ?? [];
    const candidate = transcript.filter((t) => t.role === "candidate").map((t) => t.text);

    // Recast + reward inputs in parallel.
    const [recast, savedRes, graph] = await Promise.all([
      buildRecast(candidate),
      supabase
        .from("word_knowledge")
        .select("lemma")
        .eq("user_id", userId)
        .in("status", ["learning", "known"])
        .limit(2000)
        .returns<{ lemma: string }[]>(),
      getGraphStats(supabase, userId),
    ]);

    // "Words you used": saved words that appeared in what the learner said.
    const saved = new Set((savedRes.data ?? []).map((r) => r.lemma));
    const used = new Set<string>();
    for (const utterance of candidate) {
      for (const w of extractWords(utterance)) if (saved.has(w)) used.add(w);
    }

    const recorded = await recordSessionAction({
      wordsLearned: used.size,
      wordsKnownAfter: graph.known,
    });
    if ("error" in recorded) return { error: recorded.error };

    const r = recorded.result.reward;
    return {
      result: {
        recast,
        reward: {
          wordsLearned: r.wordsLearned,
          wordsKnownAfter: r.wordsKnownAfter,
          streakAfter: r.streakAfter,
          milestone: r.milestone,
          praise: r.praise,
        },
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not finish the conversation.") };
  }
}
