"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { userPrefersReducedMotion } from "@/lib/motion";
import {
  LIVE_MARK_EXERCISES,
  liveMarkViewState,
  type DemoOptionId,
  type LiveMarkPhase,
} from "@/components/landing/liveMarkDemoData";

const GAP_TOKEN = "[gap]";

function PromptWithGap({ prompt, gapLabel }: { prompt: string; gapLabel: string }) {
  const gapIndex = prompt.indexOf(GAP_TOKEN);
  if (gapIndex === -1) return prompt;

  return (
    <>
      {prompt.slice(0, gapIndex)}
      <span
        className="mx-1 inline-block min-w-[64px] border-b-2 border-[#DED8CF] align-middle"
        aria-label={gapLabel}
      />
      {prompt.slice(gapIndex + GAP_TOKEN.length)}
    </>
  );
}
export function LiveMarkDemo() {
  const t = useTranslations("landing");
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [animationRun, setAnimationRun] = useState(0);
  const [phase, setPhase] = useState<LiveMarkPhase>("ask");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredOptionId, setHoveredOptionId] = useState<DemoOptionId | null>(null);
  const [feedbackFocused, setFeedbackFocused] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const instructionRef = useRef<HTMLParagraphElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const submitRef = useRef<HTMLSpanElement>(null);
  const verdictRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<DemoOptionId, HTMLLIElement>());
  const tabRefs = useRef(new Map<number, HTMLButtonElement>());
  const hasEnteredRef = useRef(false);

  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [cursorDuration, setCursorDuration] = useState(700);
  const [cursorOn, setCursorOn] = useState(false);
  const [clicking, setClicking] = useState(false);

  const exercise = LIVE_MARK_EXERCISES[exerciseIndex];
  const view = liveMarkViewState(exercise, phase, reducedMotion);

  useEffect(() => {
    setReducedMotion(userPrefersReducedMotion());
  }, []);

  const resetVisibleState = useCallback(() => {
    setPhase("ask");
    setHoveredOptionId(null);
    setFeedbackFocused(false);
    setClicking(false);
  }, []);

  const selectExercise = (index: number) => {
    resetVisibleState();
    setExerciseIndex(index);
    setAnimationRun((run) => run + 1);
  };

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % LIVE_MARK_EXERCISES.length;
    if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + LIVE_MARK_EXERCISES.length) % LIVE_MARK_EXERCISES.length;
    }
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = LIVE_MARK_EXERCISES.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    selectExercise(nextIndex);
    requestAnimationFrame(() => tabRefs.current.get(nextIndex)?.focus());
  };

  // One complete, human-readable journey: enter the task, read the instruction
  // and prompt, inspect a distractor, choose the keyed answer, submit, then read
  // the feedback. Every waypoint is measured from the rendered target so the
  // cursor stays aligned when text wraps at different widths.
  useEffect(() => {
    if (reducedMotion) {
      setPhase("marked");
      setCursorOn(false);
      setHoveredOptionId(null);
      setFeedbackFocused(false);
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, action: () => void) => {
      timers.push(
        setTimeout(() => {
          if (!cancelled) action();
        }, ms),
      );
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
      // DOM rectangles are measured after the desktop `zoom`, while translate()
      // uses the card's unzoomed coordinate system. Convert the screen-space
      // target back to local coordinates so the cursor lands on the element.
      const scaleX = card.offsetWidth > 0 ? cardRect.width / card.offsetWidth : 1;
      const scaleY = card.offsetHeight > 0 ? cardRect.height / card.offsetHeight : 1;
      setCursorDuration(duration);
      setCursor({
        x: (targetRect.left - cardRect.left + targetRect.width * xFraction) / scaleX,
        y: (targetRect.top - cardRect.top + targetRect.height * yFraction) / scaleY,
      });
    };
    const moveToPoint = (xFraction: number, yFraction: number, duration: number) => {
      const card = cardRef.current;
      if (!card) return;
      setCursorDuration(duration);
      setCursor({
        x: card.clientWidth * xFraction,
        y: card.clientHeight * yFraction,
      });
    };

    resetVisibleState();
    if (!hasEnteredRef.current) {
      moveToPoint(0.96, 0.08, 0);
      setCursorOn(false);
      hasEnteredRef.current = true;
      after(80, () => setCursorOn(true));
    } else {
      setCursorOn(true);
    }

    after(180, () => moveTo(instructionRef.current, 620, 0.93, 0.55));
    after(1080, () => moveTo(questionRef.current, 780, 0.9, 0.5));
    after(2200, () => {
      setHoveredOptionId(null);
      moveTo(optionRefs.current.get(exercise.inspectOptionId) ?? null, 680, 0.08);
    });
    after(2860, () => setHoveredOptionId(exercise.inspectOptionId));
    after(3500, () => {
      setHoveredOptionId(null);
      moveTo(optionRefs.current.get(exercise.correctOptionId) ?? null, 820, 0.08);
    });
    after(4350, () => setHoveredOptionId(exercise.correctOptionId));
    after(5000, () => {
      click();
      setPhase("chosen");
    });
    after(6000, () => {
      setHoveredOptionId(null);
      moveTo(submitRef.current, 640);
    });
    after(6740, () => {
      click();
    });
    after(6940, () => {
      setPhase("marked");
    });
    after(7380, () => moveTo(verdictRef.current, 840, 0.1, 0.28));
    after(8320, () => setFeedbackFocused(true));
    after(9500, () => {
      setFeedbackFocused(false);
      moveTo(headerRef.current, 760, 0.92, 0.5);
    });
    after(10400, () => {
      resetVisibleState();
      setExerciseIndex((index) => (index + 1) % LIVE_MARK_EXERCISES.length);
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [
    animationRun,
    exercise.correctOptionId,
    exercise.inspectOptionId,
    reducedMotion,
    resetVisibleState,
  ]);

  const activeTabId = `landing-demo-tab-${exercise.id}`;

  return (
    <div
      className="landing-exercise-demo flex min-w-0 w-full max-w-lg flex-col gap-3 lg:max-w-xl"
      data-testid="live-mark-demo"
      data-exercise-id={exercise.id}
      data-phase={view.marked ? "marked" : phase}
    >
      <div
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 snap-x"
        role="tablist"
        aria-label={t("demo.chooseExam")}
      >
        {LIVE_MARK_EXERCISES.map((variant, index) => (
          <button
            key={variant.id}
            ref={(node) => {
              if (node) tabRefs.current.set(index, node);
              else tabRefs.current.delete(index);
            }}
            id={`landing-demo-tab-${variant.id}`}
            type="button"
            role="tab"
            aria-controls="landing-demo-panel"
            aria-selected={index === exerciseIndex}
            tabIndex={index === exerciseIndex ? 0 : -1}
            onClick={() => selectExercise(index)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
            className={cn(
              "flex-none snap-start rounded-full px-3 py-1 text-[12px] font-bold transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D7052] max-lg:min-h-11 max-lg:px-4 max-lg:py-2 max-lg:text-[13px]",
              index === exerciseIndex
                ? "bg-[#5D7052] text-white"
                : "bg-[#5D7052]/[0.07] text-[#5C5C50] hover:bg-[#5D7052]/15",
            )}
          >
            {variant.tab}
          </button>
        ))}
      </div>

      <div className="hero-demo relative w-full">
        <div aria-hidden className="hero-demo-glow pointer-events-none absolute -inset-8" />
        <div
          aria-hidden
          className="absolute inset-0 translate-x-[6px] translate-y-[10px] rounded-[1.75rem] border border-[#ECE6DC] bg-[#F1EADD]"
        />
        <div
          aria-hidden
          className="absolute inset-0 translate-x-[3px] translate-y-[5px] rounded-[1.75rem] border border-[#ECE6DC] bg-[#F8F3EA]"
        />

        <div
          ref={cardRef}
          id="landing-demo-panel"
          role="tabpanel"
          aria-labelledby={activeTabId}
          className="relative rounded-[1.75rem] border border-[#ECE6DC] bg-[#FFFDF8] p-6 shadow-[0_40px_80px_-32px_rgba(44,44,36,0.42)] sm:p-7"
        >
          <div ref={headerRef} className="mb-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5D7052]">
              {exercise.part}
            </span>
            <span className="font-display text-[15px] font-semibold text-[#2C2C24]">
              {exercise.paper}
            </span>
          </div>
          <p className="text-xs text-[#6E6A5B]">{exercise.range}</p>
          <p
            ref={instructionRef}
            className="mt-2 min-h-9 text-[13px] leading-snug text-[#676256] sm:min-h-0"
          >
            {exercise.instruction}
          </p>

          <div className="mt-4 flex min-h-[192px] flex-col justify-center sm:min-h-[132px]">
            {exercise.context ? (
              <div className="rounded-xl bg-[#F5F1E8] px-3 py-2.5">
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#6E6A5B]">
                  {exercise.contextLabel}
                </span>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#5C5C50]">
                  {exercise.context}
                </p>
              </div>
            ) : null}
            <p ref={questionRef} className={cn("text-[15px] leading-relaxed text-[#2C2C24]", exercise.context && "mt-3")}>
              <span className="mr-2 font-bold text-[#676256]">{exercise.questionNumber}</span>
              <PromptWithGap prompt={exercise.prompt} gapLabel={t("demo.answerGap")} />
            </p>
          </div>

          <ul className="mt-3 min-h-[162px] space-y-1.5">
            {exercise.options.map((option) => {
              const isSelected = view.selectedOptionId === option.id;
              const isCorrect = view.marked && option.id === exercise.correctOptionId;
              const isAwaitingSubmission = isSelected && !view.marked;
              const isHovered = hoveredOptionId === option.id && !isSelected;
              return (
                <li
                  key={option.id}
                  ref={(node) => {
                    if (node) optionRefs.current.set(option.id, node);
                    else optionRefs.current.delete(option.id);
                  }}
                  data-option-id={option.id}
                  data-selected={isSelected ? "true" : "false"}
                  data-correct={isCorrect ? "true" : "false"}
                  data-hovered={isHovered ? "true" : "false"}
                  className={cn(
                    "flex min-h-9 items-center gap-3 rounded-xl border px-3 py-2 transition-[border-color,background-color] duration-200",
                    isCorrect
                      ? "border-[#5D7052]/40 bg-[#5D7052]/[0.07]"
                      : isAwaitingSubmission
                        ? "border-[#DED8CF] bg-[#F5F1E8]"
                        : isHovered
                          ? "border-[#C9BDAE] bg-[#F5F1E8]"
                          : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 flex-none items-center justify-center rounded-full border text-[11px] font-bold transition-[border-color,background-color,color] duration-200",
                      isCorrect
                        ? "border-[#5D7052] bg-[#5D7052] text-white"
                        : isAwaitingSubmission
                          ? "border-[#C9BDAE] bg-[#FFFDF8] text-[#5C5C50]"
                        : "border-[#DED8CF] text-[#676256]",
                    )}
                  >
                    {option.id}
                  </span>
                  <span className={cn("text-[14px] leading-snug", isCorrect ? "text-[#2C2C24]" : "text-[#5C5C50]")}>
                    {option.label}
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

          <div className="mt-4 flex items-center justify-between border-t border-[#F0EBE2] pt-4">
            <span className="text-xs font-semibold tabular-nums text-[#6E6A5B]">
              {exercise.marks}
            </span>
            <span
              ref={submitRef}
              data-testid="live-mark-submit"
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-4 text-xs font-bold transition-colors duration-200",
                view.marked ? "bg-[#5D7052]/10 text-[#5D7052]" : "bg-[#5D7052] text-white",
              )}
            >
              <span key={view.marked ? "marked" : "submit"} className="lm-label inline-block">
                {view.marked ? `${t("demo.marked")} ✓` : t("demo.submit")}
              </span>
            </span>
          </div>

          <div className="relative min-h-[112px]">
            <svg
              className={cn("lm-connector pointer-events-none absolute -top-5 right-9 h-7 w-9", view.marked && "lm-on")}
              viewBox="0 0 36 28"
              fill="none"
              aria-hidden
            >
              <path
                d="M30 2 C 34 12, 10 12, 8 26"
                stroke="#5D7052"
                strokeOpacity="0.55"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <div
              ref={verdictRef}
              data-testid="live-mark-feedback"
              className={cn(
                "lm-verdict mt-4 rounded-2xl border border-[#5D7052]/20 bg-[#5D7052]/[0.05] p-3.5 transition-[box-shadow] duration-200",
                view.marked && "lm-verdict--on",
                feedbackFocused && "shadow-[0_0_0_3px_rgba(93,112,82,0.16)]",
              )}
              aria-hidden={!view.marked}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-bold text-[#5D7052]">{exercise.verdictTitle}</p>
                <span className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-[11px] font-bold text-[#5D7052]">
                  100%
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#676256]">
                  Result
                </span>
                <span className="font-display text-lg font-semibold text-[#2C2C24]">1 / 1</span>
              </div>
              <p className="mt-1 text-[12px] font-semibold text-[#5C5C50]">
                {exercise.answerFeedback}
              </p>
            </div>
          </div>

          <div
            aria-hidden
            data-testid="live-mark-cursor"
            className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
            style={
              {
                transform: `translate(${cursor.x - 4}px, ${cursor.y - 2}px) scale(${clicking ? 0.82 : 1})`,
                opacity: cursorOn && view.cursorVisible ? 1 : 0,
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
      </div>
    </div>
  );
}
