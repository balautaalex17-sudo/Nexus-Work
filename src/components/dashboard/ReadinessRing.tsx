"use client";

import { useEffect, useRef, useState } from "react";

// The Dashboard hero centerpiece: an SVG ring that draws itself to the learner's
// readiness % while the number counts up from zero. Both animations run once on
// mount and are skipped entirely under prefers-reduced-motion (final state shown
// immediately). No chart library — same hand-rolled-SVG approach as Diagnostics.

const SIZE = 208;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;
const COUNT_MS = 1100;

interface ReadinessRingProps {
  /** 0–100. */
  value: number;
  /** Localized "Exam readiness" label. */
  label: string;
  /** Readiness band, e.g. "On track". */
  band: string;
  /** CEFR level, when known. */
  level?: string | null;
  /** Defer the draw + count-up until the ring scrolls into view (landing close
   *  ring). Default false = animate on mount (the dashboard hero ring). */
  animateOnView?: boolean;
}

export function ReadinessRing({ value, label, band, level, animateOnView = false }: ReadinessRingProps) {
  const target = Math.max(0, Math.min(100, Math.round(value)));
  // `filled` flips once the animation starts so the stroke-dashoffset CSS
  // transition runs.
  const [filled, setFilled] = useState(false);
  const [display, setDisplay] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      setFilled(true);
      setDisplay(target);
      return;
    }

    let raf = 0;
    let countRaf = 0;
    const start = () => {
      raf = requestAnimationFrame(() => setFilled(true));
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / COUNT_MS);
        const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
        setDisplay(Math.round(eased * target));
        if (t < 1) countRaf = requestAnimationFrame(tick);
      };
      countRaf = requestAnimationFrame(tick);
    };

    let io: IntersectionObserver | undefined;
    if (animateOnView && rootRef.current) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            start();
            io?.disconnect();
          }
        },
        { threshold: 0.4 },
      );
      io.observe(rootRef.current);
    } else {
      start();
    }

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(countRaf);
      io?.disconnect();
    };
  }, [target, animateOnView]);

  const offset = filled ? CIRC * (1 - target / 100) : CIRC;

  return (
    <div ref={rootRef} className="relative grid place-items-center" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id="readiness-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5D7052" />
            <stop offset="100%" stopColor="#183F73" />
          </linearGradient>
        </defs>
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#E6DCCD"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="url(#readiness-ring-grad)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-5xl font-bold leading-none text-[#2C2C24]" aria-label={`${target}%`}>
            {display}
            <span className="align-top text-2xl">%</span>
          </p>
          <p className="eyebrow mt-2">{label}</p>
          <p className="mt-1 text-sm font-semibold text-[#5D7052]">
            {band}
            {level ? ` · ${level}` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
