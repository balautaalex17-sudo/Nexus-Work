"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { prefersReducedMotion } from "@/lib/motion";

// "Speaking that speaks back" — the live AI examiner + pronunciation heatmap.
// On scroll-in: the waveform bars rise (staggered scaleY) and the heatmap marker
// travels to the 78% score, so the score reads as *measured*, not static. The
// waveform uses a fixed height array (deterministic → no hydration drift).
// Reduced-motion shows the final state immediately.

// Bar count kept modest (was 44) so the equalizer is far fewer concurrent
// animations / GPU layers — much lighter on weak hardware.
const BARS = [
  8, 18, 31, 12, 26, 38, 44, 30, 16, 20, 34, 41, 27, 15, 23, 36, 19, 11, 29, 42, 33, 21, 25, 39, 45, 28, 16, 19, 32, 24,
];

const WORDS = "I think technology has made our lives better because it saves time and helps us connect easily".split(
  " ",
);

export function SpeakingShowcase() {
  const t = useTranslations("landing");
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    if (reduce) {
      setShown(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
      {/* Waveform + examiner */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#ECE6DC] bg-[#FFFDF8] px-5 py-6 shadow-[0_20px_40px_-28px_rgba(44,44,36,0.3)] lg:px-6 lg:py-7">
          <div className="flex h-16 items-center justify-center gap-[3px]" aria-hidden>
            {BARS.map((h, i) => (
              <span
                key={i}
                className={cn("wave-bar w-[3px] rounded-full bg-[#5D7052]", shown && "in")}
                style={
                  {
                    height: `${h}px`,
                    opacity: 0.55 + (h / 45) * 0.45,
                    // Deterministic per-bar rhythm (no hydration drift): each bar
                    // pulses at its own speed/phase/depth so the row dances like
                    // a live equalizer instead of moving in unison.
                    "--wave-dur": `${0.7 + ((i * 7) % 8) * 0.08}s`,
                    "--wave-delay": `${((i * 11) % 13) * 0.05}s`,
                    "--wave-min": `${0.32 + ((i * 5) % 4) * 0.12}`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <p className="mt-2 text-right text-[11px] font-semibold tabular-nums text-[#6E6A5B]">0:12</p>
        </div>
        <div className="rounded-2xl border border-[#ECE6DC] bg-white/70 p-4 lg:p-5">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#183F73]/10 text-[11px]">
              🎓
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E6A5B]">
              {t("speaking.examiner")}
            </span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#5C5C50]">
            Do you think technology has made our lives better or more complicated?
          </p>
        </div>
      </div>

      {/* Transcript + pronunciation heatmap */}
      <div>
        <p className="flex flex-wrap gap-x-2 gap-y-1.5 text-[15px] leading-relaxed text-[#2C2C24]">
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={
                w === "technology"
                  ? "rounded-md bg-[#8F5E35]/20 px-1.5 font-semibold text-[#9A6A3A]"
                  : "text-[#5C5C50]"
              }
            >
              {w}
            </span>
          ))}
        </p>

        <div className="mt-6">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#6E6A5B]">
            <span>{t("speaking.pronunciation")}</span>
            <span className="text-[#5D7052]">{t("speaking.scoreLabel", { pct: 78 })}</span>
          </div>
          <div className="relative mt-2 h-2.5 rounded-full bg-gradient-to-r from-[#A85448] via-[#8F5E35] to-[#5D7052]">
            <span
              className="heat-marker absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#5D7052] bg-white shadow"
              style={{ left: shown ? "78%" : "0%" }}
              aria-hidden
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[#676256]">
              {t("speaking.focusSound")} <span className="font-mono font-semibold text-[#2C2C24]">/tek/</span>{" "}
              {t("speaking.inWord")} technology
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DED8CF] bg-white px-4 py-1.5 max-lg:!px-5 max-lg:!py-2 text-[12px] font-semibold text-[#5C5C50]">
              <span className="text-[#5D7052]">▶</span> {t("speaking.playMyAnswer")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
