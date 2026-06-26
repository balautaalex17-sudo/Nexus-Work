"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// A generic progress ring — the same hand-rolled SVG + stroke-dashoffset draw as
// the dashboard ReadinessRing, generalized so the goal ring and the vocab horizon
// share one primitive. No chart library. Draws once on mount.

interface RingProps {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  trackColor?: string;
  from?: string;
  to?: string;
  gradientId: string;
  children?: ReactNode;
  className?: string;
}

export function Ring({
  value,
  size = 84,
  stroke = 9,
  trackColor = "#E6DCCD",
  from = "#5D7052",
  to = "#183F73",
  gradientId,
  children,
  className,
}: RingProps) {
  const target = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setFilled(true);
      return;
    }
    const raf = requestAnimationFrame(() => setFilled(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const offset = filled ? circ * (1 - target) : circ;

  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
