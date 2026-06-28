"use client";

import { useEffect, useRef, useState } from "react";

// Native-app "hide the top chrome on scroll-down, reveal it on scroll-up" hook.
// Returns `hidden` — true while the user is scrolling down past `threshold`,
// false near the top or while scrolling up. rAF-throttled + passive listener so
// it's cheap. Callers translate their sticky bar off the top when `hidden`.
export function useHideOnScroll(threshold = 80): boolean {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY.current;
        if (y < threshold) {
          setHidden(false); // always show near the top
        } else if (delta > 4) {
          setHidden(true); // scrolling down → hide
        } else if (delta < -4) {
          setHidden(false); // scrolling up → reveal
        }
        lastY.current = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return hidden;
}
