"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// "Your journey, one paper" — explains the product's loop (generate → mark →
// explain → drill → readiness) beside a marked-paper card. On scroll-in, PROGRESS
// CLIMBS through the five steps on a loop: each badge fills and the connecting
// line fills downward 1→2→3→4→5, the current step pulses, then it resets and
// climbs again — so the section embodies "every paper turns into progress."
// Reduced-motion shows all five lit, no loop. (It owns its entrance, so the page
// must NOT wrap it in <Reveal>.)

const STEPS: { n: string; title: string; body: string }[] = [
  { n: "1", title: "Generated for you", body: "Adaptive to your level, goals, and weak spots." },
  { n: "2", title: "Marked with explanation", body: "Instant, clear, and genuinely helpful." },
  { n: "3", title: "Mistake captured", body: "We remember so you don't repeat." },
  { n: "4", title: "Drilled smart", body: "Targeted practice that sticks." },
  { n: "5", title: "Readiness climbs", body: "You see it. You feel it." },
];

const OPTIONS = [
  { letter: "A", text: "reduce costs" },
  { letter: "B", text: "reduced costs" },
  { letter: "C", text: "reducing costs", correct: true },
  { letter: "D", text: "reduce cost" },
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
    const step = (i: number) => {
      if (cancelled) return;
      setActive(i);
      if (i < 0)
        timer = setTimeout(() => step(0), 500); // brief reset, then start climbing
      else if (i < STEPS.length - 1)
        timer = setTimeout(() => step(i + 1), 1000); // climb to the next step
      else timer = setTimeout(() => step(-1), 1900); // hold all-lit, then reset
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

      {/* The marked paper */}
      <div
        className={cn(
          "journey-card reveal-up rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.3)] sm:p-8",
          shown && "in",
        )}
        style={{ "--reveal-delay": "0.15s" } as CSSProperties}
      >
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <div className="mb-1 flex items-baseline gap-2">
              <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
                Part 1
              </span>
              <span className="font-display text-[15px] font-semibold text-[#2C2C24]">
                Reading &amp; Use of English
              </span>
            </div>
            <p className="text-xs text-[#A6A192]">Questions 1–8</p>
            <p className="mt-4 text-[15px] leading-relaxed text-[#2C2C24]">
              <span className="mr-2 font-bold text-[#78786C]">1</span>
              The new policy aims to{" "}
              <span className="mx-0.5 inline-block min-w-[64px] border-b-2 border-[#DED8CF] align-middle" />
            </p>
            <ul className="mt-4 space-y-1.5">
              {OPTIONS.map((opt) => (
                <li
                  key={opt.letter}
                  className={
                    opt.correct
                      ? "flex items-center gap-3 rounded-xl border border-[#5D7052]/40 bg-[#5D7052]/[0.07] px-3 py-2"
                      : "flex items-center gap-3 rounded-xl border border-transparent px-3 py-2"
                  }
                >
                  <span
                    className={
                      opt.correct
                        ? "flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 border-[#5D7052] text-[11px] font-bold text-[#5D7052]"
                        : "flex h-6 w-6 flex-none items-center justify-center rounded-full border border-[#DED8CF] text-[11px] font-bold text-[#78786C]"
                    }
                  >
                    {opt.letter}
                  </span>
                  <span className="text-[14px] text-[#5C5C50]">{opt.text}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center justify-between border-t border-[#F0EBE2] pt-4 text-xs">
              <span className="font-semibold tabular-nums text-[#A6A192]">8 / 56</span>
              <span className="font-semibold text-[#78786C]">Next question →</span>
            </div>
          </div>

          {/* Explanation + your mistake */}
          <div className="space-y-4 border-t border-[#F0EBE2] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <div>
              <p className="text-[13px] font-bold text-[#2C2C24]">Why this is correct</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">
                After verbs like <span className="font-semibold">aim</span>, we use the{" "}
                <span className="font-semibold">-ing</span> form (gerund) of the verb.
              </p>
              <span className="mt-3 inline-block rounded-full border border-[#DED8CF] bg-white px-3 py-1 text-[11px] font-semibold text-[#78786C]">
                Grammar · Verb patterns
              </span>
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#A85448]">Your mistake</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">
                You chose <span className="font-semibold">B</span> — “aims” needs a verb in the{" "}
                <span className="font-semibold">-ing</span> form.
              </p>
              <span className="mt-3 inline-block rounded-full border border-[#A85448]/30 bg-[#A85448]/[0.06] px-3 py-1 text-[11px] font-semibold text-[#A85448]">
                Learn this →
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
