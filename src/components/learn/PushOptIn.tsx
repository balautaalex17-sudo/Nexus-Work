"use client";

import { useState } from "react";
import { BellRinging, Check, X } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/Card";

// Re-engagement opt-in (L5) — surfaced at peak dopamine (after a win). In the
// shell this just toggles a confirmation; wired to PushManager.subscribe + the
// VAPID flow later. Honest copy (no fake urgency), one-tap dismiss.

export function PushOptIn() {
  const [state, setState] = useState<"prompt" | "on" | "dismissed">("prompt");

  if (state === "dismissed") return null;

  if (state === "on") {
    return (
      <Card tone="stone" shapeIndex={2} className="flex items-center gap-3">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-[#5D7052] text-white">
          <Check size={18} weight="bold" aria-hidden />
        </span>
        <p className="text-sm font-semibold text-[#45403A]">
          Reminders on. We’ll nudge you in the evening if your streak is about to slip.
        </p>
      </Card>
    );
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
            One gentle evening reminder, only when your streak is actually at risk. Off any time.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setState("on")} className="submit-btn">
              Turn on reminders
            </button>
            <button type="button" onClick={() => setState("dismissed")} className="begin-button">
              Not now
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
