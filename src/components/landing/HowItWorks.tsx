"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// "How it works" — the explanatory flow in three steps (pick -> sit -> review),
// laid over a connecting path that DRAWS as the section scrolls in, with the
// cards staggering up. Self-contained IntersectionObserver; reduced-motion shows
// the path drawn and the cards in place immediately. The play button in the hero
// links here (#how-it-works).

const STEP_KEYS = ["pick", "sit", "review"] as const;

export function HowItWorks() {
  const t = useTranslations("landing");
  const steps = STEP_KEYS.map((k, i) => ({
    n: String(i + 1),
    title: t(`how.${k}.title`),
    body: t(`how.${k}.body`),
  }));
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
      { threshold: 0.25, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <div ref={ref} className="relative">
      {/* The connecting path, behind the cards, on wide screens only. */}
      <svg
        className="pointer-events-none absolute left-0 right-0 top-1/2 hidden h-24 w-full -translate-y-1/2 lg:block"
        viewBox="0 0 1000 100"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          className={cn("flow-path", shown && "in")}
          d="M60 60 C 250 10, 330 90, 500 50 S 760 10, 940 50"
          stroke="#C18C5D"
          strokeOpacity="0.5"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ "--flow-len": 1300 } as CSSProperties}
        />
      </svg>

      <div className="relative grid gap-6 lg:grid-cols-3 lg:gap-10">
        {steps.map((step, i) => (
          <div
            key={step.n}
            className={cn(
              "flow-card hover-lift rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-7 shadow-[0_24px_50px_-34px_rgba(44,44,36,0.3)] lg:p-8",
              shown && "in",
            )}
            style={{ transitionDelay: `${i * 110}ms` }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#5D7052] font-display text-base font-bold text-white">
              {step.n}
            </span>
            <h3 className="mt-4 font-display text-xl font-semibold text-[#2C2C24]">{step.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-[#78786C]">{step.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
