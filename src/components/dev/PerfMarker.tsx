"use client";

import { useEffect } from "react";
import { DEV_PERF, recordSinceInteraction, type PerfCategory } from "@/lib/perf/store";

// A content-ready beacon. Mount it inside content that renders AFTER an async
// server step (e.g. the generated exercise, the leveled article). On mount it
// records the elapsed time from the user's last click to now, so the sample
// reflects click -> content-visible (the real "how fast did it generate"),
// not just click -> loading-skeleton.
//
// Callers only render it when NODE_ENV !== production; the store also no-ops in
// prod, so it is doubly inert there.
export function PerfMarker({ label, category }: { label: string; category: PerfCategory }) {
  useEffect(() => {
    if (!DEV_PERF) return;
    recordSinceInteraction(label, category);
    // Run once per mount; a fresh mount = a fresh generation (routes remount on
    // key/param change), so no dependency array churn is wanted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
