import "server-only";

import crypto from "crypto";
import { synthesizeSpeech } from "@/lib/elevenlabs/client";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "listening-audio";

function hashKey(modelId: string, voiceId: string, text: string): string {
  const normalized = text.toLowerCase().trim().replace(/\s+/g, " ");
  return crypto
    .createHash("sha256")
    .update(`${modelId}|${voiceId}|${normalized}`)
    .digest("hex");
}

function publicUrl(hash: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return `${base}/storage/v1/object/public/${BUCKET}/${hash}.mp3`;
}

interface GetOrCreateParams {
  text: string;
  voiceId: string;
  modelId: string;
}

/**
 * Returns a stable public CDN URL for the given (model, voice, text) tuple.
 * On a cache hit: zero API calls, returns immediately.
 * On a miss: synthesizes via ElevenLabs, uploads to Supabase Storage, returns URL.
 */
export async function getOrCreateAudioUrl({
  text,
  voiceId,
  modelId,
}: GetOrCreateParams): Promise<string> {
  const hash = hashKey(modelId, voiceId, text);
  const url = publicUrl(hash);

  // Cache hit: HEAD the public CDN URL — no bytes downloaded, no API call
  const headRes = await fetch(url, { method: "HEAD" });
  if (headRes.ok) return url;

  // Cache miss: synthesize and upload
  const audioBuffer = await synthesizeSpeech({ text, voiceId, modelId });

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(BUCKET)
    .upload(`${hash}.mp3`, audioBuffer, {
      contentType: "audio/mpeg",
      upsert: true,
    });

  if (error) {
    throw new Error(`Audio cache upload failed: ${error.message}`);
  }

  // Best-effort metadata upsert for cost observability
  void (async () => {
    try {
      await admin.from("listening_audio").upsert({
        hash,
        voice_id: voiceId,
        model: modelId,
        char_count: text.length,
        last_used_at: new Date().toISOString(),
      });
    } catch {
      // ignore — metadata is non-critical
    }
  })();

  return url;
}
