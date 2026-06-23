"use server";

import { createClient } from "@/lib/supabase/server";
import { exerciseSchema } from "@/lib/exercises/types";
import { isListeningExercise } from "@/lib/listening/audioKeys";
import { collectListeningAudioJobs } from "@/lib/listening/audioJobs";
import { getOrCreateAudioUrl } from "@/lib/listening/audioCache";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";

const DEFAULT_MAX_CHARS = 6000;
// Azure F0 (free) caps transactions per second; bursting the cold synthesis of a
// full exercise triggers 429 "throttle". Keep concurrency low (2); the TTS client
// retries 429 with backoff. Configurable via AZURE_SPEECH_CONCURRENCY for paid tiers.
const CONCURRENCY = (() => {
  const raw = Number(process.env.AZURE_SPEECH_CONCURRENCY ?? 2);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 2;
})();

type EnsureResult =
  | { ok: true; urls: Record<string, string> }
  | { ok: false; reason: string };

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const runners = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
    while (true) {
      const current = cursor++;
      if (current >= items.length) return;
      results[current] = await worker(items[current], current);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function ensureListeningAudioAction(
  input: unknown,
): Promise<EnsureResult> {
  // Validate — input is attacker-controlled from the client. Any listening part
  // is accepted, plus the TOEFL integrated writing task (a writing_part1 carrying
  // a lecture in integratedSource); the shared collector derives the work list
  // from its shape (listeningSegments handles the writing_part1 lecture segment).
  const parsed = exerciseSchema.safeParse(input);
  const hasAudio =
    parsed.success &&
    (isListeningExercise(parsed.data) ||
      (parsed.data.type === "writing_part1" && !!parsed.data.integratedSource) ||
      parsed.data.type === "toefl_speaking_integrated");
  if (!parsed.success || !hasAudio) {
    return { ok: false, reason: "invalid_input" };
  }
  const data = parsed.data;

  // Auth gate. getClaims() verifies the JWT locally (no network round-trip),
  // unlike getUser(); middleware already validated the session. The audio bucket
  // is global, so only proof-of-auth is needed here.
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) return { ok: false, reason: "unauthorized" };

  // Quota gate
  const quota = await consumeAiQuota();
  if (!quota.allowed) return { ok: false, reason: quotaErrorMessage(quota) };

  // Character cap — guard against cost-abuse via large payloads
  const maxChars = (() => {
    const raw = Number(process.env.SPEECH_TTS_MAX_CHARS ?? DEFAULT_MAX_CHARS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_CHARS;
  })();

  const jobs = collectListeningAudioJobs(data);
  const totalChars = jobs.reduce((sum, job) => sum + job.text.length, 0);

  if (totalChars > maxChars) {
    return { ok: false, reason: "char_cap" };
  }

  const modelId = "azure-neural";

  try {
    const urlResults = await runWithConcurrency(jobs, CONCURRENCY, (job) =>
      getOrCreateAudioUrl({ text: job.text, voiceId: job.voiceId, modelId }),
    );

    const urls: Record<string, string> = {};
    jobs.forEach((job, i) => {
      urls[job.lineKey] = urlResults[i];
    });

    return { ok: true, urls };
  } catch (error) {
    // Surface the real cause in server/Vercel runtime logs — the generic
    // reason below is all the client sees, which makes config gaps (missing
    // SUPABASE_SERVICE_ROLE_KEY / AZURE_SPEECH_KEY) hard to diagnose.
    console.error("ensureListeningAudioAction failed:", error);
    return { ok: false, reason: "synthesis_error" };
  }
}
