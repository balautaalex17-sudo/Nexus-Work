"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { LeafSprig, LeafSpark } from "@/components/dashboard/Botanical";
import { BlobField } from "@/components/ui/BlobField";

// THE VALUE LOOP — "The Hopping Trail". The four hand-drawn kangaroo mascots
// (Alex's ink art) are ONE character at four moments of a journey — generated →
// marked → explained → remembered → (again). Desktop (lg, 4-col) grounds them
// on a SINGLE continuous sage trail: one full-width SVG path passing 3px under
// every mascot's feet and ending in a small loop-back curl (the "again"
// moment). One path = no seams, no dash-phase mismatch, no floating fragments
// (the old per-card segments read as disconnected dashes with orphan chevrons).
// Mobile (2-col) drops cross-card lines entirely — each mascot stands on a
// short dashed ground stitched inside its own feet container.
//
// It runs on its own, on ONE master rhythm — the calm answer to the earlier
// four-competing-loops version the user rejected. A JS conductor wakes ONE
// mascot at a time in trail order (each plays exact whole sprite cycles, so it
// always parks back on frame 0), and a sage travel-dot glides along the feet
// line from mascot to mascot — the visible thread that makes everything
// connect. After the fourth, the "again" curl-label winks, then the strip goes
// fully still for a beat before looping. The conductor pauses whenever the
// strip is off screen. Hover / tap still wakes a card directly (with the extra
// body-lift affordance). Motion classes live in globals.css; site force-enables
// motion (see src/lib/motion.ts + the neutered reduced-motion block).

type Step = {
  key: string;
  Icon: typeof PenNib;
  sprite: string;
  frames: number;
  aspect: number; // cell width / height, from active/gen-feature-sprites.mjs
  dur: string; // one sprite cycle
  playMs: number; // one sprite cycle in ms
  cycles: number; // whole cycles per conductor wake (integer → clean park on frame 0)
  motion: string; // gross-motion keyframe (smooth arc/bob over the stepped frames)
  motionDur: string;
  motionEase: string;
};

const STEPS: Step[] = [
  { key: "generated", Icon: PenNib, sprite: "/mascot/feature-write-anim.webp", frames: 4, aspect: 0.8, dur: "1.3s", playMs: 1300, cycles: 2, motion: "feature-breathe", motionDur: "2.6s", motionEase: "ease-in-out" },
  { key: "marked", Icon: Check, sprite: "/mascot/feature-hop-anim.webp", frames: 5, aspect: 1.1763, dur: "1.15s", playMs: 1150, cycles: 2, motion: "feature-hop-motion", motionDur: "1.15s", motionEase: "linear" },
  { key: "explained", Icon: Lightbulb, sprite: "/mascot/feature-think-anim.webp", frames: 4, aspect: 0.7026, dur: "2.6s", playMs: 2600, cycles: 1, motion: "feature-sway", motionDur: "3.4s", motionEase: "ease-in-out" },
  { key: "remembered", Icon: Bookmark, sprite: "/mascot/feature-pack-anim.webp", frames: 5, aspect: 0.7605, dur: "1s", playMs: 1000, cycles: 2, motion: "feature-walk-motion", motionDur: "1s", motionEase: "ease-in-out" },
];

// Mascot centres as a fraction of the trail overlay (= content) width, in a
// 4-col grid with fixed 32px gaps. The travel-dot parks at each; the desktop
// path grounds flat under each. (Verified against the live layout via
// active/trail-probe.mjs and nudged.)
const CARD_CENTERS = [11.5, 37.2, 62.8, 88.5]; // %

// Conductor timeline. Beat -2 = not started, 0–3 = that card awake, 4 = the
// "again" wink, -1 = a quiet, fully-still rest before the loop repeats. Each
// card window is an INTEGER number of sprite cycles + a small breath so the
// mascot always stops on frame 0. The 2.6s "again" + 3.4s still rest is
// deliberate — stillness is what makes the motion read as intentional, not
// ambient churn.
const BEAT_GAP_MS = 240;
const AGAIN_MS = 2600;
const REST_MS = 3400;
const FIRST_BEAT_MS = 2200; // after the entrance draw finishes

// Desktop trail path (viewBox 0 0 1000 40, preserveAspectRatio="none", element
// exactly 40px tall so y is 1:1 px). Baseline y=20 = the feet line; the overlay
// sits so that lands 3px below the feet. FLAT under each mascot (x≈115/372/628/
// 885 ± ~30), a gentle crest between them (y up to ~17.6, never below the
// labels), then past card 4 a small loop-back curl = "again".
const TRAIL_D =
  "M87 20 C112 20 122 20 138 20 C182 20 208 17.6 246 17.6 C300 17.6 322 20 360 20 " +
  "C392 20 402 20 416 20 C462 20 486 17.8 516 17.8 C560 17.8 578 20 616 20 " +
  "C648 20 660 20 674 20 C710 20 732 17.6 762 17.6 C808 17.6 834 20 862 20 " +
  "C884 20 902 20 918 19.6 C938 19.1 951 17.5 958 13.6 C963 10 962 4.8 954 4.8 " +
  "C946.5 4.8 945 11.6 952 13.6 C957.5 15.1 962 12.6 964.5 9.4";

