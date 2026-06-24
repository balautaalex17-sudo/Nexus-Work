"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

// "Your journey, one paper" — explains the product's loop (generate → mark →
// explain → drill → readiness) beside a marked-paper card showing a real wrong
// answer with its explanation AND the learner's mistake. On scroll-in the five
// steps cascade up, the timeline line draws down between them, and the card
// reveals — so the section reads as the loop building itself. Reduced-motion
// shows the final state immediately (it owns its entrance, so the page must NOT
// wrap it in <Reveal>, or the block-fade and the stagger would double up).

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

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
      {/* The stepper */}
      <ol className="space-y-6">
        {STEPS.map((step, i) => (
          <li
            key={step.n}
            className={cn("reveal-up flex gap-4", shown && "in")}
            style={{ "--reveal-delay": `${i * 0.1}s` } as CSSProperties}
          >
            <div className="flex flex-col items-center self-stretch">
              <span
                className={
                  i === 0
                    ? "flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#5D7052] text-xs font-bold text-white"
                    : "flex h-7 w-7 flex-none items-center justify-center rounded-full border border-[#DED8CF] text-xs font-bold text-[#A6A192]"
                }
              >
                {step.n}
              </span>
              {i < STEPS.length - 1 ? (
                <span className={cn("journey-line mt-1 w-px flex-1 bg-[#E6E0D6]", shown && "in")} aria-hidden />
              ) : null}
            </div>
            <div className="pb-1">
              <h3 className="font-display text-lg font-semibold text-[#2C2C24]">{step.title}</h3>
              <p className="mt-0.5 text-sm text-[#78786C]">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* The marked paper */}
      <div
        className={cn(
          "journey-card reveal-up rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.3)] sm:p-8",
          shown && "in",
        )}
        style={{ "--reveal-delay": "0.28s" } as CSSProperties}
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
