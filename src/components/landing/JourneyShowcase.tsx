"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";
import { JourneyPaperCard } from "./JourneyPaperCard";

// "Your journey, one paper" — explains the product's loop (generate → mark →
// explain → drill → readiness) beside a marked-paper card. On scroll-in, PROGRESS
// CLIMBS through the five steps on a loop, and the card's beats are LOCKED to the
// active step (it receives `step` and runs the matching cursor beat for each
// number 1..5). Reduced-motion shows the final states, no loops. (It owns its
// entrance, so the page must NOT wrap it in <Reveal>.)

const STEPS: { n: string; title: string; body: string }[] = [
  { n: "1", title: "Generated for you", body: "Adaptive to your level, goals, and weak spots." },
  { n: "2", title: "Marked with explanation", body: "Instant, clear, and genuinely helpful." },
  { n: "3", title: "Mistake captured", body: "We remember so you don't repeat." },
  { n: "4", title: "Drilled smart", body: "Targeted practice that sticks." },
  { n: "5", title: "Readiness climbs", body: "You see it. You feel it." },
];

export function JourneyShowcase() {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  // -1 = reset beat (none lit); 0..4 = progress has climbed to that step.
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Climb the progress down steps 1→5 on a loop once the section is in view.
  useEffect(() => {
    if (!shown) return;
    if (prefersReducedMotion()) {
      setActive(STEPS.length - 1);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    // Slow, readable cadence: each step lasts long enough for the card's cursor
    // to visibly travel to its target (~0.95s glide) and then act before the
    // next number lights.
    const step = (i: number) => {
      if (cancelled) return;
      setActive(i);
      if (i < 0)
        timer = setTimeout(() => step(0), 900); // settle on the fresh question
      else if (i < STEPS.length - 1)
        timer = setTimeout(() => step(i + 1), 1900); // move + act, then climb
      else timer = setTimeout(() => step(-1), 2600); // hold all-lit, then reset
    };
    step(-1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shown]);

  return (
    <div ref={ref} className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
      {/* The stepper — progress climbs through 1..5 */}
      <ol className={cn("reveal-up space-y-6", shown && "in")}>
        {STEPS.map((step, i) => {
          const done = active >= 0 && i <= active;
          const current = i === active;
          return (
            <li key={step.n} className="flex gap-4">
              <div className="flex flex-col items-center self-stretch">
                <span
                  className={cn(
                    "flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold transition-all duration-500",
                    done
                      ? "bg-[#5D7052] text-white shadow-[0_4px_12px_-4px_rgba(93,112,82,0.5)]"
                      : "border border-[#DED8CF] text-[#A6A192]",
                    current && "scale-110 ring-4 ring-[#5D7052]/20",
                  )}
                >
                  {step.n}
                </span>
                {i < STEPS.length - 1 ? (
                  <span className="relative mt-1 w-[2px] flex-1 overflow-hidden rounded-full bg-[#E6E0D6]" aria-hidden>
                    {/* Green progress fill that climbs into the next step. */}
                    <span
                      className={cn(
                        "absolute inset-0 origin-top rounded-full bg-[#5D7052] transition-transform duration-700 ease-out",
                        active > i ? "scale-y-100" : "scale-y-0",
                      )}
                    />
                  </span>
                ) : null}
              </div>
              <div className="pb-1">
                <h3
                  className={cn(
                    "font-display text-lg font-semibold transition-colors duration-500",
                    current ? "text-[#5D7052]" : "text-[#2C2C24]",
                  )}
                >
                  {step.title}
                </h3>
                <p className="mt-0.5 text-sm text-[#78786C]">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* The marked paper — its beats are locked to the active step number. */}
      <div className={cn("reveal-up", shown && "in")} style={{ "--reveal-delay": "0.15s" } as CSSProperties}>
        <JourneyPaperCard shown={shown} step={active} />
      </div>
    </div>
  );
}
