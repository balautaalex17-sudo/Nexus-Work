"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// The value loop in one glance — replaces the plain skills bar. Four steps
// (generated -> marked -> explained -> remembered), each an icon + label +
// sublabel, cascading in (60ms stagger) when the strip scrolls into view.
// Self-contained IntersectionObserver; reduced-motion shows them immediately.

const FEATURES: { label: string; sub: string; icon: ReactNode }[] = [
  {
    label: "Generated in seconds",
    sub: "A fresh paper, never a repeat",
    icon: (
      <>
        <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
      </>
    ),
  },
  {
    label: "Marked instantly",
    sub: "The moment you finish",
    icon: (
      <>
        <path d="M20 6 9 17l-5-5" />
      </>
    ),
  },
  {
    label: "Explained clearly",
    sub: "Why, not just what",
    icon: (
      <>
        <path d="M9 18h6M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V18h6v-1.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" />
      </>
    ),
  },
  {
    label: "Mistakes remembered",
    sub: "So you never repeat them",
    icon: (
      <>
        <path d="M6 2h12a1 1 0 0 1 1 1v18l-7-4-7 4V3a1 1 0 0 1 1-1z" />
      </>
    ),
  },
];

export function FeatureStrip() {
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
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <div
      ref={ref}
      className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-6 py-8 sm:px-8 lg:grid-cols-4"
    >
      {FEATURES.map((f, i) => (
        <div
          key={f.label}
          className={cn("feature-item flex flex-col items-start gap-2.5", shown && "in")}
          style={{ transitionDelay: `${i * 60}ms` }}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5D7052]/10">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#5D7052"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {f.icon}
            </svg>
          </span>
          <span className="font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">{f.label}</span>
          <span className="text-[12.5px] leading-snug text-[#A6A192]">{f.sub}</span>
        </div>
      ))}
    </div>
  );
}
