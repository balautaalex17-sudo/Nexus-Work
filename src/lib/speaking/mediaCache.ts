import "server-only";

import crypto from "crypto";
import { synthesizeSpeech } from "@/lib/elevenlabs/client";
import { createAdminClient } from "@/lib/supabase/admin";

// Public, content-addressed cache for reusable speaking assets: examiner TTS
// clips and Part 2 generated photos. Same approach as the listening audio cache
// (lib/listening/audioCache.ts) — HEAD the CDN URL, synthesize/generate on miss,
// upload once, serve the stable public URL to everyone. Candidate recordings do
// NOT go here (they are per-user and live in the private speaking-recordings
// bucket); only non-sensitive, reusable assets belong in this cache.
const BUCKET = "speaking-media";

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function normalize(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function publicUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return `${base}/storage/v1/object/public/${BUCKET}/${path}`;
}

interface CacheParams {
  hashInput: string; // stable identity of the asset (already model-scoped below)
  ext: string; // "mp3" | "png"
  contentType: string; // "audio/mpeg" | "image/png"
  kind: "tts" | "image";
  model: string;
  charCount?: number;
  produce: () => Promise<ArrayBuffer>;
}

async function getOrCreateMedia({
  hashInput,
  ext,
  contentType,
  kind,
  model,
  charCount,
  produce,
}: CacheParams): Promise<string> {
  const hash = sha256(`${kind}|${model}|${hashInput}`);
  const path = `${hash}.${ext}`;
  const url = publicUrl(path);

  // Cache hit: HEAD the public CDN URL — no bytes downloaded, no API call.
  const head = await fetch(url, { method: "HEAD" });
  if (head.ok) return url;

  // Cache miss: produce the bytes (synthesize / generate) and upload once.
  const bytes = await produce();

  const admin = createAdminClient();
  const { error } = await admin.storage.from(BUCKET).upload(path, bytes, {
    contentType,
    upsert: true,
  });
  if (error) {
    throw new Error(`Speaking media upload failed: ${error.message}`);
  }

  // Best-effort metadata upsert for cost/observability (non-critical).
  void (async () => {
    try {
      await admin.from("speaking_media").upsert({
        hash,
        kind,
        model,
        char_count: charCount ?? null,
        last_used_at: new Date().toISOString(),
      });
    } catch {
      // ignore
    }
  })();

  return url;
}

/** Stable public CDN URL for an examiner TTS line (synthesized once). */
export async function getOrCreateExaminerAudioUrl({
  text,
  voiceId,
  modelId,
}: {
  text: string;
  voiceId: string;
  modelId: string;
}): Promise<string> {
  return getOrCreateMedia({
    hashInput: `${voiceId}|${normalize(text)}`,
    ext: "mp3",
    contentType: "audio/mpeg",
    kind: "tts",
    model: modelId,
    charCount: text.length,
    produce: () => synthesizeSpeech({ text, voiceId, modelId }),
  });
}

/**
 * Stable public CDN URL for a generated exam photo. `produce` returns the image
 * bytes (the caller owns the image-gen API call); the cache keys on the prompt
 * so the same scene description is generated once.
 */
export async function getOrCreateImageUrl({
  prompt,
  model,
  produce,
}: {
  prompt: string;
  model: string;
  produce: () => Promise<ArrayBuffer>;
}): Promise<string> {
  return getOrCreateMedia({
    hashInput: normalize(prompt),
    ext: "png",
    contentType: "image/png",
    kind: "image",
    model,
    produce,
  });
}
