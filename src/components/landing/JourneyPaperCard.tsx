"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// The journey "marked paper" card. Its beats are LOCKED to the stepper's numbers
// 1..5 — JourneyShowcase owns the single clock (the `step` index) and drives this
// card — so each number lighting up runs its matching beat, and the simulated
// cursor visibly TRAVELS to its target before acting:
//   step 0 · "1 Generated" → fresh question, blank pulses, cursor drifts to the choices
//   step 1 · "2 Marked"    → cursor moves to B, clicks, the paper marks (B wrong / C right)
//   step 2 · "3 Mistake"   → cursor moves to the "Your mistake" block, it highlights
//   step 3 · "4 Drilled"   → cursor moves to the "Learn this →" pill, it highlights
//   step 4 · "5 Readiness" → cursor moves to "Next question", clicks, the count ticks up
//   step -1 · reset        → cursor glides back to the question, everything clears
// The pace is intentionally slow so each move completes and reads. Lightweight
// (one cursor element + a ripple, transform/opacity only). Reduced motion shows
// the final marked state with no cursor.

const OPTIONS = [
  { letter: "A", text: "reduce costs" },
  { letter: "B", text: "reduced costs", chosen: true },
  { letter: "C", text: "reducing costs", correct: true },
  { letter: "D", text: "reduce cost" },
];

// Lead after a cursor move so the action lands AFTER the cursor has visibly
// arrived (the glide is ~0.95s — see the cursor transition below).
const ARRIVE = 1150;