function TrailDesktop({
  runnerLeft,
  runnerOn,
}: {
  runnerLeft: number;
  runnerOn: boolean;
}) {
  // Sanitize useId (it contains ':') so the mask url() reference is valid.
  const maskId = `trail-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <div className="trail-overlay hidden lg:block" aria-hidden>
      <svg className="trail-main" viewBox="0 0 1000 40" preserveAspectRatio="none">
        <defs>
          <mask id={maskId}>
            {/* Draw-once reveal: a fat solid stroke on the same path, its
                pathLength=1 dashoffset animating 1→0, masks the dashed ink — a
                genuine along-the-path draw from card 1 to the curl. */}
            <path d={TRAIL_D} pathLength={1} className="trail-reveal" stroke="#fff" strokeWidth={18} fill="none" strokeLinecap="round" />
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
          <path d={TRAIL_D} pathLength={1000} className="trail-ink" />
          <circle cx={56} cy={20} r={2} className="trail-dot" />
        </g>
      </svg>
      {/* The travel-dot: a sage runner gliding the feet line from mascot to
          mascot. The line itself never moves; the runner carries the story. */}
      <span className="trail-runner" style={{ left: `${runnerLeft}%`, opacity: runnerOn ? 1 : 0 }} />
      <span className="loop-again font-display italic">again</span>
    </div>
  );
}

// Mobile ground: a short dashed stitch under the feet, anchored inside the
// mascot container so its position is deterministic regardless of label wrap.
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

  // Both the frame loop and the gross-motion arc are applied while playing
  // (conductor OR hover/tap): a 5-frame hop without the translateY arc reads as
  // leg-flailing in place, so the arc is load-bearing, not decoration.
  const trackAnim = playing ? `feature-sprite ${step.dur} steps(${step.frames}) infinite` : undefined;
  const spriteAnim = playing ? `${step.motion} ${step.motionDur} ${step.motionEase} infinite` : undefined;

  return (
    <div
      className={cn("loop-card group relative", live && "live")}
      style={{ "--card-delay": `${index * 0.09}s` } as CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovering(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setHovering(false); }}
      onClick={wakeOnTap}
    >
      <div className="loop-card-body flex flex-col items-center gap-2.5 text-center">
        <span className="loop-num" aria-hidden>{index + 1}</span>
        <span className="sr-only">{`Step ${index + 1}:`}</span>
        <div className="feature-mascot relative flex h-20 items-end justify-center md:h-24">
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
  // -2 not started, 0–3 card wake, 4 "again" beat, -1 quiet rest.
  const [beat, setBeat] = useState(-2);

  // Reveal once (sticky `.in` for the entrance draw) + track ongoing visibility
  // so the conductor pauses whenever the strip scrolls off screen.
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

  // First beat waits for the entrance + trail draw so the strip is never dead
  // on arrival, but also never mid-draw when card 1 wakes.
  useEffect(() => {
    if (!started) return;
    const t0 = setTimeout(() => setBeat(0), FIRST_BEAT_MS);
    return () => clearTimeout(t0);
  }, [started]);

  // The conductor — ONE master timeline. Scheduling only happens while visible;
  // going off screen clears the pending timer, returning resumes from the same
  // beat. Each schedule advances 0→1→2→3→"again"→rest→0.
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
    <div ref={loopRef} className={cn("feature-loop relative", beat === 4 && "again-live")}>
      {/* Warm glow behind the semi-transparent card — a whisper, never animated. */}
      <BlobField
        blobs={[
          { color: "#5D7052", size: 380, top: "-70px", left: "-90px", opacity: 0.06 },
          { color: "#C18C5D", size: 340, bottom: "-80px", right: "-60px", opacity: 0.05 },
        ]}
      />
      <div className="relative grid grid-cols-2 gap-x-6 gap-y-12 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-6 py-9 sm:px-8 md:gap-x-8 md:px-12 md:py-12 lg:grid-cols-4">
        <TrailDesktop runnerLeft={runnerLeft} runnerOn={runnerOn} />
        {STEPS.map((step, i) => (
          <LoopCard
            key={step.key}
            step={step}
            index={i}
            live={beat === i}
            label={t(`features.${step.key}.label`)}
            sub={t(`features.${step.key}.sub`)}
          />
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
