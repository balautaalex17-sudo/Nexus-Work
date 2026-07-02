"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { PenNib, Check, Lightbulb, Bookmark } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The value loop in one glance — replaces the plain skills bar. Four steps
// (generated -> marked -> explained -> remembered), each an icon + label +
// sublabel, cascading in (60ms stagger) when the strip scrolls into view.
// Self-contained IntersectionObserver; reduced-motion shows them immediately.
// Icons are Phosphor (@phosphor-icons/react), imported from /dist/ssr so the
// bundler pulls only the four used icons, not the whole barrel.

const FEATURES: { key: string; Icon: typeof PenNib }[] = [
  { key: "generated", Icon: PenNib },
  { key: "marked", Icon: Check },
  { key: "explained", Icon: Lightbulb },
  { key: "remembered", Icon: Bookmark },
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
      className="grid grid-cols-2 gap-x-6 gap-y-7 rounded-[1.75rem] border border-[#E6DCCD] bg-[#F0EBE5]/50 px-6 py-8 sm:px-8 md:gap-x-8 md:gap-y-9 md:px-10 md:py-10 lg:grid-cols-4"
    >
      {FEATURES.map((f, i) => (
        <div
          key={f.key}
          className={cn("feature-item flex flex-col items-start gap-2.5", shown && "in")}
          style={{ transitionDelay: `${i * 60}ms` }}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5D7052]/10">
            <f.Icon size={20} weight="regular" color="#5D7052" />
          </span>
          <span className="font-display text-[15px] font-semibold leading-tight text-[#2C2C24]">
            {t(`features.${f.key}.label`)}
          </span>
          <span className="text-[12.5px] leading-snug text-[#A6A192]">{t(`features.${f.key}.sub`)}</span>
        </div>
      ))}
    </div>
  );
}
