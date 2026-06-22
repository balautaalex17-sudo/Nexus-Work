"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { examSchema, type Exam, type Exercise } from "@/lib/exercises/types";
import { generateFromText } from "@/lib/exercises/generateFromText";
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
