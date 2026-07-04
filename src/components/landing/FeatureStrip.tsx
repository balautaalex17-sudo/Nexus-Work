"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { LeafSprig, LeafSpark } from "@/components/dashboard/Botanical";
import { BlobField } from "@/components/ui/BlobField";

// THE VALUE LOOP — "The Hopping Trail". The four hand-drawn kangaroo mascots
// (Alex's ink art) are ONE character at four moments of a journey — generated →
// marked → explained → remembered → (again) — standing on a single sage trail
// that loops back on itself. At REST each mascot is a still illustration frozen
// on sprite frame 0. On HOVER (desktop) / TAP (mobile) that card's mascot wakes:
// its sprite action loop + gross motion are applied inline ONLY while `playing`,
// so nothing moves ambiently (the strip used to run 4 different infinite rhythms
// and read chaotic — this is the calm rebuild). The trail draws itself ONCE when
// the section scrolls into view (`.feature-loop.in`), then rests. Motion classes
// live in globals.css; the botanical sprigs + glow are reused brand components.

type Step = {
  key: string;
  Icon: typeof PenNib;
  sprite: string;
  frames: number;
  aspect: number; // cell width / height, from active/gen-feature-sprites.mjs
  dur: string; // one sprite cycle
  playMs: number; // tap-to-play duration on touch (≈ one cycle)
  motion: string; // gross-motion keyframe, played on hover only
  motionDur: string;
  motionEase: string;
};

const STEPS: Step[] = [
  { key: "generated", Icon: PenNib, sprite: "/mascot/feature-write-anim.webp", frames: 4, aspect: 0.8, dur: "1.3s", playMs: 1300, motion: "feature-breathe", motionDur: "2.6s", motionEase: "ease-in-out" },
  { key: "marked", Icon: Check, sprite: "/mascot/feature-hop-anim.webp", frames: 5, aspect: 1.1763, dur: "1.15s", playMs: 1150, motion: "feature-hop-motion", motionDur: "1.15s", motionEase: "linear" },
  { key: "explained", Icon: Lightbulb, sprite: "/mascot/feature-think-anim.webp", frames: 4, aspect: 0.7026, dur: "2.6s", playMs: 2600, motion: "feature-sway", motionDur: "3.4s", motionEase: "ease-in-out" },
  { key: "remembered", Icon: Bookmark, sprite: "/mascot/feature-pack-anim.webp", frames: 5, aspect: 0.7605, dur: "1s", playMs: 1000, motion: "feature-walk-motion", motionDur: "1s", motionEase: "ease-in-out" },
];

// Per-card trail segments. Each card owns its incoming piece, authored with
// endpoints at y=14 so adjacent pieces butt cleanly at the column-gap centre —
// continuous BY CONSTRUCTION at any width. `through` is the desktop connector.
// On the 2-col MOBILE wrap the line reads as two tidy rows (1→2, then 3→4 +
// loop): `enterStop` ends row 1 cleanly at card 2 (no right dangle) and
// `beginRun` starts row 2 fresh at card 3 (no left dangle) — a diagonal 2→3
// hook doesn't connect visually in a 2-col grid, so we don't fake one.
const TRAIL: Record<string, { d: string; dot?: boolean; inMark?: string; outMark?: string }> = {
  start: { d: "M58 16 C92 11, 128 19, 162 14 C196 10, 224 17, 240 14", dot: true },
  through: { d: "M0 14 C36 10, 64 19, 100 15 C144 10, 190 19, 240 14", inMark: "M9 9 L19 14 L9 19" },
  enterStop: { d: "M0 14 C34 10, 84 18, 124 15 C146 14, 162 15, 176 14", inMark: "M9 9 L19 14 L9 19" },
  beginRun: { d: "M52 15 C88 11, 128 19, 166 14 C200 11, 224 17, 240 14" },
  end: { d: "M0 14 C40 10, 92 19, 140 14 C172 11, 194 12, 206 8 C220 3, 232 7, 227 15 C223 21, 210 19, 203 13", inMark: "M9 9 L19 14 L9 19", outMark: "M203 13 l9 -5 M203 13 l8 6" },
};

