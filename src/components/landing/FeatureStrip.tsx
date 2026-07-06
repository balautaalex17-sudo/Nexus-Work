"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The practice loop as one warm parchment card: four graduation-capped kangaroos
// (Alex-art re-generated via gpt-image-2, cut out under public/mascot/trail-*.webp),
// one per step, each hopping IN PLACE on a continuous dotted trail that ends in an
// "again" loop marker. HYBRID motion: each sheet is a few gross leg-articulation
// frames played `steps(N)` while CSS owns the smooth 60fps vertical arc + a contact
// shadow (the drawn frames are baseline-aligned in the pipeline, so no double-lift).
// Background layers animate too: trail flow, a rolling active-station sweep, botanical
// sway, drifting petals, the spinning "again". All keyframes live in globals.css.
// GPU budget: only the 4 sprite tracks get will-change; nothing blurred moves.
// A failed image degrades to the step's Phosphor icon so the strip is never broken.
// Motion is force-enabled site-wide (src/lib/motion.ts), so it plays regardless of OS.

type Station = {
  key: string;
  Icon: typeof PenNib;
  src: string;
  frames: number;
  aspect: number;
  kind: "hop" | "calm";
  dur: string; // step + arc duration (kept equal so legs sync with the arc)
  delay: string;
};

const STATIONS: Station[] = [
  { key: "generated", Icon: PenNib, src: "/mascot/trail-read.webp", frames: 4, aspect: 0.56, kind: "calm", dur: "3.8s", delay: "0s" },
  { key: "marked", Icon: Check, src: "/mascot/trail-hop.webp", frames: 6, aspect: 0.435, kind: "hop", dur: "1.5s", delay: "-0.5s" },
  { key: "explained", Icon: Lightbulb, src: "/mascot/trail-think.webp", frames: 4, aspect: 0.515, kind: "calm", dur: "4.3s", delay: "-1.4s" },
  { key: "remembered", Icon: Bookmark, src: "/mascot/trail-pack.webp", frames: 5, aspect: 0.425, kind: "hop", dur: "1.75s", delay: "-0.9s" },
];

const SWEEP = 5.6; // seconds for the 1->2->3->4->again ring sweep

export function FeatureStrip() {
  const t = useTranslations("landing");
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 text-center md:mb-10">
        <p className="eyebrow">{t("loop.eyebrow")}</p>
        <h2 className="mx-auto mt-3 max-w-2xl text-balance font-display text-[26px] font-semibold leading-[1.15] text-[#2C2C24] md:text-[34px]">
          {t("loop.title")}
        </h2>
      </div>

      <div
        ref={ref}
        className={cn(
          "trail-card relative overflow-hidden rounded-[1.9rem] border border-[#E6DCCD] px-5 py-9 sm:px-8 md:px-12 md:py-12",
          shown && "trail-live",
        )}
      >
        {/* botanical corners */}
        <Sprig className="pointer-events-none absolute left-2 top-1 h-16 w-16 origin-bottom text-[#A9B79A] opacity-70 md:left-5 md:h-20 md:w-20" />
        <Sprig className="trail-sway-b pointer-events-none absolute right-2 top-1 h-16 w-16 origin-bottom -scale-x-100 text-[#A9B79A] opacity-70 md:right-5 md:h-20 md:w-20" />

        {/* drifting petals */}
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className={`trail-petal trail-petal-${n}`} aria-hidden />
        ))}

        {/* continuous dotted trail + again marker (desktop only; mobile stacks 2x2) */}
        <TrailPath className="pointer-events-none absolute inset-x-10 bottom-[92px] hidden h-16 lg:block" />
        <div className="trail-again pointer-events-none absolute bottom-[104px] right-6 hidden flex-col items-center gap-1 text-[#8FA07E] lg:flex">
          <LoopArrow className="trail-again-spin h-6 w-6" />
          <span className="font-display text-[13px] italic">{t("loop.again")}</span>
        </div>

        <div className="relative grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-6">
          {STATIONS.map((s, i) => (
            <StationCard
              key={s.key}
              station={s}
              index={i}
              label={t(`features.${s.key}.label`)}
              sub={t(`features.${s.key}.sub`)}
              shown={shown}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StationCard({
  station,
  index,
  label,
  sub,
  shown,
}: {
  station: Station;
  index: number;
  label: string;
  sub: string;
  shown: boolean;
}) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <div
      className={cn("trail-item flex flex-col items-center text-center", shown && "in")}
      style={{ transitionDelay: `${index * 70}ms` }}
    >
      <div
        className="trail-num relative z-10 mb-2 flex h-8 w-8 items-center justify-center rounded-full border font-display text-[15px] font-semibold md:h-9 md:w-9"
        style={{ "--sweep-delay": `${(index * SWEEP) / 5}s` } as CSSProperties}
      >
        {index + 1}
      </div>

      <div className="trail-stage relative flex h-[150px] w-full items-end justify-center md:h-[168px]">
        <span className={cn("trail-shadow", station.kind === "hop" ? "kind-hop" : "kind-calm")} style={hopVars(station)} aria-hidden />
        <div className={cn("trail-hopper", station.kind === "hop" ? "kind-hop" : "kind-calm")} style={hopVars(station)}>
          {imgOk ? (
            <div className="trail-sprite h-[112px] overflow-hidden md:h-[124px]" style={{ aspectRatio: String(station.aspect) }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative sprite; next/image can't report a load error to swap in the icon fallback */}
              <img
                src={station.src}
                alt=""
                loading="lazy"
                className={cn("trail-sprite-track", `f${station.frames}`)}
                style={{ width: `${station.frames * 100}%`, "--step-dur": station.dur } as CSSProperties}
                onError={() => setImgOk(false)}
              />
            </div>
          ) : (
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5D7052]/10">
              <station.Icon size={26} weight="regular" color="#5D7052" />
            </span>
          )}
        </div>
      </div>

      <span className="mt-1.5 font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">{label}</span>
      <span className="mt-1 text-[12.5px] leading-snug text-[#A6A192]">{sub}</span>
    </div>
  );
}

function hopVars(s: Station): CSSProperties {
  return { "--hop-dur": s.dur, "--hop-delay": s.delay } as CSSProperties;
}

// --- decorative SVGs (hand-authored, sketchy-sage to match the ink mascots) ---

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

function TrailPath({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 60" preserveAspectRatio="none" fill="none" aria-hidden>
      <path
        className="trail-dash"
        d="M0 40 C 90 12 170 12 250 40 S 420 68 500 40 S 670 12 750 40 S 920 68 1000 40"
        stroke="#B4C3A3"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 13"
      />
    </svg>
  );
}

function LoopArrow({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 3v4h-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
