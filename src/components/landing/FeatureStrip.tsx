"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// THE VALUE LOOP — "One Hero" edition. A SINGLE pencil kangaroo travels the trail
// (CSS `left` glide between the 4 step anchors) and swaps pose per step
// (read → mark → think → remember) with a blur-mask fade-in, while the active step
// card highlights. One character telling one story — not four in a row. On mobile the
// mascot centers above the 2×2 cards and just swaps pose. Motion pauses off screen.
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

// Consolidated hero sheet: 4 contextual poses (read / mark / think / pack), 2 frames
// each, ALL cut to one uniform cell (aspect 0.7032) so pose swaps never jump. These
// are STATIC poses (not walk cycles), so gross motion stays gentle breathe/sway —
// a hop/walk would make a standing pose look like it's sliding.
const STEPS: Step[] = [
  { key: "generated", Icon: PenNib, sprite: "/mascot/hero-read.webp", frames: 2, aspect: 0.7032, dur: "1.1s", motion: "feature-breathe", motionDur: "3s", motionEase: "ease-in-out" },
  { key: "marked", Icon: Check, sprite: "/mascot/hero-marked.webp", frames: 2, aspect: 0.7032, dur: "1s", motion: "feature-breathe", motionDur: "2.8s", motionEase: "ease-in-out" },
  { key: "explained", Icon: Lightbulb, sprite: "/mascot/hero-think.webp", frames: 2, aspect: 0.7032, dur: "1.3s", motion: "feature-sway", motionDur: "3.4s", motionEase: "ease-in-out" },
  { key: "remembered", Icon: Bookmark, sprite: "/mascot/hero-pack.webp", frames: 2, aspect: 0.7032, dur: "1.1s", motion: "feature-breathe", motionDur: "3s", motionEase: "ease-in-out" },
];

const CARD_CENTERS = [11.5, 37.2, 62.8, 88.5]; // % of content width (4-col grid)
const DWELL_MS = 2600; // time the hero rests on each step (glide ~0.7s + ~1.9s held)

// Desktop trail path (viewBox 0 0 1000 40, preserveAspectRatio none). y=20 baseline
// = feet line; flat under each step, gentle crest between, a loop-back curl at end.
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

// Botanical corner sprig (sketchy sage, matches the ink mascot) — sways as the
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

// The single desktop trail (the ground the hero travels along) + the "again" curl.
function HeroTrail() {
  const maskId = `trail-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="hero-trail hidden lg:block" aria-hidden>
      <svg className="trail-main" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <defs>
          <mask id={maskId}>
            <path d={TRAIL_D} pathLength={1} className="trail-reveal" stroke="#fff" strokeWidth={18} fill="none" strokeLinecap="round" />
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
          <path d={TRAIL_D} pathLength={1000} className="trail-ink" />
        </g>
      </svg>
      <span className="loop-again font-display italic">again</span>
    </div>
  );
}

// The ONE traveling kangaroo. `left` glides between step anchors (desktop) or centers
// (mobile); the pose is key-ed on the step so it blur-fades in on each swap.
function HeroMascot({ step, leftPct, playing }: { step: Step; leftPct: number; playing: boolean }) {
  const [imgOk, setImgOk] = useState(true);
  const clipAnim = playing ? `${step.motion} ${step.motionDur} ${step.motionEase} infinite` : undefined;
  const trackAnim = playing ? `feature-sprite ${step.dur} steps(${step.frames}) infinite` : undefined;

  return (
    <div className="hero-mascot" style={{ "--hero-left": `${leftPct}%` } as CSSProperties} aria-hidden>
      {imgOk ? (
        <div key={step.key} className="hero-pose">
          <div className="hero-pose-clip" style={{ aspectRatio: String(step.aspect), animation: clipAnim }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: next/image can't do the steps() clip, and onError swaps in the icon fallback */}
            <img
              src={step.sprite}
              alt=""
              className="hero-pose-img"
              style={{ width: `${step.frames * 100}%`, animation: trackAnim }}
              onError={() => setImgOk(false)}
            />
          </div>
        </div>
      ) : (
        <div key={step.key} className="hero-pose hero-pose-fallback">
          <step.Icon size={30} weight="regular" color="#5D7052" />
        </div>
      )}
    </div>
  );
}

function StepCard({ index, live, label, sub }: { index: number; live: boolean; label: string; sub: string }) {
  return (
    <div
      className={cn("loop-card group relative", live && "live")}
      style={{ "--card-delay": `${index * 0.09}s` } as CSSProperties}
    >
      <div className="loop-card-body flex flex-col items-center gap-2 text-center">
        <span className="loop-num" aria-hidden>{index + 1}</span>
        <span className="sr-only">{`Step ${index + 1}:`}</span>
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

  // The hero walks the loop: one step at a time on an unbroken cycle, restarting at
  // step 1 on re-entry. Only runs while on screen.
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
        <div className="relative px-6 py-9 sm:px-10 md:px-14 md:py-12">
          {/* the hero stage: the single kangaroo travels the trail here */}
          <div className="hero-stage relative">
            <HeroTrail />
            <HeroMascot step={STEPS[active]} leftPct={CARD_CENTERS[active]} playing={visible} />
          </div>
          {/* the four steps, no per-card mascot; the active one highlights */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:gap-x-8 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <StepCard
                key={step.key}
                index={i}
                live={visible && i === active}
                label={t(`features.${step.key}.label`)}
                sub={t(`features.${step.key}.sub`)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
