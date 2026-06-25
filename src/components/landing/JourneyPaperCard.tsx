"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// The journey "marked paper" card, driven by a SIMULATED CURSOR on a loop: the
// cursor moves in, clicks the (wrong) answer B, the paper marks it — B turns red
// with an ✕, C reveals as correct with a check, and the explanation fades in —
// then the cursor clicks "Next question" and it resets. Lightweight (one cursor
// element + a short ripple, transform/opacity only). The cursor only runs when
// `active` (the section scrolled into view); reduced-motion shows the final
// marked state with no cursor.

const OPTIONS = [
  { letter: "A", text: "reduce costs" },
  { letter: "B", text: "reduced costs", chosen: true },
  { letter: "C", text: "reducing costs", correct: true },
  { letter: "D", text: "reduce cost" },
];

export function JourneyPaperCard({ active }: { active: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const optionBRef = useRef<HTMLLIElement>(null);
  const nextRef = useRef<HTMLSpanElement>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [cursorOn, setCursorOn] = useState(false);
  const [clicking, setClicking] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      setChosen(true);
      setMarked(true);
      return;
    }
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, fn: () => void) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) fn();
        }, ms),
      );
    };
    const centerOf = (el: HTMLElement | null) => {
      const card = cardRef.current;
      if (!card || !el) return null;
      const c = card.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return { x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 };
    };
    const click = () => {
      setClicking(true);
      after(220, () => setClicking(false));
    };
    const run = () => {
      setChosen(false);
      setMarked(false);
      const card = cardRef.current;
      if (card) setCursor({ x: card.clientWidth * 0.64, y: card.clientHeight * 0.08 });
      setCursorOn(true);
      after(550, () => {
        const p = centerOf(optionBRef.current);
        if (p) setCursor(p);
      });
      after(1550, () => {
        click();
        setChosen(true);
      });
      after(2100, () => setMarked(true));
      after(4200, () => {
        const p = centerOf(nextRef.current);
        if (p) setCursor(p);
      });
      after(5150, () => click());
      after(5550, () => {
        setChosen(false);
        setMarked(false);
      });
      after(6200, () => run());
    };
    after(400, run);
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [active]);

  return (
    <div className="journey-card relative rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.3)] sm:p-8">
      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="mb-1 flex items-baseline gap-2">
            <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
              Part 1
            </span>
            <span className="font-display text-[15px] font-semibold text-[#2C2C24]">Reading &amp; Use of English</span>
          </div>
          <p className="text-xs text-[#A6A192]">Questions 1–8</p>
          <p className="mt-4 text-[15px] leading-relaxed text-[#2C2C24]">
            <span className="mr-2 font-bold text-[#78786C]">1</span>
            The new policy aims to{" "}
            <span className="mx-0.5 inline-block min-w-[64px] border-b-2 border-[#DED8CF] align-middle" />
          </p>
          <ul className="mt-4 space-y-1.5">
            {OPTIONS.map((opt) => {
              const bWrong = opt.chosen && marked;
              const bChosen = opt.chosen && chosen && !marked;
              const cCorrect = opt.correct && marked;
              return (
                <li
                  key={opt.letter}
                  ref={opt.chosen ? optionBRef : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2 transition-colors duration-300",
                    bWrong
                      ? "border-[#A85448]/40 bg-[#A85448]/[0.06]"
                      : cCorrect
                        ? "border-[#5D7052]/40 bg-[#5D7052]/[0.07]"
                        : bChosen
                          ? "border-[#5D7052]/40"
                          : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 flex-none items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-300",
                      bWrong
                        ? "border-2 border-[#A85448] text-[#A85448]"
                        : cCorrect
                          ? "border-2 border-[#5D7052] text-[#5D7052]"
                          : bChosen
                            ? "bg-[#5D7052] text-white"
                            : "border border-[#DED8CF] text-[#78786C]",
                    )}
                  >
                    {opt.letter}
                  </span>
                  <span className="text-[14px] text-[#5C5C50]">{opt.text}</span>
                  {cCorrect ? (
                    <span className="lm-badge ml-auto flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#5D7052]">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  ) : bWrong ? (
                    <span className="lm-badge ml-auto flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#A85448]">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="mt-5 flex items-center justify-between border-t border-[#F0EBE2] pt-4 text-xs">
            <span className="font-semibold tabular-nums text-[#A6A192]">8 / 56</span>
            <span ref={nextRef} className="rounded-md px-1 font-semibold text-[#78786C]">
              Next question →
            </span>
          </div>
        </div>

        {/* Explanation — fades in once the paper is marked. */}
        <div
          className="space-y-4 border-t border-[#F0EBE2] pt-5 transition-all duration-500 md:border-l md:border-t-0 md:pl-6 md:pt-0"
          style={{ opacity: marked ? 1 : 0, transform: marked ? "translateY(0)" : "translateY(6px)" }}
          aria-hidden={!marked}
        >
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

      {/* Simulated cursor — drives the click interaction. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-20"
        style={
          {
            transform: `translate(${cursor.x - 4}px, ${cursor.y - 2}px) scale(${clicking ? 0.82 : 1})`,
            opacity: cursorOn ? 1 : 0,
            transition: "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease",
          } as CSSProperties
        }
      >
        <svg width="20" height="20" viewBox="0 0 24 24" className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.3)]">
          <path
            d="M4 2 L4 19 L9 14 L12 20.5 L15 19 L12 12.5 L19 12.5 Z"
            fill="#2C2C24"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
        {clicking ? <span className="click-ripple absolute left-[4px] top-[3px] h-7 w-7 rounded-full bg-[#5D7052]/40" /> : null}
      </div>
    </div>
  );
}
