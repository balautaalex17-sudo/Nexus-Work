"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// A scroll-triggered entrance: the child starts hidden (`.reveal-up`) and rises
// in once it scrolls into view (IntersectionObserver adds `.in`). Pure CSS does
// the motion; under prefers-reduced-motion the CSS shows it immediately. Fires
// once, then disconnects. `delay` cascades siblings via --reveal-delay.

interface RevealProps {
  children: ReactNode;
  /** Seconds of entrance delay, for staggering sibling reveals. */
  delay?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <div
      ref={ref}
      className={cn("reveal-up", shown && "in", className)}
      style={{ "--reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
