"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// THE VALUE LOOP — "The Hopping Trail", rough sketchbook edition. Four rough
// hand-drawn pencil kangaroos (gpt-image-2, cut under public/mascot/trail-rough-*.webp)
// are ONE character at four moments: generated → marked → explained → remembered.
// Every mascot is ALWAYS alive while the strip is on screen: its drawn action (frame
// loop) + its gross motion + a gentle idle breathe all run continuously, so the scene
// never freezes and never "disappears". A sage travel-dot and a number-pop trace the
// trail ONE station at a time on a calm, unbroken cycle (the "one after the other"
// accent) — it loops forever with no dead rest beat. The card sits on a generated rough
// sketchbook plate (trail-bg.webp) warmed to the page tone, inside a hand-drawn wobbly
// border, under a heading with a green brush-underline. Motion pauses off screen for CPU.
// Classes in globals.css; site force-enables motion (src/lib/motion.ts).

type Step = {
  key: string;
  Icon: typeof PenNib;
  sprite: string;
  frames: number;
  aspect: number; // cell w/h from active/gen-trail-sprites.mjs
  dur: string; // one sprite-frame cycle
  motion: string; // gross-motion keyframe over the stepped frames
  motionDur: string;
  motionEase: string;
};

const STEPS: Step[] = [
  { key: "generated", Icon: PenNib, sprite: "/mascot/trail-rough-read.webp", frames: 4, aspect: 0.67, dur: "2.6s", motion: "feature-breathe", motionDur: "2.6s", motionEase: "ease-in-out" },
  { key: "marked", Icon: Check, sprite: "/mascot/trail-rough-hop.webp", frames: 5, aspect: 0.53, dur: "0.95s", motion: "feature-hop-motion", motionDur: "0.95s", motionEase: "linear" },
  { key: "explained", Icon: Lightbulb, sprite: "/mascot/trail-rough-think.webp", frames: 4, aspect: 0.6625, dur: "2.8s", motion: "feature-sway", motionDur: "3.4s", motionEase: "ease-in-out" },
  { key: "remembered", Icon: Bookmark, sprite: "/mascot/trail-rough-pack.webp", frames: 5, aspect: 0.8175, dur: "0.95s", motion: "feature-walk-motion", motionDur: "0.95s", motionEase: "ease-in-out" },
];

const CARD_CENTERS = [11.5, 37.2, 62.8, 88.5]; // % of content width (4-col grid)
const DWELL_MS = 2200; // how long the highlight lands on each station (it plays while landed)

// Desktop trail path (viewBox 0 0 1000 40, preserveAspectRatio none). y=20 baseline
// = feet line; flat under each mascot, gentle crest between, a loop-back curl at end.
const TRAIL_D =
  "M87 20 C112 20 122 20 138 20 C182 20 208 17.6 246 17.6 C300 17.6 322 20 360 20 " +
  "C392 20 402 20 416 20 C462 20 486 17.8 516 17.8 C560 17.8 578 20 616 20 " +
  "C648 20 660 20 674 20 C710 20 732 17.6 762 17.6 C808 17.6 834 20 862 20 " +
  "C884 20 902 20 918 19.6 C938 19.1 951 17.5 958 13.6 C963 10 962 4.8 954 4.8 " +
  "C946.5 4.8 945 11.6 952 13.6 C957.5 15.1 962 12.6 964.5 9.4";

// Hand-drawn wobbly rounded-rect card border (non-scaling stroke, stretched to fit).
const BORDER_D =
  "M44 12 C300 8 700 8 956 12 C984 13 990 26 989 46 L985 330 C986 356 974 366 950 367 " +
  "C650 371 350 371 50 367 C26 366 13 356 15 330 L11 46 C10 26 17 13 44 12 Z";

