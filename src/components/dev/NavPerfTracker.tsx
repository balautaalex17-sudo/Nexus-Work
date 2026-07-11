"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  DEV_PERF,
  getInteractionAt,
  markInteraction,
  recordSinceInteraction,
  setPerfEnabled,
  type PerfCategory,
} from "@/lib/perf/store";

// Mounted once in the (app) shell (dev only). Two jobs:
//   1. Stamp the start of every user gesture (capture-phase pointerdown), so the
//      store knows "when did the user click".
//   2. On each route commit (pathname change), record the switch latency —
//      click -> new route committed. For heavy generated routes this commits at
//      the loading skeleton, so it measures switch RESPONSIVENESS; the true
//      generation time is captured separately by <PerfMarker> inside the content.
//
// Renders nothing. The parent only mounts it when NODE_ENV !== production.

function categorize(pathname: string): { label: string; category: PerfCategory } {
  // /practice/{exam}/{part} -> an exercise route (2 dynamic segments).
  const practice = pathname.match(/^\/practice\/([^/]+)\/([^/]+)/);
  if (practice) return { label: `switch -> ${practice[1]}/${practice[2]}`, category: "nav" };
  if (pathname.startsWith("/learn/read/")) return { label: "switch -> article", category: "nav" };
  if (pathname.startsWith("/learn")) return { label: "switch -> learn", category: "nav" };
  if (pathname === "/") return { label: "switch -> home", category: "nav" };
  const seg = pathname.replace(/^\//, "").split("/")[0] || "root";
  return { label: `switch -> ${seg}`, category: "nav" };
}

export function NavPerfTracker() {
  const pathname = usePathname();
  const prevPath = useRef<string | null>(null);

  // This component is only mounted for the allowed account (server-gated in the
  // layout), so mounting it is the signal to turn recording on.
  useEffect(() => {
    setPerfEnabled(true);
    return () => setPerfEnabled(false);
  }, []);

  useEffect(() => {
    if (!DEV_PERF) return;
    const onDown = () => markInteraction();
    document.addEventListener("pointerdown", onDown, { capture: true });
    document.addEventListener("keydown", onDown, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("keydown", onDown, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!DEV_PERF) return;
    // Skip the initial mount — there was no click to measure from.
    if (prevPath.current !== null && prevPath.current !== pathname) {
      const startedAt = getInteractionAt();
      if (startedAt !== null) {
        const { label, category } = categorize(pathname);
        recordSinceInteraction(label, category);
      }
    }
    prevPath.current = pathname;
  }, [pathname]);

  return null;
}
