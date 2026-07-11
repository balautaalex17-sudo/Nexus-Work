"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// A one-time celebration beat at a REAL milestone (first conversation, words-known
// threshold, level-up, streak milestone): a soft bloom + drifting petals, fired
// once. CSS-only (cheap at any scale, on-brand vs casino confetti).

const PETALS = [
  { left: "8%", color: "#8F5E35", dur: "2.4s", delay: "0s" },
  { left: "24%", color: "#5D7052", dur: "2.8s", delay: "0.15s" },
  { left: "44%", color: "#183F73", dur: "2.2s", delay: "0.05s" },
  { left: "62%", color: "#8F5E35", dur: "2.9s", delay: "0.25s" },
  { left: "80%", color: "#5D7052", dur: "2.5s", delay: "0.1s" },
  { left: "92%", color: "#8F5E35", dur: "2.6s", delay: "0.3s" },
];

export function MilestoneMoment({
  label,
  className,
  style,
}: {
  label: string;
  className?: string;
  style?: CSSProperties;
}) {
  const t = useTranslations("learn.milestone");
  return (
    <div
      className={cn("relative overflow-hidden rounded-[1.5rem] bg-[#5D7052]/8 px-6 py-5 text-center", className)}
      style={style}
    >
      {/* petals */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="petal absolute top-0 block h-2.5 w-2.5 rounded-[40%_60%_60%_40%]"
            style={
              {
                left: p.left,
                background: p.color,
                "--petal-dur": p.dur,
                "--petal-delay": p.delay,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="bloom-pop relative">
        <p className="eyebrow !text-[#8F5E35]">{t("eyebrow")}</p>
        <p className="font-display text-xl font-bold text-[#2C2C24]">{label}</p>
      </div>
    </div>
  );
}
