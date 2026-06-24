"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// The hero proof: a real, typeset exam question that marks ITSELF on a calm
// loop — selects the answer, the examiner's pen draws a check, and a reasoned
// verdict slides in. This is a PRE-RENDERED, scripted animation: NO AI call, no
// network, nothing to spin. Under prefers-reduced-motion it shows the final
// marked state immediately and does not loop. Demonstrates the product's core
// loop (generate → answer → marked → explained) before a visitor signs up.

type Phase = "ask" | "chosen" | "marked";

const OPTIONS = [
  { letter: "A", text: "reduce costs" },
  { letter: "B", text: "reduced costs" },
  { letter: "C", text: "reducing costs" },
  { letter: "D", text: "reduce cost" },
];
const CORRECT = 2; // "reducing costs"

export function LiveMarkDemo() {
  const [phase, setPhase] = useState<Phase>("ask");

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPhase("marked");
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const after = (ms: number, fn: () => void) => {
      timer = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
    };
    const loop = () => {
      setPhase("ask");
      after(1500, () => {
        setPhase("chosen");
        after(800, () => {
          setPhase("marked");
          after(3400, loop);
        });
      });
    };
    after(500, loop);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const marked = phase === "marked";
  const chosen = phase === "chosen" || marked;

  return (
    <div className="relative w-full max-w-md rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.35)] sm:p-7">
      {/* Header */}
      <div className="mb-1 flex items-baseline gap-2">
        <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
          Part 1
        </span>
        <span className="font-display text-[15px] font-semibold text-[#2C2C24]">
          Reading &amp; Use of English
        </span>
      </div>
      <p className="text-xs text-[#A6A192]">Questions 1–8</p>
      <p className="mt-2 text-[13px] text-[#78786C]">For each question, choose the correct answer.</p>

      {/* Question */}
      <p className="mt-5 text-[15px] leading-relaxed text-[#2C2C24]">
        <span className="mr-2 font-bold text-[#78786C]">1</span>
        The new policy aims to{" "}
        <span className="mx-0.5 inline-block min-w-[64px] border-b-2 border-[#DED8CF] align-middle" />
      </p>

      {/* Options */}
      <ul className="mt-4 space-y-1.5">
        {OPTIONS.map((opt, i) => {
          const isChosen = chosen && i === CORRECT;
          const isCorrect = marked && i === CORRECT;
          return (
            <li
              key={opt.letter}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors duration-300",
                isCorrect
                  ? "border-[#5D7052]/40 bg-[#5D7052]/[0.07]"
                  : isChosen
                    ? "border-[#5D7052]/40 bg-transparent"
                    : "border-transparent",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 flex-none items-center justify-center rounded-full border text-[11px] font-bold transition-colors duration-300",
                  isChosen
                    ? "border-[#5D7052] bg-[#5D7052] text-white"
                    : "border-[#DED8CF] text-[#78786C]",
                )}
              >
                {opt.letter}
              </span>
              <span className={cn("text-[14px]", isCorrect ? "text-[#2C2C24]" : "text-[#5C5C50]")}>
                {opt.text}
              </span>
              {isCorrect ? (
                <span className="lm-badge ml-auto flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#5D7052]">
                  <svg
                    className="lm-check lm-on"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Footer */}
      <div className="mt-5 flex items-center justify-between border-t border-[#F0EBE2] pt-4">
        <span className="text-xs font-semibold tabular-nums text-[#A6A192]">8 / 56</span>
        <span
          className={cn(
            "rounded-full px-4 py-1.5 text-xs font-bold transition-colors duration-300",
            marked ? "bg-[#5D7052]/10 text-[#5D7052]" : "bg-[#5D7052] text-white",
          )}
        >
          <span key={marked ? "marked" : "submit"} className="lm-label inline-block">
            {marked ? "Marked ✓" : "Submit"}
          </span>
        </span>
      </div>

      {/* Verdict — always in the DOM (so the card height never jumps); it
          toggles open with an interruptible transition when the answer marks. */}
      <div
        className={cn(
          "lm-verdict mt-4 rounded-2xl border border-[#5D7052]/20 bg-[#5D7052]/[0.05] p-4",
          marked && "lm-verdict--on",
        )}
        aria-hidden={!marked}
      >
        <p className="text-[13px] font-bold text-[#5D7052]">Correct</p>
        <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">
          The verb <span className="font-semibold">aims</span> is followed by the gerund form
          (<span className="font-semibold">-ing</span>).
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#DED8CF] bg-white px-3 py-1 text-[11px] font-semibold text-[#78786C]">
            Grammar · Verb patterns
          </span>
          <span className="text-[11px] font-semibold text-[#A6A192]">+ Add to notes</span>
        </div>
      </div>
    </div>
  );
}
