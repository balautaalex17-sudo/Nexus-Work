import "server-only";

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

// Proxy a news image into our Storage bucket so the strict CSP (img-src allows
// only *.supabase.co) never has to permit arbitrary news domains. Content-hash
// keyed, same HEAD-CDN → miss → upload pattern as audioCache. Returns null on any
// failure (the card then uses its gradient fallback).

const BUCKET = "leveled-content";
const IMAGE_CACHE_HEAD_TIMEOUT_MS = 1_500;
const IMAGE_SOURCE_TIMEOUT_MS = 3_000;

function publicUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  return `${base}/storage/v1/object/public/${BUCKET}/${path}`;
}

export async function cacheNewsImage(srcUrl: string | null): Promise<string | null> {
  if (!srcUrl) return null;
  try {
    const hash = crypto.createHash("sha256").update(srcUrl).digest("hex");
    const path = `news/${hash}`;
    const url = publicUrl(path);

    // Cache hit — HEAD the CDN URL (no bytes).
    const head = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(IMAGE_CACHE_HEAD_TIMEOUT_MS),
    });
    if (head.ok) return url;

    // Cache miss — fetch the source image and upload.
    const res = await fetch(srcUrl, {
      signal: AbortSignal.timeout(IMAGE_SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > 6_000_000) return null;

    const admin = createAdminClient();
    const { error } = await admin.storage.from(BUCKET).upload(path, buf, { contentType, upsert: true });
    if (error) return null;
    return url;
  } catch {
    return null;
  }
}
