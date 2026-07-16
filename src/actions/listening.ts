"use server";

import { createClient } from "@/lib/supabase/server";
import { exerciseSchema } from "@/lib/exercises/types";
import { isListeningExercise } from "@/lib/listening/audioKeys";
import { collectListeningAudioJobs, type AudioJob } from "@/lib/listening/audioJobs";
import { getOrCreateAudioUrl, findCachedAudioUrl } from "@/lib/listening/audioCache";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { runWithConcurrency } from "@/lib/concurrency";

const DEFAULT_MAX_CHARS = 6000;
const MODEL_ID = "azure-neural";

// Azure F0 (free tier) synth latency measures ≈2s fixed + ~4.3ms/char, with
// ZERO 429 throttles observed across 24 cold synth calls at concurrency 4 AND
// 6 (measured 2026-07-16, active/listening-metrics.json). Default raised from
// the earlier folklore value of 2 to a still-conservative 4 — the key is
// shared across every user, and tts.ts still retries 429 with backoff as the
// safety net regardless. Configurable via AZURE_SPEECH_CONCURRENCY for paid tiers.
const CONCURRENCY = (() => {
  const raw = Number(process.env.AZURE_SPEECH_CONCURRENCY ?? 4);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 4;
})();

// HEAD-only cache lookups (findCachedAudioUrl) hit the Supabase Storage CDN,
// not Azure — they carry no synthesis cost, so they are safe to run at a much
// higher fan-out than actual synthesis. Not env-configurable: this bounds a
// per-request lookup burst, not shared-account synthesis load.
const LOOKUP_CONCURRENCY = 8;

export type EnsureListeningAudioResult =
  | { ok: true; urls: Record<string, string>; pending: string[]; failed: string[] }
  | { ok: false; reason: string };

export type WarmRemainingResult =
  | { ok: true; urls: Record<string, string>; failed: string[] }
  | { ok: false; reason: string };

interface GateOk {
  ok: true;
  jobs: AudioJob[];
}
interface GateFail {
  ok: false;
  reason: string;
}

/**
 * Shared validation for both actions below: schema + audio-bearing shape,
 * auth, AI quota, and the total-char cost cap. Returns the ordered job list
 * (see collectListeningAudioJobs) on success.
 */
async function runGates(input: unknown): Promise<GateOk | GateFail> {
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
    // Every ok:false gate logs — a silent early return here reproduces the
    // documented "audio failed with empty runtime logs" incident class.
    console.error(
      "listening audio gate: invalid_input",
      parsed.success ? parsed.data.type : parsed.error.issues[0]?.message,
    );
    return { ok: false, reason: "invalid_input" };
  }
  const data = parsed.data;

  // Auth gate. getClaims() verifies the JWT locally (no network round-trip),
  // unlike getUser(); middleware already validated the session. The audio bucket
  // is global, so only proof-of-auth is needed here.
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims?.sub) {
    console.error("listening audio gate: unauthorized");
    return { ok: false, reason: "unauthorized" };
  }

  // Quota gate
  const quota = await consumeAiQuota();
  if (!quota.allowed) {
    const reason = quotaErrorMessage(quota);
    console.error("listening audio gate: quota refused", reason);
    return { ok: false, reason };
  }

  // Character cap — guard against cost-abuse via large payloads
  const maxChars = (() => {
    const raw = Number(process.env.SPEECH_TTS_MAX_CHARS ?? DEFAULT_MAX_CHARS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_MAX_CHARS;
  })();

  const jobs = collectListeningAudioJobs(data);
  const totalChars = jobs.reduce((sum, job) => sum + job.text.length, 0);

  if (totalChars > maxChars) {
    console.error("listening audio gate: char_cap", { type: data.type, totalChars, maxChars });
    return { ok: false, reason: "char_cap" };
  }

  return { ok: true, jobs };
}

interface SettledJob {
  key: string;
  url: string | null;
}

/**
 * Synthesize every job at CONCURRENCY, fail-soft: a single job's synthesis
 * error is logged and recorded as a miss instead of discarding every other
 * job's durable success (the bug this replaces — one failed block used to
 * throw away N-1 good ones). Cache hits resolve near-instantly via
 * getOrCreateAudioUrl's own HEAD check, so this is also the "warm remaining"
 * workhorse.
 */
