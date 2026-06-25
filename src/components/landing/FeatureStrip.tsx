"use client";

import { useEffect, useRef, useState } from "react";
import { Lightning, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The value loop in one glance — replaces the plain skills bar. Four steps
// (generated -> marked -> explained -> remembered), each an icon + label +
// sublabel, cascading in (60ms stagger) when the strip scrolls into view.
// Self-contained IntersectionObserver; reduced-motion shows them immediately.
// Icons are Phosphor (@phosphor-icons/react), imported from /dist/ssr so the
// bundler pulls only the four used icons, not the whole barrel.

const FEATURES: { label: string; sub: string; Icon: typeof Lightning }[] = [
  { label: "Generated in seconds", sub: "A fresh paper, never a repeat", Icon: Lightning },
  { label: "Marked instantly", sub: "The moment you finish", Icon: Check },
  { label: "Explained clearly", sub: "Why, not just what", Icon: Lightbulb },
  { label: "Mistakes remembered", sub: "So you never repeat them", Icon: Bookmark },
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
            <f.Icon size={20} weight="regular" color="#5D7052" />
          </span>
          <span className="font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">{f.label}</span>
          <span className="text-[12.5px] leading-snug text-[#A6A192]">{f.sub}</span>
        </div>
      ))}
    </div>
  );
}
