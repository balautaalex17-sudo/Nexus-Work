import { subscribeAction, unsubscribeAction } from "@/actions/push";

// Client-side push subscription (Phase F / U11). Runs the PushManager.subscribe
// flow with the VAPID public key, then persists the subscription. Browser-only —
// every entry point guards for support. iOS delivers push ONLY inside the
// installed PWA (the manifest already ships), so on iOS Safari this returns
// 'unsupported' until the app is added to the Home Screen.

export type SubscribeOutcome = "ok" | "unsupported" | "denied" | "error";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  // Allocate on a fresh ArrayBuffer so the type is Uint8Array<ArrayBuffer>
  // (assignable to BufferSource — the documented strict-TS fix in this repo).
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export async function subscribeToPush(): Promise<SubscribeOutcome> {
  if (!pushSupported()) return "unsupported";
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) return "error";
  try {
    const reg = await navigator.serviceWorker.ready;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return "denied";

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });
    }
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const res = await subscribeAction({ subscription: sub.toJSON() as never, timezone });
    return "error" in res ? "error" : "ok";
  } catch {
    return "error";
  }
}

export async function unsubscribeFromPush(): Promise<void> {
  if (!pushSupported()) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await unsubscribeAction(sub.endpoint);
      await sub.unsubscribe();
    }
  } catch {
    /* non-fatal */
  }
}
