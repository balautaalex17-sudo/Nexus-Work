import "server-only";

import webpush from "web-push";

// Thin web-push wrapper (Phase F / U11). Configured lazily from the VAPID env
// vars (set by the user in Vercel). Returns a coarse status so the dispatcher can
// prune dead endpoints (410/404) without crashing the run.

let configured = false;

function configure(): boolean {
  if (configured) return true;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:proiectnss@gmail.com", pub, priv);
  configured = true;
  return true;
}

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

export type SendResult = "ok" | "expired" | "error";

export async function sendPush(subscription: unknown, payload: PushPayload): Promise<SendResult> {
  if (!configure()) return "error";
  try {
    await webpush.sendNotification(
      subscription as webpush.PushSubscription,
      JSON.stringify(payload),
    );
    return "ok";
  } catch (err) {
    const code = (err as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) return "expired"; // gone — caller deletes it
    console.error("[push] sendPush failed", code, err);
    return "error";
  }
}
