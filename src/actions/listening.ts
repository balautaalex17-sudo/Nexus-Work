"use server";

import { createClient } from "@/lib/supabase/server";
import { listeningPart1Zod } from "@/lib/exercises/types";
import { voiceForSpeaker } from "@/lib/listening/voices";
import { getOrCreateAudioUrl } from "@/lib/listening/audioCache";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";

const DEFAULT_MAX_CHARS = 6000;
// ElevenLabs free tier allows only 2 concurrent requests; 4 triggers 429
// "too many concurrent requests" on the cold synthesis of a full exercise.
// Configurable via ELEVENLABS_CONCURRENCY for paid tiers (starter 3, etc.).
const CONCURRENCY = (() => {
  const raw = Number(process.env.ELEVENLABS_CONCURRENCY ?? 2);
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
  // Validate — input is attacker-controlled from the client
  const parsed = listeningPart1Zod.safeParse(input);
  if (!parsed.success) {
    return { ok: false, reason: "invalid_input" };
  }
  const data = parsed.data;

  // Auth gate
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, reason: "unauthorized" };

  // Quota gate
  const quota = await consumeAiQuota();
  if (!quota.allowed) return { ok: false, reason: quotaErrorMessage(quota) };

  // Character cap — guard against cost-abuse via large payloads
  const maxChars = (() => {
    const raw = Number(process.env.ELEVENLABS_TTS_MAX_CHARS ?? DEFAULT_MAX_CHARS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_CHARS;
  })();

  const totalChars = data.extracts
    .flatMap((e) => e.lines)
    .reduce((sum, line) => sum + line.text.length, 0);

  if (totalChars > maxChars) {
    return { ok: false, reason: "char_cap" };
  }

  const modelId = process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2";

  // Flatten all (extractId, lineIndex, speaker, text) into a work list
  interface LineJob {
    lineKey: string;
    text: string;
    voiceId: string;
  }

  const jobs: LineJob[] = data.extracts.flatMap((extract) =>
    extract.lines.map((line, lineIndex) => {
      const speaker =
        extract.speakers.find((s) => s.id === line.speakerId) ?? {
          id: line.speakerId,
          role: "narrator",
        };
      return {
        lineKey: `${extract.id}:${lineIndex}`,
        text: line.text,
        // Use the voice baked in at generation time; fall back to the
        // deterministic pool for exercises generated before voiceId existed.
        voiceId:
          ("voiceId" in speaker && speaker.voiceId) ||
          voiceForSpeaker(speaker, extract.speakers),
      };
    }),
  );

  try {
    const urlResults = await runWithConcurrency(jobs, CONCURRENCY, (job) =>
      getOrCreateAudioUrl({ text: job.text, voiceId: job.voiceId, modelId }),
    );

    const urls: Record<string, string> = {};
    for (let i = 0; i < jobs.length; i++) {
      urls[jobs[i].lineKey] = urlResults[i];
    }

    return { ok: true, urls };
  } catch (error) {
    // Surface the real cause in server/Vercel runtime logs — the generic
    // reason below is all the client sees, which makes config gaps (missing
    // SUPABASE_SERVICE_ROLE_KEY / ELEVENLABS_API_KEY) hard to diagnose.
    console.error("ensureListeningAudioAction failed:", error);
    return { ok: false, reason: "synthesis_error" };
  }
}
