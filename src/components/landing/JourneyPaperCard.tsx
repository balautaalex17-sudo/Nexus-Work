"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { userPrefersReducedMotion } from "@/lib/motion";
import {
  JOURNEY_DEMO_COPY,
  JOURNEY_WORD_FORMATION_ITEMS,
  createJourneyDemoState,
  createReducedMotionJourneyState,
  type JourneyDemoState,
} from "@/components/landing/journeyDemoData";

export function JourneyPaperCard({ shown, step }: { shown: boolean; step: number }) {
  const t = useTranslations("landing");
  const cardRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const instructionRef = useRef<HTMLParagraphElement>(null);
  const baseWordRef = useRef<HTMLSpanElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLSpanElement>(null);
  const comparisonRef = useRef<HTMLDivElement>(null);
  const savedRef = useRef<HTMLSpanElement>(null);
  const practiceAnotherRef = useRef<HTMLSpanElement>(null);

  const [demoState, setDemoState] = useState<JourneyDemoState>(createJourneyDemoState);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [cursorDuration, setCursorDuration] = useState(720);
  const [cursorOn, setCursorOn] = useState(false);
  const [clicking, setClicking] = useState(false);

  const item = JOURNEY_WORD_FORMATION_ITEMS[demoState.itemIndex];

  useEffect(() => {
    if (!shown) {
      setCursorOn(false);
      setDemoState(createJourneyDemoState());
      return;
    }
    if (userPrefersReducedMotion()) {
      setCursorOn(false);
      setDemoState(createReducedMotionJourneyState());
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, action: () => void) => {
      timers.push(setTimeout(action, ms));
    };
    const updateState = (patch: Partial<JourneyDemoState>) => {
      setDemoState((current) => ({ ...current, ...patch }));
    };
    const click = () => {
      setClicking(true);
      after(180, () => setClicking(false));
    };
    const moveTo = (
      element: HTMLElement | null,
      duration: number,
      xFraction = 0.5,
      yFraction = 0.5,
    ) => {
      const card = cardRef.current;
      if (!card || !element) return;
      const cardRect = card.getBoundingClientRect();
      const targetRect = element.getBoundingClientRect();
      const scaleX = card.offsetWidth > 0 ? cardRect.width / card.offsetWidth : 1;
      const scaleY = card.offsetHeight > 0 ? cardRect.height / card.offsetHeight : 1;
      setCursorDuration(duration);
      setCursor({
        x: (targetRect.left - cardRect.left + targetRect.width * xFraction) / scaleX,
        y: (targetRect.top - cardRect.top + targetRect.height * yFraction) / scaleY,
      });
    };

    setCursorOn(true);

    switch (step) {
      case 0: {
        setDemoState(createJourneyDemoState());
        moveTo(instructionRef.current, 620, 0.92);
        after(820, () => moveTo(baseWordRef.current, 640, 0.5));
        after(1570, () => moveTo(answerRef.current, 620, 0.86));
        break;
      }
      case 1: {
        updateState({ mistakeFocused: false, drillFocused: false });
        moveTo(answerRef.current, 620, 0.86);
        after(680, () => {
          click();
          updateState({ answer: JOURNEY_WORD_FORMATION_ITEMS[0].demoWrongAnswer });
        });
        after(1250, () => moveTo(submitRef.current, 650));
        after(1980, () => {
          click();
          updateState({ marked: true });
        });
        break;
      }
      case 2: {
        updateState({
          itemIndex: 0,
          answer: JOURNEY_WORD_FORMATION_ITEMS[0].demoWrongAnswer,
          marked: true,
          drillFocused: false,
        });
        moveTo(comparisonRef.current, 760, 0.1, 0.28);
        after(760, () => updateState({ mistakeFocused: true }));
        break;
      }
      case 3: {
        updateState({ mistakeFocused: false });
        moveTo(savedRef.current, 660, 0.5);
        after(680, () => updateState({ drillFocused: true }));
        break;
      }
      case 4: {
        updateState({ drillFocused: false });
        moveTo(practiceAnotherRef.current, 700, 0.5);
        after(760, click);
        after(980, () => {
          setDemoState({
            ...createJourneyDemoState(),
            itemIndex: 1,
          });
        });
        after(1300, () => moveTo(answerRef.current, 720, 0.86));
        break;
      }
      default: {
        setDemoState(createJourneyDemoState());
        moveTo(headerRef.current, 760, 0.9, 0.5);
      }
    }

    return () => timers.forEach(clearTimeout);
  }, [shown, step]);

  return (
    <div
      ref={cardRef}
      className="landing-exercise-demo journey-card relative rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_30px_60px_-30px_rgba(44,44,36,0.3)] sm:p-8 lg:p-9"
      data-testid="journey-demo"
      data-item-id={item.id}
      data-marked={demoState.marked ? "true" : "false"}
    >
      <div className="grid md:grid-cols-[1.08fr_0.92fr] md:gap-7 lg:gap-9">
        <div
          className={cn(
            "col-start-1 row-start-1 transition-[opacity,transform] duration-300",
            demoState.marked && "max-md:pointer-events-none max-md:translate-y-1 max-md:opacity-0",
          )}
        >
          <div ref={headerRef} className="mb-1 flex items-baseline gap-2">
            <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
              {JOURNEY_DEMO_COPY.part}
            </span>
            <span className="font-display text-[15px] font-semibold text-[#2C2C24]">
              {JOURNEY_DEMO_COPY.paper}
            </span>
          </div>
          <p className="text-xs text-[#6E6A5B]">{JOURNEY_DEMO_COPY.range}</p>
          <p ref={instructionRef} className="mt-3 text-[13px] leading-relaxed text-[#676256]">
            {JOURNEY_DEMO_COPY.instruction}
          </p>

          <div className="mt-5 rounded-xl bg-[#F5F1E8] p-3.5">
            <div className="flex items-start gap-3">
              <span className="mt-1 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#676256]">
                {item.questionNumber}
              </span>
              <p className="min-w-0 flex-1 text-[15px] leading-[2.15] text-[#2C2C24]">
                {item.before}{" "}
                <input
                  ref={answerRef}
                  readOnly
                  tabIndex={-1}
                  spellCheck={false}
                  aria-label={`Answer for question ${item.questionNumber}`}
                  value={demoState.answer}
                  className={cn(
                    "h-9 w-[132px] rounded-md border bg-white px-2 text-center text-[14px] font-semibold outline-none transition-[border-color,background-color,color] duration-200",
                    demoState.marked
                      ? "border-[#A85448] bg-[#A85448]/[0.04] text-[#A85448]"
                      : demoState.answer
                        ? "border-[#5D7052] text-[#2C2C24]"
                        : "border-[#CFC6B9] text-[#2C2C24]",
                  )}
                />
                {item.after}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#E6DED1] pt-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#817B6E]">
                Base word
              </span>
              <span
                ref={baseWordRef}
                className="rounded-md bg-white px-2.5 py-1 text-[12px] font-bold tracking-[0.08em] text-[#5D7052]"
              >
                {item.baseWord}
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#F0EBE2] pt-4">
            <span className="text-xs font-semibold tabular-nums text-[#6E6A5B]">
              {item.marks}
            </span>
            <span
              ref={submitRef}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-4 text-xs font-bold transition-colors duration-200",
                demoState.marked ? "bg-[#5D7052]/10 text-[#5D7052]" : "bg-[#5D7052] text-white",
              )}
            >
              {demoState.marked ? `${t("demo.marked")} ✓` : t("demo.submit")}
            </span>
          </div>
        </div>

        <div
          className={cn(
            "col-start-1 row-start-1 space-y-4 transition-[opacity,transform] duration-300 md:col-start-2 md:border-l md:border-[#F0EBE2] md:pl-7",
            demoState.marked
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-1 opacity-0",
          )}
          aria-hidden={!demoState.marked}
        >
          <div className="flex min-h-11 items-center gap-3 rounded-xl bg-[#5D7052]/[0.06] px-3.5 py-2.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#676256]">
              {t("journeyCard.result")}
            </span>
            <span className="font-display text-lg font-semibold text-[#2C2C24]">
              {JOURNEY_DEMO_COPY.score}
            </span>
            <span className="ml-auto rounded-full bg-[#5D7052]/10 px-3 py-1 text-[11px] font-bold text-[#5D7052]">
              {JOURNEY_DEMO_COPY.percentage}
            </span>
          </div>
          <div
            ref={comparisonRef}
            className={cn(
              "rounded-xl border border-[#DED8CF]/70 bg-white p-3.5 transition-[background-color,box-shadow] duration-200",
              demoState.mistakeFocused
                ? "bg-[#FFFDF8] shadow-[0_0_0_2px_rgba(168,84,72,0.18)]"
                : "bg-white",
            )}
          >
            <div className="mb-3 flex items-center gap-2">
              <span className="rounded-full bg-[#DED8CF]/50 px-2.5 py-1 text-[11px] font-bold text-[#4A4A40]">
                Q{JOURNEY_WORD_FORMATION_ITEMS[0].questionNumber}
              </span>
              <span className="rounded-full bg-[#A85448] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                {t("journeyCard.incorrect")}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-lg bg-[#A85448]/[0.06] px-3 py-2 text-[12px]">
                <span
                  className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border border-[#A85448] bg-white font-bold text-[#A85448]"
                  aria-hidden
                >
                  ×
                </span>
                <span className="w-[68px] flex-none text-[#676256]">
                  {t("journeyCard.youWrote")}
                </span>
                <span className="min-w-0 font-bold text-[#A85448]">
                  {JOURNEY_WORD_FORMATION_ITEMS[0].demoWrongAnswer}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-[#5D7052]/[0.06] px-3 py-2 text-[12px]">
                <span
                  className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full border border-[#5D7052] bg-white font-bold text-[#5D7052]"
                  aria-hidden
                >
                  ✓
                </span>
                <span className="w-[68px] flex-none text-[#676256]">
                  {t("journeyCard.answer")}
                </span>
                <span className="min-w-0 font-bold text-[#2C2C24]">
                  {JOURNEY_WORD_FORMATION_ITEMS[0].correctAnswer}
                </span>
              </div>
            </div>
            <p className="mb-1 mt-3 text-[10px] font-bold uppercase tracking-[0.1em] text-[#676256]">
              {t("journeyCard.why")}
            </p>
            <p className="text-[12px] leading-relaxed text-[#5C5C50]">
              {JOURNEY_DEMO_COPY.explanation}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EBE2] pt-3">
            <span
              ref={savedRef}
              className={cn(
                "inline-flex min-h-11 origin-left items-center gap-1.5 rounded-full px-3 text-[11px] font-bold text-[#5D7052] transition-[transform,box-shadow,background-color] duration-200",
                demoState.drillFocused
                  ? "scale-[1.03] bg-[#5D7052]/10 shadow-[0_0_0_2px_rgba(93,112,82,0.14)]"
                  : "bg-[#5D7052]/[0.06]",
              )}
            >
              <span aria-hidden>✓</span>
              {t("journeyCard.savedToMistakes")}
            </span>
            <span
              ref={practiceAnotherRef}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-3 text-[11px] font-bold transition-[background-color,color,box-shadow] duration-200",
                step === 4
                  ? "bg-[#5D7052] text-white shadow-[0_4px_10px_-5px_rgba(93,112,82,0.7)]"
                  : "bg-[#5D7052]/10 text-[#5D7052]",
              )}
            >
              {t("journeyCard.practiceAnother")} →
            </span>
          </div>
        </div>
      </div>

      <div
        aria-hidden
        data-testid="journey-demo-cursor"
        className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
        style={
          {
            transform: `translate(${cursor.x - 4}px, ${cursor.y - 2}px) scale(${clicking ? 0.82 : 1})`,
            opacity: cursorOn ? 1 : 0,
            transition: `transform ${cursorDuration}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out`,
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
        {clicking ? (
          <span className="click-ripple absolute left-[5px] top-[4px] h-7 w-7 rounded-full bg-[#5D7052]/40" />
        ) : null}
      </div>
    </div>
  );
}
