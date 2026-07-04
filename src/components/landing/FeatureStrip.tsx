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

const FEATURES: {
  key: string;
  Icon: typeof PenNib;
  src: string;
  frames: number;
  aspect: number; // cell width / height, from gen-feature-sprites.mjs
  dur: string;
  delay: string;
}[] = [
  { key: "generated", Icon: PenNib, src: "/mascot/feature-write-anim.webp", frames: 4, aspect: 0.7816, dur: "1.1s", delay: "-0.2s" },
  { key: "marked", Icon: Check, src: "/mascot/feature-hop-anim.webp", frames: 5, aspect: 1.0474, dur: "1s", delay: "-0.5s" },
  { key: "explained", Icon: Lightbulb, src: "/mascot/feature-think-anim.webp", frames: 4, aspect: 0.6895, dur: "2.2s", delay: "-1s" },
  { key: "remembered", Icon: Bookmark, src: "/mascot/feature-pack-anim.webp", frames: 5, aspect: 0.7368, dur: "0.9s", delay: "-0.3s" },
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
          delayMs={i * 60}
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
      <div className="feature-mascot flex h-24 items-end justify-center md:h-28">
        {imgOk ? (
          <div className="feature-sprite" style={{ aspectRatio: String(feature.aspect) }}>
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
