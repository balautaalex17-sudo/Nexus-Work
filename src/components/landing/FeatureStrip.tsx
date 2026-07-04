"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The value loop in one glance — four hand-drawn kangaroo mascots (Alex's own ink
// art) that each ACT OUT their step: writer scribbling (generated) -> hopper
// hopping (marked) -> thinker pondering (explained) -> backpack walking
// (remembered). Each is a multi-frame sprite sheet (cut from Alex's frames by
// active/gen-feature-sprites.mjs -> public/mascot/feature-*-anim.webp); the
// `.feature-sprite` viewport clips to one frame and the track plays a steps()
// loop (frame count / duration / cell aspect set inline per card). The row
// cascades in on scroll (60ms stagger, shared `.feature-item` reveal).
// Self-contained IntersectionObserver. A failed image degrades to the Phosphor
// icon so the strip is never broken. Motion is force-enabled site-wide (see
// src/lib/motion.ts + the never-true reduced-motion block in globals.css).

// dur/frames/aspect come from active/gen-feature-sprites.mjs (the sprite = pose
// detail). `motion` is the SMOOTH continuous CSS transform on the viewport that
// carries the gross motion at 60fps (hop arc / walk bob / breathe / sway) so the
// 4-5 frame flipbook reads fluid — for hop & walk its dur MUST equal the sprite
// dur so the arc/bob stays in phase with the frames. `shadow` is the contact-
// shadow keyframe (globals.css): a soft ground ellipse that shrinks/fades in sync
// with the motion (small+faint at the hop apex, footfall-pulse for the walk,
// gentle breathe for writer/thinker) so each mascot reads planted on the ground.
// It runs on the same dur+delay as `motion` so shadow and body stay in phase.
const FEATURES: {
  key: string;
  Icon: typeof PenNib;
  src: string;
  frames: number;
  aspect: number; // cell width / height, from gen-feature-sprites.mjs
  dur: string;
  delay: string;
  motion: { name: string; dur: string; ease: string };
  shadow: string;
}[] = [
  { key: "generated", Icon: PenNib, src: "/mascot/feature-write-anim.webp", frames: 4, aspect: 0.8, dur: "1.3s", delay: "-0.2s", motion: { name: "feature-breathe", dur: "2.6s", ease: "ease-in-out" }, shadow: "feature-shadow-steady" },
  { key: "marked", Icon: Check, src: "/mascot/feature-hop-anim.webp", frames: 5, aspect: 1.1763, dur: "1.15s", delay: "-0.5s", motion: { name: "feature-hop-motion", dur: "1.15s", ease: "linear" }, shadow: "feature-shadow-hop" },
  { key: "explained", Icon: Lightbulb, src: "/mascot/feature-think-anim.webp", frames: 4, aspect: 0.7026, dur: "2.6s", delay: "-1s", motion: { name: "feature-sway", dur: "3.4s", ease: "ease-in-out" }, shadow: "feature-shadow-steady" },
  { key: "remembered", Icon: Bookmark, src: "/mascot/feature-pack-anim.webp", frames: 5, aspect: 0.7605, dur: "1s", delay: "-0.3s", motion: { name: "feature-walk-motion", dur: "1s", ease: "ease-in-out" }, shadow: "feature-shadow-walk" },
];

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
    <div
      ref={ref}
      className="grid grid-cols-2 gap-x-6 gap-y-8 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-6 py-8 sm:px-8 md:gap-x-8 md:gap-y-9 md:px-10 md:py-10 lg:grid-cols-4"
    >
      {FEATURES.map((f, i) => (
        <FeatureCard
          key={f.key}
          feature={f}
          label={t(`features.${f.key}.label`)}
          sub={t(`features.${f.key}.sub`)}
          shown={shown}
          delayMs={i * 115}
        />
      ))}
    </div>
  );
}

function FeatureCard({
  feature,
  label,
  sub,
  shown,
  delayMs,
}: {
  feature: (typeof FEATURES)[number];
  label: string;
  sub: string;
  shown: boolean;
  delayMs: number;
}) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <div
      className={cn("feature-item flex flex-col items-center gap-2.5 text-center", shown && "in")}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      <div className="feature-mascot relative flex h-24 items-end justify-center md:h-28">
        {imgOk ? (
          <>
            {/* Contact shadow: a separate ground element (NOT inside the sprite) so it
                stays planted while the body hops/bobs above it. Keyframe + dur/delay
                match the body's motion so they track. */}
            <span
              className="feature-shadow"
              style={{
                animation: `${feature.shadow} ${feature.motion.dur} ${feature.motion.ease} ${feature.delay} infinite`,
              }}
            />
            <div
              className="feature-sprite"
              style={{
                aspectRatio: String(feature.aspect),
                animation: `${feature.motion.name} ${feature.motion.dur} ${feature.motion.ease} ${feature.delay} infinite`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: next/image can't do the steps() clip, and the onError swaps in the icon fallback (a CSS background can't report a load error) */}
              <img
                src={feature.src}
                alt=""
                className="feature-sprite-track"
                style={{
                  width: `${feature.frames * 100}%`,
                  animation: `feature-sprite ${feature.dur} steps(${feature.frames}) ${feature.delay} infinite`,
                }}
                onError={() => setImgOk(false)}
              />
            </div>
          </>
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5D7052]/10">
            <feature.Icon size={26} weight="regular" color="#5D7052" />
          </span>
        )}
      </div>
      <span className="font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">
        {label}
      </span>
      <span className="text-[12.5px] leading-snug text-[#A6A192]">{sub}</span>
    </div>
  );
}