export function JourneyPaperCard({ shown, step }: { shown: boolean; step: number }) {
  const t = useTranslations("landing");
  const cardRef = useRef<HTMLDivElement>(null);
  const optionBRef = useRef<HTMLLIElement>(null);
  const mistakeRef = useRef<HTMLDivElement>(null);
  const learnRef = useRef<HTMLSpanElement>(null);
  const nextRef = useRef<HTMLSpanElement>(null);

  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [cursorOn, setCursorOn] = useState(false);
  const [clicking, setClicking] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [marked, setMarked] = useState(false);
  const [mistakeFocus, setMistakeFocus] = useState(false);
  const [drillFocus, setDrillFocus] = useState(false);
  const [progress, setProgress] = useState(8);

  // Run the beat for the current `step`. Each interactive step MOVES the cursor,
  // then acts after ARRIVE so the move is visibly complete first. Short
  // within-step timers are cleaned up when `step` changes.
  useEffect(() => {
    if (!shown) {
      setCursorOn(false);
      setChosen(false);
      setMarked(false);
      setMistakeFocus(false);
      setDrillFocus(false);
      setProgress(8);
      return;
    }
    if (prefersReducedMotion()) {
      setChosen(true);
      setMarked(true);
      setCursorOn(false);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, fn: () => void) => {
      timers.push(setTimeout(fn, ms));
    };
    const click = () => {
      setClicking(true);
      after(240, () => setClicking(false));
    };
    const moveTo = (el: HTMLElement | null) => {
      const card = cardRef.current;
      if (!card || !el) return;
      const c = card.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setCursor({ x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 });
    };
    const moveToPoint = (fx: number, fy: number) => {
      const card = cardRef.current;
      if (card) setCursor({ x: card.clientWidth * fx, y: card.clientHeight * fy });
    };

    setCursorOn(true);

    switch (step) {
      case 0: {
        // 1 · Generated for you — fresh question, blank pulses, cursor drifts in.
        setChosen(false);
        setMarked(false);
        setMistakeFocus(false);
        setDrillFocus(false);
        setProgress(8);
        moveToPoint(0.42, 0.42);
        break;
      }
      case 1: {
        // 2 · Marked with explanation — cursor to B, click, mark the paper.
        moveTo(optionBRef.current);
        after(ARRIVE, () => {
          click();
          setChosen(true);
        });
        after(ARRIVE + 360, () => setMarked(true));
        break;
      }
      case 2: {
        // 3 · Mistake captured — cursor to the "Your mistake" block, highlight.
        setChosen(true);
        setMarked(true);
        setDrillFocus(false);
        moveTo(mistakeRef.current);
        after(ARRIVE, () => setMistakeFocus(true));
        break;
      }
      case 3: {
        // 4 · Drilled smart — cursor to the "Learn this" pill, highlight.
        setMistakeFocus(false);
        moveTo(learnRef.current);
        after(ARRIVE, () => setDrillFocus(true));
        break;
      }
      case 4: {
        // 5 · Readiness climbs — cursor to "Next question", click, count ticks up.
        setDrillFocus(false);
        moveTo(nextRef.current);
        after(ARRIVE, () => click());
        after(ARRIVE + 360, () => setProgress(9));
        break;
      }
      default: {
        // -1 reset — glide back to the question and clear before the next climb.
        moveToPoint(0.5, 0.16);
        setChosen(false);
        setMarked(false);
        setMistakeFocus(false);
        setDrillFocus(false);
        setProgress(8);
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [shown, step]);

  return (
    <div ref={cardRef} className="journey-card relative rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.3)] sm:p-8 lg:p-9">
      <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] lg:gap-8">
        <div>
          <div className="mb-1 flex items-baseline gap-2">
            <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
              {t("journeyCard.part", { n: 1 })}
            </span>
            <span className="font-display text-[15px] font-semibold text-[#2C2C24]">Reading &amp; Use of English</span>
          </div>
          <p className="text-xs text-[#A6A192]">{t("journeyCard.questions", { range: "1–8" })}</p>
          <p className="mt-4 text-[15px] leading-relaxed text-[#2C2C24]">
            <span className="mr-2 font-bold text-[#78786C]">1</span>
            The new policy aims to{" "}
            <span
              className={cn(
                "mx-0.5 inline-block min-w-[64px] border-b-2 align-middle transition-colors duration-300",
                step === 0 ? "animate-pulse border-[#5D7052]" : "border-[#DED8CF]",
              )}
            />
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
            <span
              className={cn(
                "font-semibold tabular-nums transition-colors duration-300",
                step === 4 ? "text-[#5D7052]" : "text-[#A6A192]",
              )}
            >
              {progress} / 56
            </span>
            <span
              ref={nextRef}
              className={cn(
                "rounded-md px-1 font-semibold transition-colors duration-300",
                step === 4 ? "bg-[#5D7052]/10 text-[#5D7052]" : "text-[#78786C]",
              )}
            >
              {t("journeyCard.nextQuestion")} →
            </span>
          </div>
        </div>

        {/* Explanation — fades in once the paper is marked. Below `lg` the card
            stacks into one column, so while unmarked this block would sit as
            reserved-but-invisible whitespace under the question; collapse it
            to zero height there (mobile/tablet only — `lg`+ is untouched, the
            two-column layout already has room and never showed this). */}
        <div
          className={cn(
            "space-y-4 border-t border-[#F0EBE2] pt-5 transition-all duration-500 md:border-l md:border-t-0 md:pl-6 md:pt-0",
            !marked && "max-lg:h-0 max-lg:overflow-hidden max-lg:!border-t-0 max-lg:!pt-0",
          )}
          style={{ opacity: marked ? 1 : 0, transform: marked ? "translateY(0)" : "translateY(6px)" }}
          aria-hidden={!marked}
        >
          <div>
            <p className="text-[13px] font-bold text-[#2C2C24]">{t("journeyCard.whyCorrect")}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">
              After verbs like <span className="font-semibold">aim</span>, we use the{" "}
              <span className="font-semibold">-ing</span> form (gerund) of the verb.
            </p>
            <span className="mt-3 inline-block rounded-full border border-[#DED8CF] bg-white px-3 py-1 text-[11px] font-semibold text-[#78786C]">
              {t("journeyCard.tag")}
            </span>
          </div>
          <div
            ref={mistakeRef}
            className={cn(
              "rounded-xl transition-all duration-300",
              mistakeFocus && "bg-[#A85448]/[0.04] ring-1 ring-[#A85448]/30 ring-offset-4 ring-offset-[#FFFDF8]",
            )}
          >
            <p className="text-[13px] font-bold text-[#A85448]">{t("journeyCard.yourMistake")}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#5C5C50]">
              You chose <span className="font-semibold">B</span> — “aims” needs a verb in the{" "}
              <span className="font-semibold">-ing</span> form.
            </p>
            <span
              ref={learnRef}
              className={cn(
                "mt-3 inline-block origin-left rounded-full border border-[#A85448]/30 bg-[#A85448]/[0.06] px-3 py-1 text-[11px] font-semibold text-[#A85448] transition-all duration-300",
                drillFocus && "scale-105 ring-1 ring-[#A85448]/40",
              )}
            >
              {t("journeyCard.learnThis")} →
            </span>
          </div>
        </div>
      </div>

      {/* Simulated cursor — drives the click interaction with a smooth glide. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-20"
        style={
          {
            transform: `translate(${cursor.x - 4}px, ${cursor.y - 2}px) scale(${clicking ? 0.8 : 1})`,
            opacity: cursorOn ? 1 : 0,
            transition: "transform 0.95s cubic-bezier(0.6, 0, 0.3, 1), opacity 0.5s ease",
          } as CSSProperties
        }
      >
        <svg width="22" height="22" viewBox="0 0 24 24" className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]">
          <path
            d="M4 2 L4 19 L9 14 L12 20.5 L15 19 L12 12.5 L19 12.5 Z"
            fill="#2C2C24"
            stroke="#FFFFFF"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
        {clicking ? <span className="click-ripple absolute left-[5px] top-[4px] h-7 w-7 rounded-full bg-[#5D7052]/40" /> : null}
      </div>
    </div>
  );
}
