"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

// A paper-level countdown driven by the SERVER-stamped deadline (KTD4): a
// refresh recomputes remaining time from `deadlineAt`, so the clock can't be
// reset by reloading. Fires `onExpire` exactly once when it hits zero.
function remainingSec(deadlineAt: string): number {
  const ms = new Date(deadlineAt).getTime() - Date.now();
  return Math.max(0, Math.round(ms / 1000));
}

export function MockTimer({
  deadlineAt,
  onExpire,
}: {
  deadlineAt: string;
  onExpire: () => void;
}) {
  const t = useTranslations("practice.runner");
  const [secs, setSecs] = useState(() => remainingSec(deadlineAt));
  const firedRef = useRef(false);

  useEffect(() => {
    const tick = () => {
      const left = remainingSec(deadlineAt);
      setSecs(left);
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true;
        onExpire();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadlineAt, onExpire]);

  const mm = Math.floor(secs / 60);
  const ss = secs % 60;
  const low = secs <= 60;

  return (
    <span
      className={`font-display text-lg font-bold tabular-nums ${low ? "text-[#A85448]" : "text-[#183F73]"}`}
      aria-label={t("timeRemaining")}
    >
      {mm}:{ss.toString().padStart(2, "0")}
    </span>
  );
}
