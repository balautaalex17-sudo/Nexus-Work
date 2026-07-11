import "server-only";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { exerciseSchema, type Exam, type Exercise, type PartId } from "@/lib/exercises/types";

// Dev-only AI mock for load simulation. When a request carries the
// `x-ai-mock: 1` header (only the local load generator sends it),
// generateExerciseAction skips the real OpenRouter call and replays one of the
// caller's own stored exercises from `history` — zero AI spend, shape-correct
// by construction (the row already passed exerciseSchema on the way in), and a
// realistic artificial latency so the simulated "generation" feels like one.
//
// Never active in production (NODE_ENV gate) and never active for normal
// browsing (browsers don't send the header).

const fixtureCache = new Map<string, Exercise[]>();

export async function maybeMockExercise(
  supabase: SupabaseClient,
  exam: Exam,
  part: PartId,
): Promise<{ exercise: Exercise } | { error: string } | null> {
  if (process.env.NODE_ENV === "production") return null;
  let wantsMock = false;
  try {
    wantsMock = (await headers()).get("x-ai-mock") === "1";
  } catch {
    // headers() unavailable (e.g. called outside a request scope) — no mock.
    return null;
  }
  if (!wantsMock) return null;

  const key = `${exam}|${part}`;
  let pool = fixtureCache.get(key);
  if (!pool) {
    const { data } = await supabase
      .from("history")
      .select("exercise")
      .eq("exam", exam)
      .eq("part", part)
      .order("created_at", { ascending: false })
      .limit(8);
    pool = (data ?? [])
      .map((row) => exerciseSchema.safeParse(row.exercise))
      .filter((p) => p.success)
      .map((p) => p.data);
    // Only cache non-empty pools so a fixture generated later is picked up
    // without a server restart.
    if (pool.length > 0) fixtureCache.set(key, pool);
  }

  if (pool.length === 0) {
    return {
      error: `AI mock: no stored ${exam}/${part} attempt to replay — do one real generation with this account first.`,
    };
  }

  // Realistic model latency (~0.9-2s) so simulated generations load-shape like
  // real ones without holding CPU (pure timer, the event loop stays free).
  await new Promise((r) => setTimeout(r, 900 + Math.random() * 1100));
  return { exercise: pool[Math.floor(Math.random() * pool.length)] };
}
