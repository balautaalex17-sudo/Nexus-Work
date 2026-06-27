"use client";

import { useEffect, useState } from "react";
import { BellRinging, Check, X } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/Card";
import { pushSupported, subscribeToPush } from "@/lib/teaching/push/client";

// Re-engagement opt-in (Phase F) — surfaced as a gentle, dismissible banner.
// Wired to the real PushManager.subscribe + VAPID flow. Honest copy (no fake
// urgency), one-tap dismiss. Self-hides where push isn't available (iOS Safari
// outside the installed PWA, unsupported browsers, or already-granted/denied).

type State = "prompt" | "loading" | "on" | "dismissed" | "blocked";

export function PushOptIn() {
  const [state, setState] = useState<State>("dismissed");

  useEffect(() => {
    if (!pushSupported()) return; // stays dismissed (hidden)
    // Don't re-nag once granted/denied at the browser level.
    const perm = typeof Notification !== "undefined" ? Notification.permission : "denied";
    if (perm === "granted") setState("on");
    else if (perm === "denied") setState("dismissed");
    else setState("prompt");
  }, []);

  if (state === "dismissed") return null;

  if (state === "on") {
    return (
      <Card tone="stone" shapeIndex={2} className="flex items-center gap-3">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#5D7052] text-white">
          <Check size={18} weight="bold" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-[#45403A]">
          Reminders on. We’ll nudge you in the evening only if your streak is about to slip.
        </p>
      </Card>
    );
  }

  async function enable() {
    setState("loading");
    const outcome = await subscribeToPush();
    if (outcome === "ok") setState("on");
    else if (outcome === "denied") setState("blocked");
    else setState("dismissed"); // unsupported / error → quietly hide
  }

  return (
    <Card tone="sand" shapeIndex={4} className="relative">
      <button
        type="button"
        onClick={() => setState("dismissed")}
        aria-label="Dismiss"
        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-[#78786C] transition-colors hover:bg-black/5"
      >
        <X size={16} weight="bold" aria-hidden />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#C18C5D] text-white">
          <BellRinging size={20} weight="fill" aria-hidden />
        </span>
        <div>
          <p className="font-display text-lg font-bold text-[#2C2C24]">Never lose your streak</p>
          <p className="mt-0.5 text-sm text-[#45403A]">
            {state === "blocked"
              ? "Notifications are blocked. Turn them on for this site in your browser settings, then try again."
              : "One gentle evening reminder, only when your streak is actually at risk. Off any time."}
          </p>
          {state !== "blocked" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={enable} disabled={state === "loading"} className="submit-btn">
                {state === "loading" ? "Turning on…" : "Turn on reminders"}
              </button>
              <button type="button" onClick={() => setState("dismissed")} className="begin-button">
                Not now
              </button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
