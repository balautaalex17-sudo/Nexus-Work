"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { speakWordAction } from "@/actions/speaking";

// Per-word pronunciation heatmap. Each word is tinted by its Azure accuracy
// score; tapping a word plays the model pronunciation (TTS, content-hash cached
// server-side). play() runs inside the click gesture per the autoplay rule.

export interface HeatmapWord {
  word: string;
  accuracy: number; // 0-100
  errorType: string;
}

function tint(accuracy: number, errorType: string): { bg: string; color: string } {
  if (errorType === "Omission" || errorType === "Insertion") {
    return { bg: "rgba(120,120,108,0.12)", color: "#78786C" };
  }
  if (accuracy >= 80) return { bg: "rgba(93,112,82,0.14)", color: "#3F5238" };
  if (accuracy >= 60) return { bg: "rgba(193,140,93,0.16)", color: "#8A5A2B" };
  return { bg: "rgba(168,84,72,0.14)", color: "#A85448" };
}

export function PronunciationHeatmap({ words }: { words: HeatmapWord[] }) {
  const t = useTranslations("practice.lab");
  const [active, setActive] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  if (words.length === 0) return null;

  const play = (word: string) => {
    setActive(word);
    startTransition(async () => {
      const res = await speakWordAction({ word });
      if ("url" in res) {
        const audio = new Audio(res.url);
        void audio.play().catch(() => {});
      }
      setActive(null);
    });
  };

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6">
      <p className="eyebrow mb-1">{t("heatmap.eyebrow")}</p>
      <h3 className="font-display text-xl text-[#2C2C24]">{t("heatmap.title")}</h3>
      <p className="mt-1 text-sm text-[#78786C]">{t("heatmap.hint")}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {words.map((w, i) => {
          const tone = tint(w.accuracy, w.errorType);
          return (
            <button
              key={`${w.word}-${i}`}
              type="button"
              onClick={() => play(w.word)}
              title={`${w.accuracy}%${w.errorType !== "None" ? ` · ${w.errorType}` : ""}`}
              className="rounded-md px-2 py-1 text-sm font-semibold transition-transform hover:-translate-y-0.5"
              style={{ background: tone.bg, color: tone.color, opacity: active === w.word ? 0.6 : 1 }}
            >
              {w.word}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#78786C]">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(93,112,82,0.6)" }} /> {t("heatmap.legendClear")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(193,140,93,0.7)" }} /> {t("heatmap.legendWobbly")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(168,84,72,0.7)" }} /> {t("heatmap.legendOff")}
        </span>
      </div>
    </div>
  );
}
