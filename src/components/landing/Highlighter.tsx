"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// A hand-drawn highlighter-marker stroke behind a phrase, drawn on scroll-in —
// a zero-dep equivalent of magicui's Highlighter ("highlight" action, usually
// built on rough-notation + framer-motion) that reuses this codebase's own
// "draws on scroll" technique (see .flow-path / lm-connector-draw): an SVG
// path with stroke-dashoffset animated to 0, not a JS/motion-lib dependency.
// Self-contained IntersectionObserver, fires once, mirrors Reveal.tsx.

type HighlighterColor = "clay" | "moss";

const STROKE: Record<HighlighterColor, string> = {
  clay: "var(--secondary)",
  moss: "var(--primary)",
};

interface HighlighterProps {
  children: ReactNode;
  color?: HighlighterColor;
  className?: string;
}

export function Highlighter({ children, color = "clay", className }: HighlighterProps) {
  const ref = useRef<HTMLSpanElement>(null);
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
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <span ref={ref} className={cn("hl-mark", className)}>
      <svg
        aria-hidden
        className={cn("hl-mark-svg", shown && "in")}
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
      >
        <path
          d="M2,7 C20,4.5 40,9 58,6 C74,3.5 88,7.5 98,5.5"
          fill="none"
          stroke={STROKE[color]}
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="hl-mark-text">{children}</span>
    </span>
  );
}
