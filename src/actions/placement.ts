"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { scorePlacement, type PlacementResult } from "@/lib/placement/scoring";
import { safeActionError } from "@/lib/errors";

const placementSchema = z.object({
  answers: z.record(z.string(), z.string()),
});
export type PlacementInput = z.infer<typeof placementSchema>;

/**
 * Score the light placement test and save the estimated CEFR level to the
 * caller's profile. Only writes `cefr_level` (minimal write surface); RLS scopes
 * the upsert to the authenticated user. Returns the result for the result screen.
 */
export async function submitPlacementAction(
  input: PlacementInput,
): Promise<{ ok: true; result: PlacementResult } | { error: string }> {
  const parsed = placementSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid submission. Please try again." };
  }

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    const email = claimsData?.claims.email;
    if (!userId) return { error: "Unauthorized" };

    const result = scorePlacement(parsed.data.answers);

    const row: Record<string, unknown> = {
      id: userId,
      cefr_level: result.level,
      updated_at: new Date().toISOString(),
    };
    // email is NOT NULL with no default — include it for the insert edge case
    // where no profile row exists yet.
    if (email) row.email = email;

    const { error } = await supabase.from("profiles").upsert(row, { onConflict: "id" });
    if (error) {
      return { error: safeActionError(error, "Could not save your level. Try again.") };
    }

    revalidatePath("/settings");
    revalidatePath("/dashboard/diagnostics");
    return { ok: true, result };
  } catch (error) {
    return { error: safeActionError(error, "Could not score the placement test. Try again.") };
  }
}
