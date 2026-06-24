"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/motion";

// Decorative hero ambience: a few glassy exam orbs and soft bokeh circles that
// drift slowly and lean a couple of pixels toward the cursor (parallax). Purely
// ornamental, sits behind the hero content (-z-10), pointer-events: none. The
// idle drift is CSS (transform/opacity only); the parallax is a single throttled
// mousemove that sets a transform per orb wrapper. Both are disabled under
// prefers-reduced-motion (CSS kills the drift; JS skips the listener).

interface Orb {
  label: string;
  color: string;
  size: number;
  depth: number; // px the orb leans per unit cursor offset
  dur: string;
  dx: string;
  dy: string;
  pos: CSSProperties;
}

const ORBS: Orb[] = [
  {
    label: "IELTS",
    color: "#C18C5D",
    size: 78,
    depth: 14,
    dur: "8.5s",
    dx: "13px",
    dy: "-17px",
    pos: { top: "5%", left: "1%" },
  },
  {
    label: "DELE",
    color: "#5D7052",
    size: 54,
    depth: 20,
    dur: "9s",
    dx: "11px",
    dy: "15px",
    pos: { top: "2%", left: "40%" },
  },
  {
    label: "CAE",
    color: "#183F73",
    size: 54,
    depth: 18,
    dur: "9.5s",
    dx: "10px",
    dy: "14px",
    pos: { top: "10%", right: "3%" },
  },
  {
    label: "CPE",
    color: "#2C2C24",
    size: 48,
    depth: 24,
    dur: "11s",
    dx: "12px",
    dy: "-13px",
    pos: { top: "42%", left: "46%" },
  },
  {
    label: "FCE",
    color: "#5D7052",
    size: 60,
    depth: 22,
    dur: "10.5s",
    dx: "-12px",
    dy: "16px",
    pos: { top: "56%", left: "5%" },
  },
  {
    label: "DELF",
    color: "#C18C5D",
    size: 58,
    depth: 16,
    dur: "10s",
    dx: "-11px",
    dy: "-15px",
    pos: { bottom: "5%", left: "28%" },
  },
  {
    label: "TOEFL",
    color: "#2C2C24",
    size: 72,
    depth: 28,
    dur: "11.5s",
    dx: "-14px",
    dy: "-15px",
    pos: { bottom: "8%", right: "9%" },
  },
];

interface Bokeh {
  color: string;
  size: number;
  dur: string;
  dx: string;
  dy: string;
  delay: string;
  pos: CSSProperties;
}

const BOKEH: Bokeh[] = [
  { color: "rgba(93,112,82,0.22)", size: 220, dur: "22s", dx: "30px", dy: "-22px", delay: "0s", pos: { top: "4%", left: "16%" } },
  { color: "rgba(193,140,93,0.20)", size: 180, dur: "26s", dx: "-26px", dy: "20px", delay: "-6s", pos: { top: "40%", right: "10%" } },
  { color: "rgba(24,63,115,0.16)", size: 150, dur: "24s", dx: "22px", dy: "26px", delay: "-3s", pos: { bottom: "6%", left: "30%" } },
  { color: "rgba(93,112,82,0.16)", size: 130, dur: "28s", dx: "-20px", dy: "-18px", delay: "-9s", pos: { top: "20%", left: "44%" } },
  { color: "rgba(193,140,93,0.14)", size: 200, dur: "30s", dx: "18px", dy: "-24px", delay: "-12s", pos: { bottom: "26%", right: "30%" } },
  { color: "rgba(24,63,115,0.12)", size: 160, dur: "27s", dx: "-24px", dy: "18px", delay: "-5s", pos: { top: "8%", left: "60%" } },
  { color: "rgba(93,112,82,0.14)", size: 170, dur: "25s", dx: "20px", dy: "22px", delay: "-15s", pos: { bottom: "12%", left: "12%" } },
];

export function HeroOrbs() {
  const wrapsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Motion is force-enabled, but still skip cursor parallax on touch (no fine
    // pointer) — it has nothing to react to there.
    const reduce =
      prefersReducedMotion() ||
      (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches);
    if (reduce) return;

    let raf = 0;
    let tx = 0;
    let ty = 0;
    const onMove = (e: MouseEvent) => {
      // Normalized -1..1 offset from viewport center.
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        ORBS.forEach((orb, i) => {
          const el = wrapsRef.current[i];
          if (el) el.style.transform = `translate3d(${(-tx * orb.depth).toFixed(1)}px, ${(-ty * orb.depth).toFixed(1)}px, 0)`;
        });
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Ambient bokeh */}
      {BOKEH.map((b, i) => (
        <span
          key={`bk-${i}`}
          className="hero-bokeh absolute rounded-full"
          style={
            {
              ...b.pos,
              width: b.size,
              height: b.size,
              background: `radial-gradient(circle, ${b.color} 0%, transparent 70%)`,
              "--bk-dur": b.dur,
              "--bk-dx": b.dx,
              "--bk-dy": b.dy,
              "--bk-delay": b.delay,
            } as CSSProperties
          }
        />
      ))}

      {/* Glassy exam orbs (parallax wrapper + idle-float inner) */}
      {ORBS.map((orb, i) => (
        <div
          key={orb.label}
          ref={(el) => {
            wrapsRef.current[i] = el;
          }}
          className="hero-parallax absolute"
          style={orb.pos}
        >
          <div
            className="hero-orb flex items-center justify-center rounded-full border border-white/60 bg-white/35 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)] backdrop-blur-md"
            style={
              {
                width: orb.size,
                height: orb.size,
                "--orb-dur": orb.dur,
                "--orb-dx": orb.dx,
                "--orb-dy": orb.dy,
                "--orb-delay": `${i * -1.5}s`,
              } as CSSProperties
            }
          >
            <span className="font-display text-[12px] font-bold tracking-tight" style={{ color: orb.color }}>
              {orb.label}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