function CardBorder() {
  return (
    <svg className="loop-border" viewBox="0 0 1000 380" preserveAspectRatio="none" fill="none" aria-hidden>
      <path d={BORDER_D} stroke="#8a9a76" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// Rough green brush-underline under the heading, draws in on entrance.
function HeadingMark() {
  return (
    <svg className="loop-underline" viewBox="0 0 320 22" preserveAspectRatio="none" fill="none" aria-hidden>
      <path d="M6 13 C70 6 150 5 214 9 C250 11 288 10 314 6" pathLength={1} stroke="#8a9a76" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

// Botanical corner sprig (sketchy sage, matches the ink mascots) — sways as the
// restored "old animated background".
function Sprig({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 70" fill="none" aria-hidden>
      <path d="M30 70 C 30 48 28 30 24 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 46 C 16 44 10 36 9 26 C 20 27 27 33 28 46 Z" fill="currentColor" opacity="0.75" />
      <path d="M27 34 C 38 30 45 22 46 12 C 35 14 28 21 27 34 Z" fill="currentColor" opacity="0.6" />
      <path d="M26 22 C 17 18 13 11 13 3 C 22 6 27 13 26 22 Z" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

function TrailDesktop({ runnerLeft, runnerOn }: { runnerLeft: number; runnerOn: boolean }) {
  const maskId = `trail-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="trail-overlay hidden lg:block" aria-hidden>
      <svg className="trail-main" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <defs>
          <mask id={maskId}>
            <path d={TRAIL_D} pathLength={1} className="trail-reveal" stroke="#fff" strokeWidth={18} fill="none" strokeLinecap="round" />
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
          <path d={TRAIL_D} pathLength={1000} className="trail-ink" />
          <circle cx={56} cy={20} r={2} className="trail-dot" />
        </g>
      </svg>
      <span className="trail-runner" style={{ left: `${runnerLeft}%`, opacity: runnerOn ? 1 : 0 }} />
      <span className="loop-again font-display italic">again</span>
    </div>
  );
}

function TrailGround() {
  return (
    <svg className="trail-ground lg:hidden" viewBox="0 0 64 10" aria-hidden>
      <path d="M5 5.2 C18 3.6 30 6.6 44 4.8 C51 3.9 56 5.2 59 4.8" className="trail-ink" />
    </svg>
  );
}

function LoopCard({
  step,
  index,
  live,
  label,
  sub,
}: {
  step: Step;
  index: number;
  live: boolean;
  label: string;
  sub: string;
}) {
  const [imgOk, setImgOk] = useState(true);

  // A mascot is frozen on frame 0 until the highlight nears it; only the live station
  // plays. The 0.35s delay is a bit shorter than the 0.6s travel-dot glide, so it
  // starts moving just BEFORE the dot reaches it (anticipation), not on arrival.
  const trackAnim = live ? `feature-sprite ${step.dur} steps(${step.frames}) 0.35s infinite` : undefined;
  const spriteAnim = live ? `${step.motion} ${step.motionDur} ${step.motionEase} 0.35s infinite` : undefined;

  return (
    <div
      className={cn("loop-card group relative", live && "live")}
      style={{ "--card-delay": `${index * 0.09}s` } as CSSProperties}
    >
      <div className="loop-card-body flex flex-col items-center gap-2.5 text-center">
        <span className="loop-num" aria-hidden>{index + 1}</span>
        <span className="sr-only">{`Step ${index + 1}:`}</span>
        <div className="feature-mascot relative mb-2 flex h-28 items-end justify-center pb-3 md:h-32">
          {imgOk ? (
            <div className="feature-sprite h-24 md:h-28" style={{ aspectRatio: String(step.aspect), animation: spriteAnim }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: next/image can't do the steps() clip, and onError swaps in the icon fallback */}
              <img
                src={step.sprite}
                alt=""
                className="feature-sprite-track"
                style={{ width: `${step.frames * 100}%`, animation: trackAnim }}
                onError={() => setImgOk(false)}
                loading="lazy"
              />
            </div>
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5D7052]/10">
              <step.Icon size={26} weight="regular" color="#5D7052" />
            </span>
          )}
          <TrailGround />
        </div>
        <span className="font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">{label}</span>
        <span className="text-[12.5px] leading-snug text-[#65645C] [text-wrap:balance]">{sub}</span>
      </div>
    </div>
  );
}

export function FeatureStrip() {
  const t = useTranslations("landing");
  const loopRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = loopRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const isIn = Boolean(e?.isIntersecting);
        setVisible(isIn);
        if (isIn) el.classList.add("in");
      },
      { threshold: 0.3, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The one-at-a-time highlight: a calm, unbroken cycle that never rests dead. Only
  // the station it has landed on animates; the cycle restarts at station 1 on re-entry.
  useEffect(() => {
    if (!visible) return;
    setActive(0);
    const id = setInterval(() => setActive((a) => (a + 1) % STEPS.length), DWELL_MS);
    return () => clearInterval(id);
  }, [visible]);

  return (
    <div ref={loopRef} className="feature-loop">
      <div className="relative mx-auto mb-9 w-fit max-w-2xl px-3 text-center md:mb-12">
        <h2 className="loop-heading font-display text-[26px] font-bold leading-[1.12] tracking-tight text-[#2C2C24] md:text-[38px]">
          {t("loop.title")}
        </h2>
        <HeadingMark />
      </div>

      <div className="loop-frame relative">
        {/* restored old animated background: swaying botanical corners + drifting petals */}
        <Sprig className="loop-sprig loop-sprig-l pointer-events-none absolute left-2 top-1 h-16 w-16 text-[#A9B79A] opacity-70 md:left-5 md:h-20 md:w-20" />
        <Sprig className="loop-sprig loop-sprig-r pointer-events-none absolute right-2 top-1 h-16 w-16 -scale-x-100 text-[#A9B79A] opacity-70 md:right-5 md:h-20 md:w-20" />
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className={`loop-petal loop-petal-${n}`} aria-hidden />
        ))}
        <CardBorder />
        <div className="relative grid grid-cols-2 gap-x-6 gap-y-12 px-6 py-9 sm:px-10 md:gap-x-8 md:px-14 md:py-12 lg:grid-cols-4">
          <TrailDesktop runnerLeft={CARD_CENTERS[active]} runnerOn={visible} />
          {STEPS.map((step, i) => (
            <LoopCard
              key={step.key}
              step={step}
              index={i}
              live={visible && i === active}
              label={t(`features.${step.key}.label`)}
              sub={t(`features.${step.key}.sub`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
