"use client";

import { useEffect } from "react";

// On the landing, always open at the top. The browser's default scroll
// restoration re-anchors a reload to the previous scroll position; disable it
// and jump to the top on mount so a refresh starts at the top — which also lets
// the on-load entrance reveals play from the top where they're visible, instead
// of firing mid-page after a refresh. Renders nothing.
export function ScrollTop() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const toTop = () => window.scrollTo(0, 0);
    toTop();
    // Re-assert on the next frame to beat any late browser restoration that
    // runs after this effect (font/layout settle), and on `pageshow` so a
    // back/forward or bfcache restore can never reopen the page mid-scroll.
    const raf = requestAnimationFrame(toTop);
    window.addEventListener("pageshow", toTop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pageshow", toTop);
    };
  }, []);

  return null;
}
