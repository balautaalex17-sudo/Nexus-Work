"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { DEV_PERF, getSamples, subscribe } from "@/lib/perf/store";

// A tiny fixed dev badge (bottom-left) showing the most recent timing and
// linking to the full /dev/perf dashboard. Only mounted in dev by the parent;
// also self-guards on DEV_PERF.
function fmt(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
}

export function DevPerfPill() {
  const samples = useSyncExternalStore(subscribe, getSamples, () => getSamples());
  if (!DEV_PERF) return null;
  const last = samples[0];

  return (
    <Link
      href="/dev/perf"
      title="Open the local perf dashboard"
      className="fixed bottom-3 left-3 z-[60] flex items-center gap-2 rounded-full border border-[#DED8CF] bg-[#FEFEFA]/95 px-3 py-1.5 text-xs font-bold text-[#45403A] shadow-soft backdrop-blur-md transition-colors hover:border-[#5D7052]/60"
    >
      <span className="h-2 w-2 rounded-full bg-[#5D7052]" aria-hidden />
      <span className="tabular-nums">
        {last ? `${last.category} ${fmt(last.ms)}` : "perf"}
      </span>
    </Link>
  );
}
