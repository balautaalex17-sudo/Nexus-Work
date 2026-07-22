import "server-only";

import crypto from "crypto";
import { resolveSpeechPlan, type SpeechContentType } from "@/lib/speech/profiles";
import { synthesizeSpeech } from "@/lib/speech/tts";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "listening-audio";
const inFlight = new Map<string, Promise<string>>();

function hashKey(identity: string): string {
  return crypto.createHash("sha256").update(identity).digest("hex");
}

function publicUrl(hash: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return `${base}/storage/v1/object/public/${BUCKET}/${hash}.mp3`;
}

export interface AudioIdentity {
  text: string;
  voiceId?: string;
  locale: string;
  contentType: SpeechContentType;
}

function resolveAudioIdentity(identity: AudioIdentity) {
  const plan = resolveSpeechPlan(identity);
  const hash = hashKey(plan.cacheIdentity);
  return { hash, url: publicUrl(hash), plan };
}

async function createAudio(identity: AudioIdentity): Promise<string> {
  const { hash, url, plan } = resolveAudioIdentity(identity);
  const headRes = await fetch(url, { method: "HEAD" });
  if (headRes.ok) return url;

  const audioBuffer = await synthesizeSpeech(identity);
  const admin = createAdminClient();
  const { error } = await admin.storage.from(BUCKET).upload(`${hash}.mp3`, audioBuffer, {
    contentType: "audio/mpeg",
    upsert: true,
  });
  if (error) throw new Error(`Audio cache upload failed: ${error.message}`);

  void (async () => {
    try {
      await admin.from("listening_audio").upsert({
        hash,
        voice_id: plan.voice,
        model: plan.model,
        char_count: plan.text.length,
        last_used_at: new Date().toISOString(),
      });
    } catch {
      // Metadata is useful for cost observability but never blocks playback.
    }
  })();
  return url;
}

/** Return a stable CDN URL and collapse simultaneous misses into one request. */
export async function getOrCreateAudioUrl(identity: AudioIdentity): Promise<string> {
  const { hash } = resolveAudioIdentity(identity);
  const existing = inFlight.get(hash);
  if (existing) return existing;

  const pending = createAudio(identity).finally(() => {
    if (inFlight.get(hash) === pending) inFlight.delete(hash);
  });
  inFlight.set(hash, pending);
  return pending;
}

/** HEAD-check a versioned, locale-specific clip without triggering synthesis. */
export async function findCachedAudioUrl(identity: AudioIdentity): Promise<string | null> {
  const { url } = resolveAudioIdentity(identity);
  try {
    const headRes = await fetch(url, { method: "HEAD" });
    return headRes.ok ? url : null;
  } catch {
    return null;
  }
}
