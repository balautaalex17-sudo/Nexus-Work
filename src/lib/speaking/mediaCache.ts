import "server-only";

import crypto from "crypto";
import { resolveSpeechPlan, type SpeechContentType } from "@/lib/speech/profiles";
import { synthesizeSpeech } from "@/lib/speech/tts";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "speaking-media";
const inFlight = new Map<string, Promise<string>>();

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function normalizeImagePrompt(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function publicUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return `${base}/storage/v1/object/public/${BUCKET}/${path}`;
}

interface CacheParams {
  hashInput: string;
  ext: "mp3" | "png";
  contentType: "audio/mpeg" | "image/png";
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
  const existing = inFlight.get(path);
  if (existing) return existing;

  const pending = (async () => {
    const head = await fetch(url, { method: "HEAD" });
    if (head.ok) return url;

    const bytes = await produce();
    const admin = createAdminClient();
    const { error } = await admin.storage.from(BUCKET).upload(path, bytes, {
      contentType,
      upsert: true,
    });
    if (error) throw new Error(`Speaking media upload failed: ${error.message}`);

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
        // Metadata is non-critical.
      }
    })();
    return url;
  })().finally(() => {
    if (inFlight.get(path) === pending) inFlight.delete(path);
  });
  inFlight.set(path, pending);
  return pending;
}

/** Stable public CDN URL for a reusable spoken line. */
export async function getOrCreateExaminerAudioUrl({
  text,
  voiceId,
  locale,
  contentType = "speaking_prompt",
}: {
  text: string;
  voiceId?: string;
  locale?: string;
  contentType?: SpeechContentType;
  modelId?: string;
}): Promise<string> {
  const plan = resolveSpeechPlan({ text, voiceId, locale, contentType });
  return getOrCreateMedia({
    hashInput: plan.cacheIdentity,
    ext: "mp3",
    contentType: "audio/mpeg",
    kind: "tts",
    model: plan.model,
    charCount: plan.text.length,
    produce: () => synthesizeSpeech({ text, voiceId, locale, contentType }),
  });
}

/** Stable public CDN URL for a generated exam photo. */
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
    hashInput: normalizeImagePrompt(prompt),
    ext: "png",
    contentType: "image/png",
    kind: "image",
    model,
    produce,
  });
}
