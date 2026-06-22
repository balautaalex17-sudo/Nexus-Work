"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { examSchema, type Exam, type Exercise } from "@/lib/exercises/types";
import { generateFromText } from "@/lib/exercises/generateFromText";
import { assembleWordListPart1, WORD_LIST_SIZE } from "@/lib/exercises/wordListExercise";
import { generateContextualDrillAction } from "@/actions/practice";
import { runWithConcurrency } from "@/lib/concurrency";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { safeActionError } from "@/lib/errors";
import { OpenRouterError } from "@/lib/gemini/client";

const fromTextSchema = z.object({
  text: z.string().trim().min(120).max(4000),
  exam: examSchema,
  part: z.enum(["part5", "part2"]),
});

// Paste-your-own-text (roadmap 5.6): generate an exam exercise FROM the learner's
// passage. Returns a standard Exercise the client hands to the normal runner.
export async function generateFromTextAction(input: {
  text: string;
  exam: Exam;
  part: string;
}): Promise<{ exercise: Exercise } | { error: string }> {
  const parsed = fromTextSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Paste at least a short paragraph (120+ characters) and pick an exercise type." };
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims.sub) return { error: "Unauthorized" };

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const exercise = await generateFromText({
      text: parsed.data.text,
      exam: parsed.data.exam,
      part: parsed.data.part,
    });
    return { exercise };
  } catch (error) {
    if (error instanceof OpenRouterError) {
      return { error: safeActionError(error, "AI service unavailable. Try again.") };
    }
    return { error: safeActionError(error, "Could not build an exercise from that text. Try again.") };
  }
}

const wordListSchema = z.object({
  words: z.array(z.string()).min(1).max(60),
  exam: examSchema,
});

// Custom word-list drill (roadmap 5.7): generate one MC cloze sentence per word
// (reusing generateContextualDrillAction) and assemble 8 of them into a
// use_of_english_part1 Exercise. The client runs it through the normal flow, so
// it persists as a history attempt (KTD3/KTD4).
export async function generateWordListExerciseAction(input: {
  words: string[];
  exam: Exam;
}): Promise<{ exercise: Exercise } | { error: string }> {
  const parsed = wordListSchema.safeParse(input);
  if (!parsed.success) return { error: "Enter some words to drill." };

  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims.sub) return { error: "Unauthorized" };

    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    // Clean + case-insensitively dedupe, keeping the first casing seen.
    const seen = new Set<string>();
    const cleaned: string[] = [];
    for (const raw of parsed.data.words) {
      const w = raw.trim();
      if (!w || w.length > 40) continue;
      const key = w.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cleaned.push(w);
    }
    if (cleaned.length < WORD_LIST_SIZE) {
      return { error: `Enter at least ${WORD_LIST_SIZE} distinct words to drill.` };
    }
    const words = cleaned.slice(0, WORD_LIST_SIZE);

    const drills = await runWithConcurrency(words, 4, async (word) => {
      const res = await generateContextualDrillAction({ word, exam: parsed.data.exam, partType: "part1" });
      if ("error" in res) throw new Error(`Could not build a drill for "${word}".`);
      return { word, drill: res.drill };
    });

    const exercise = assembleWordListPart1(parsed.data.exam, drills);
    return { exercise };
  } catch (error) {
    if (error instanceof OpenRouterError) {
      return { error: safeActionError(error, "AI service unavailable. Try again.") };
    }
    return { error: safeActionError(error, "Could not build the vocabulary drill. Try again.") };
  }
}
