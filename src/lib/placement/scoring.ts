import { z } from "zod";
import { cefrSchema } from "@/lib/profile/types";

// One runtime schema validates the JSON saved in Supabase before any result is
// trusted by placement, diagnostics, or study-plan code.
export const placementResultSchema = z.object({
  level: cefrSchema,
  correctCount: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  breakdown: z.array(
    z.object({
      level: cefrSchema,
      correct: z.number().int().nonnegative(),
      total: z.number().int().positive(),
    }),
  ),
  // Placement honestly measures only reading plus grammar/vocabulary. The other
  // diagnostic skills must continue to come from graded exam history.
  perSkillReadiness: z.array(
    z.object({
      skill: z.enum(["reading", "use-of-english"]),
      accuracyPct: z.number().int().min(0).max(100),
    }),
  ),
});

export type PlacementResult = z.infer<typeof placementResultSchema>;