function TrailPiece({ variant, className }: { variant: keyof typeof TRAIL; className?: string }) {
  // Sanitize useId (it contains ':') so the mask url() reference is always valid.
  const maskId = `trail-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const t = TRAIL[variant];
  return (
    <svg className={cn("trail", className)} viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden>
      <defs>
        <mask id={maskId}>
          <path d={t.d} pathLength={1} className="trail-reveal" stroke="#fff" strokeWidth={18} fill="none" strokeLinecap="round" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <path d={t.d} className="trail-ink" />
        {t.dot && <circle cx={50} cy={16} r={2} className="trail-dot" />}
      </g>
      {t.inMark && <path d={t.inMark} className="trail-mark" />}
      {t.outMark && <path d={t.outMark} className="trail-mark" />}
    </svg>
  );
}

function LoopCard({ step, index, label, sub }: { step: Step; index: number; label: string; sub: string }) {
  const [hovering, setHovering] = useState(false);
  const [tapPlaying, setTapPlaying] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playing = hovering || tapPlaying;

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
      className="loop-card group relative"
      style={{ "--card-delay": `${index * 0.09}s`, "--trail-delay": `${index * 0.18}s` } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovering(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovering(false); }}
      onClick={wakeOnTap}
    >
      {/* Trail piece(s): rendered OUTSIDE the lifting body so the seams never
          shear when the card hovers. Desktop uses `through`; the mobile 2-col
          wrap swaps in the `descend`/`drop` hooks. */}
      {index === 0 && <TrailPiece variant="start" />}
      {index === 1 && (
        <>
          <TrailPiece variant="enterStop" className="lg:hidden" />
          <TrailPiece variant="through" className="hidden lg:block" />
        </>
      )}
      {index === 2 && (
        <>
          <TrailPiece variant="beginRun" className="lg:hidden" />
          <TrailPiece variant="through" className="hidden lg:block" />
        </>
      )}
      {index === 3 && (
        <>
          <TrailPiece variant="end" />
          <span className="loop-again font-display italic" aria-hidden>again</span>
        </>
      )}

      <div className="loop-card-body flex flex-col items-center gap-2.5 text-center">
        <span className="loop-num" aria-hidden>{index + 1}</span>
        <span className="sr-only">{`Step ${index + 1}:`}</span>
        <div className="feature-mascot flex h-20 items-end justify-center md:h-24">
          {imgOk ? (
            <div className="feature-sprite h-16 md:h-20" style={{ aspectRatio: String(step.aspect), animation: spriteAnim }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: next/image can't do the steps() clip, and onError swaps in the icon fallback (a CSS background can't report a load error) */}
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

  useEffect(() => {
    const el = loopRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={loopRef} className="feature-loop relative">
      {/* Warm glow behind the semi-transparent card — a whisper, never animated. */}
      <BlobField
        blobs={[
          { color: "#5D7052", size: 380, top: "-70px", left: "-90px", opacity: 0.06 },
          { color: "#C18C5D", size: 340, bottom: "-80px", right: "-60px", opacity: 0.05 },
        ]}
      />
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-6 py-9 sm:px-8 md:gap-x-8 md:px-12 md:py-12 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <LoopCard key={step.key} step={step} index={i} label={t(`features.${step.key}.label`)} sub={t(`features.${step.key}.sub`)} />
        ))}
      </div>
      {/* Pressed-leaf tucked over the card's top-right border + a small
          counterweight bottom-left — ties the card to the page's botanical
          language without symmetry. Static. */}
      <div className="pointer-events-none absolute -top-3 right-10 rotate-[10deg] text-[#5D7052]/45" aria-hidden>
        <LeafSprig className="h-7 w-auto" />
      </div>
      <div className="pointer-events-none absolute -bottom-2.5 left-9 -rotate-6 text-[#5D7052]/40" aria-hidden>
        <LeafSpark className="h-5 w-auto" />
      </div>
    </div>
  );
}