async function synthesizeJobsFailSoft(jobs: AudioJob[]): Promise<SettledJob[]> {
  return runWithConcurrency(jobs, CONCURRENCY, async (job): Promise<SettledJob> => {
    try {
      const url = await getOrCreateAudioUrl({
        text: job.text,
        voiceId: job.voiceId,
        modelId: MODEL_ID,
      });
      return { key: job.lineKey, url };
    } catch (error) {
      console.error(
        `ensureListeningAudioAction: synthesis failed for block ${job.lineKey}:`,
        error,
      );
      return { key: job.lineKey, url: null };
    }
  });
}

/**
 * scope "first": the fast path for progressive playback. HEAD-checks every
 * block concurrently (free — CDN, not Azure), synthesizes ONLY block 0 if it
 * isn't already cached, and returns immediately so the player can mount on
 * the first clip while the rest warm in the background via
 * warmRemainingListeningAudioAction.
 */
async function ensureFirstScope(jobs: AudioJob[]): Promise<EnsureListeningAudioResult> {
  if (jobs.length === 0) {
    return { ok: true, urls: {}, pending: [], failed: [] };
  }

  const cacheHits = await runWithConcurrency(jobs, LOOKUP_CONCURRENCY, (job) =>
    findCachedAudioUrl({ text: job.text, voiceId: job.voiceId, modelId: MODEL_ID }),
  );

  const urls: Record<string, string> = {};
  cacheHits.forEach((url, i) => {
    if (url) urls[jobs[i].lineKey] = url;
  });

  const first = jobs[0];
  const failed: string[] = [];
  if (!urls[first.lineKey]) {
    try {
      urls[first.lineKey] = await getOrCreateAudioUrl({
        text: first.text,
        voiceId: first.voiceId,
        modelId: MODEL_ID,
      });
    } catch (error) {
      console.error(
        "ensureListeningAudioAction (scope=first) failed synthesizing block 0:",
        error,
      );
      // Don't discard the cache hits we already found: with any URL in hand
      // the client can still degrade per segment (and warm-remaining retries
      // block 0 anyway — a later success supersedes this failure mark).
      if (Object.keys(urls).length === 0) {
        return { ok: false, reason: "synthesis_error" };
      }
      failed.push(first.lineKey);
    }
  }

  const pending = jobs
    .map((job) => job.lineKey)
    .filter((key) => !urls[key] && !failed.includes(key));

  return { ok: true, urls, pending, failed };
}

/**
 * scope "full" (default, back-compat with the old all-or-nothing behavior's
 * CALLERS — but fail-soft internally): synthesizes every job and returns
 * whatever succeeded plus which keys failed, rather than discarding all
 * durable successes because one block errored.
 */
async function ensureFullScope(jobs: AudioJob[]): Promise<EnsureListeningAudioResult> {
  if (jobs.length === 0) {
    return { ok: true, urls: {}, pending: [], failed: [] };
  }

  const settled = await synthesizeJobsFailSoft(jobs);

  const urls: Record<string, string> = {};
  const failed: string[] = [];
  for (const { key, url } of settled) {
    if (url) urls[key] = url;
    else failed.push(key);
  }

  if (failed.length === jobs.length) {
    console.error("ensureListeningAudioAction (scope=full): every block failed to synthesize");
    return { ok: false, reason: "synthesis_error" };
  }

  return { ok: true, urls, pending: [], failed };
}

export async function ensureListeningAudioAction(
  input: unknown,
  opts?: { scope?: "first" | "full" },
): Promise<EnsureListeningAudioResult> {
  const gate = await runGates(input);
  if (!gate.ok) return gate;

  return opts?.scope === "first" ? ensureFirstScope(gate.jobs) : ensureFullScope(gate.jobs);
}

/**
 * Warms every block not yet cached, fail-soft, for callers that already
 * mounted playback off ensureListeningAudioAction({ scope: "first" }) and now
 * want the remainder ready in the background. Idempotent by construction —
 * getOrCreateAudioUrl's HEAD check makes an already-warm block a no-op call.
 */
export async function warmRemainingListeningAudioAction(
  input: unknown,
): Promise<WarmRemainingResult> {
  const gate = await runGates(input);
  if (!gate.ok) return gate;
  const { jobs } = gate;

  if (jobs.length === 0) {
    return { ok: true, urls: {}, failed: [] };
  }

  const settled = await synthesizeJobsFailSoft(jobs);

  const urls: Record<string, string> = {};
  const failed: string[] = [];
  for (const { key, url } of settled) {
    if (url) urls[key] = url;
    else failed.push(key);
  }

  return { ok: true, urls, failed };
}
