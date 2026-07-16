"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { userPrefersReducedMotion } from "@/lib/motion";
import { JourneyPaperCard } from "./JourneyPaperCard";

// The app-accurate loop (generate → submit → compare → save mistake → practise
// another) beside a marked-paper card. On scroll-in, PROGRESS
// CLIMBS through the five steps on a loop, and the card's beats are LOCKED to the
// active step (it receives `step` and runs the matching cursor beat for each
// number 1..5). Reduced-motion shows the final states, no loops. (It owns its
// entrance, so the page must NOT wrap it in <Reveal>.)
//
// Below `lg` the vertical stepper and the card used to render as two stacked
// blocks — the sync between "step 3 lights up" and "the card highlights the
// drill pill" was invisible because they never shared a screen. Below `lg` we
// now render a horizontal step rail + a fixed-height caption slot directly
// above the card, so the whole beat plays in one viewport. `lg`+ renders the
// original two-column layout untouched.

const STEP_KEYS = ["generated", "marked", "captured", "drilled", "readiness"] as const;

export function JourneyShowcase() {
  const t = useTranslations("landing");
  const STEPS = STEP_KEYS.map((k, i) => ({
    n: String(i + 1),
    title: t(`journey.${k}.title`),
    body: t(`journey.${k}.body`),
  }));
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
    if (userPrefersReducedMotion()) {
      setActive(STEP_KEYS.length - 1);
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
      if (i < 0) timer = setTimeout(() => step(0), 1000);
      else if (i === 0) timer = setTimeout(() => step(1), 2400);
      else if (i === 1) timer = setTimeout(() => step(2), 3200);
      else if (i < STEP_KEYS.length - 1) timer = setTimeout(() => step(i + 1), 2400);
      else timer = setTimeout(() => step(-1), 3400);
    };
    step(-1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shown]);

  // Reset (-1) shows step 1's copy in the idle color until the climb begins.
  const activeIdx = active >= 0 ? active : 0;
  const activeStep = STEPS[activeIdx];

  return (
    <div ref={ref} className="landing-exercise-demo-shell">
      {/* Desktop (`lg`+) — byte-identical to the original two-column layout. */}
      <div className="hidden gap-10 lg:grid lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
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
                        : "border border-[#DED8CF] text-[#6E6A5B]",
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
                  <p className="mt-0.5 text-sm text-[#676256]">{step.body}</p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* The marked paper — its beats are locked to the active step number. */}
        <div
          className={cn("reveal-up lg:-mt-12 xl:-mt-20", shown && "in")}
          style={{ "--reveal-delay": "0.15s" } as CSSProperties}
        >
          <JourneyPaperCard shown={shown} step={active} />
        </div>
      </div>

      {/* Mobile/tablet (below `lg`) — a horizontal step rail + a synced caption
          sit directly above the card, so the "number lights up → card acts"
          sync finally shares one screen. */}
      <div className={cn("reveal-up lg:hidden", shown && "in")}>
        <div className="flex items-center" aria-hidden>
          {STEPS.map((step, i) => {
            const done = active >= 0 && i <= active;
            const current = i === active;
            return (
              <Fragment key={step.n}>
                <span
                  className={cn(
                    "flex h-8 w-8 flex-none items-center justify-center rounded-full text-xs font-bold transition-all duration-500",
                    done
                      ? "bg-[#5D7052] text-white shadow-[0_4px_12px_-4px_rgba(93,112,82,0.5)]"
                      : "border border-[#DED8CF] text-[#6E6A5B]",
                    current && "scale-110 ring-4 ring-[#5D7052]/20",
                  )}
                >
                  {step.n}
                </span>
                {i < STEPS.length - 1 ? (
                  <span className="relative mx-1.5 h-[2px] flex-1 overflow-hidden rounded-full bg-[#E6E0D6]">
                    <span
                      className={cn(
                        "absolute inset-0 origin-left rounded-full bg-[#5D7052] transition-transform duration-700 ease-out",
                        active > i ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </span>
                ) : null}
              </Fragment>
            );
          })}
        </div>

        {/* Fixed-height caption slot — the active step's title/body, so the
            card below never jumps as the copy length changes between steps.
            Reuses the existing pose-swap fade (`ld-pose-in`, already defined
            in globals.css for the Learn Showcase mascot/caption swaps). */}
        <div key={active} className="ld-pose-in mt-4 min-h-[92px]">
          <h3
            className={cn(
              "font-display text-lg font-semibold transition-colors duration-500",
              active >= 0 ? "text-[#5D7052]" : "text-[#2C2C24]",
            )}
          >
            {activeStep.title}
          </h3>
          <p className="mt-0.5 text-sm text-[#676256]">{activeStep.body}</p>
        </div>

        <div className="mt-5">
          <JourneyPaperCard shown={shown} step={active} />
        </div>
      </div>
    </div>
  );
}
