"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// THE VALUE LOOP — "The Hopping Trail", rough sketchbook edition. Four rough
// hand-drawn pencil kangaroos (gpt-image-2, cut out under public/mascot/trail-
// rough-*.webp) are ONE character at four moments: generated → marked →
// explained → remembered → (again). It runs on ONE master rhythm: a JS conductor
// wakes ONE mascot at a time in trail order (each plays whole sprite cycles so it
// parks on frame 0), a sage travel-dot glides the feet line between them, the
// resting three DIM so the awake one is spotlit, its number ring pops, and after
// the fourth the "again" curl winks before a still rest beat. Hover / tap still
// wakes a card. The card sits on a generated rough sketchbook plate (trail-bg.webp,
// mossy corners + botanicals + grass) inside a hand-drawn wobbly border, under a
// heading with a green brush-underline. Conductor pauses off-screen. Motion classes
// in globals.css; site force-enables motion (src/lib/motion.ts).

type Step = {
  key: string;
  Icon: typeof PenNib;
  sprite: string;
  frames: number;
  aspect: number; // cell w/h from active/gen-trail-sprites.mjs
  dur: string; // one sprite cycle
  playMs: number;
  cycles: number; // whole cycles per wake (integer → clean park on frame 0)
  motion: string; // gross-motion keyframe over the stepped frames
  motionDur: string;
  motionEase: string;
};

// NOTE: read/think/pack aspects are provisional (placeholder = the leap strip)
// until the rough read/think/pack sheets are cut; the leap (hop) is final.
const STEPS: Step[] = [
  { key: "generated", Icon: PenNib, sprite: "/mascot/trail-rough-read.webp", frames: 4, aspect: 0.67, dur: "2.6s", playMs: 2600, cycles: 1, motion: "feature-breathe", motionDur: "2.6s", motionEase: "ease-in-out" },
  { key: "marked", Icon: Check, sprite: "/mascot/trail-rough-hop.webp", frames: 6, aspect: 0.7694, dur: "0.85s", playMs: 850, cycles: 2, motion: "feature-hop-motion", motionDur: "0.85s", motionEase: "linear" },
  { key: "explained", Icon: Lightbulb, sprite: "/mascot/trail-rough-think.webp", frames: 4, aspect: 0.6625, dur: "2.6s", playMs: 2600, cycles: 1, motion: "feature-sway", motionDur: "3.4s", motionEase: "ease-in-out" },
  { key: "remembered", Icon: Bookmark, sprite: "/mascot/trail-rough-pack.webp", frames: 5, aspect: 0.8175, dur: "0.9s", playMs: 900, cycles: 2, motion: "feature-walk-motion", motionDur: "0.9s", motionEase: "ease-in-out" },
];

const CARD_CENTERS = [11.5, 37.2, 62.8, 88.5]; // % of content width (4-col grid)
const BEAT_GAP_MS = 260;
const AGAIN_MS = 2600;
const REST_MS = 3200;
const FIRST_BEAT_MS = 2000;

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
  dim,
  label,
  sub,
}: {
  step: Step;
  index: number;
  live: boolean;
  dim: boolean;
  label: string;
  sub: string;
}) {
  const [hovering, setHovering] = useState(false);
  const [tapPlaying, setTapPlaying] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playing = hovering || tapPlaying || live;

  useEffect(() => () => { if (tapTimer.current) clearTimeout(tapTimer.current); }, []);

  const wakeOnTap = () => {
    setTapPlaying(true);
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => setTapPlaying(false), step.playMs);
  };

  const trackAnim = playing ? `feature-sprite ${step.dur} steps(${step.frames}) infinite` : undefined;
  const spriteAnim = playing ? `${step.motion} ${step.motionDur} ${step.motionEase} infinite` : undefined;

  return (
    <div
      className={cn("loop-card group relative", live && "live", dim && !hovering && !tapPlaying && "dim")}
      style={{ "--card-delay": `${index * 0.09}s` } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovering(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovering(false); }}
      onClick={wakeOnTap}
    >
      <div className="loop-card-body flex flex-col items-center gap-2.5 text-center">
        <span className="loop-num" aria-hidden>{index + 1}</span>
        <span className="sr-only">{`Step ${index + 1}:`}</span>
        <div className="feature-mascot relative flex h-24 items-end justify-center md:h-28">
          {imgOk ? (
            <div className="feature-sprite h-20 md:h-24" style={{ aspectRatio: String(step.aspect), animation: spriteAnim }}>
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
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5D7052]/10">
              <step.Icon size={24} weight="regular" color="#5D7052" />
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
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [beat, setBeat] = useState(-2); // -2 not started, 0-3 card, 4 "again", -1 rest

  useEffect(() => {
    const el = loopRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const isIn = Boolean(e?.isIntersecting);
        setVisible(isIn);
        if (isIn && !el.classList.contains("in")) {
          el.classList.add("in");
          setStarted(true);
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const t0 = setTimeout(() => setBeat(0), FIRST_BEAT_MS);
    return () => clearTimeout(t0);
  }, [started]);

  useEffect(() => {
    if (beat === -2 || !visible) return;
    const dur =
      beat >= 0 && beat < 4
        ? STEPS[beat].playMs * STEPS[beat].cycles + BEAT_GAP_MS
        : beat === 4
          ? AGAIN_MS
          : REST_MS;
    const next = beat >= 0 && beat < 4 ? beat + 1 : beat === 4 ? -1 : 0;
    const timer = setTimeout(() => setBeat(next), dur);
    return () => clearTimeout(timer);
  }, [beat, visible]);

  const activeCard = beat >= 0 && beat < 4 ? beat : -1;
  const runnerLeft = CARD_CENTERS[activeCard >= 0 ? activeCard : 0];
  const runnerOn = activeCard >= 0;

  return (
    <div ref={loopRef} className={cn("feature-loop", beat === 4 && "again-live")}>
      <div className="relative mx-auto mb-9 w-fit max-w-2xl px-3 text-center md:mb-12">
        <h2 className="loop-heading font-display text-[26px] font-bold leading-[1.12] tracking-tight text-[#2C2C24] md:text-[38px]">
          {t("loop.title")}
        </h2>
        <HeadingMark />
      </div>

      <div className="loop-frame relative">
        <CardBorder />
        <div className="relative grid grid-cols-2 gap-x-6 gap-y-12 px-6 py-9 sm:px-10 md:gap-x-8 md:px-14 md:py-12 lg:grid-cols-4">
          <TrailDesktop runnerLeft={runnerLeft} runnerOn={runnerOn} />
          {STEPS.map((step, i) => (
            <LoopCard
              key={step.key}
              step={step}
              index={i}
              live={beat === i}
              dim={activeCard >= 0 && i !== activeCard}
              label={t(`features.${step.key}.label`)}
              sub={t(`features.${step.key}.sub`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
