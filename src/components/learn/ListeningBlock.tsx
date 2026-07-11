"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CaretDown, Pause, Play } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { listening } from "@/lib/teaching/stub";

// The listening block — a first-class part of the loop (reuses the seekable
// player aesthetic). Stub playback animates a progress bar; the transcript is
// hidden by default (a visible transcript defeats listening) behind a toggle.

const TOTAL_SEC = 18;

function mmss(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ListeningBlock({ onDone }: { onDone: () => void }) {
  const t = useTranslations("learn");
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0..100
  const [showText, setShowText] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    if (progress >= 100) setProgress(0);
    setPlaying(true);
    timer.current = window.setInterval(() => {
      setProgress((p) => {
        const next = p + 100 / (TOTAL_SEC * 10);
        if (next >= 100) {
          if (timer.current) window.clearInterval(timer.current);
          setPlaying(false);
          return 100;
        }
        return next;
      });
    }, 100);
  };

  const elapsed = Math.round((progress / 100) * TOTAL_SEC);

  return (
    <div>
      <p className="eyebrow">{t("reader.listen")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{listening.title}</h2>
      <p className="text-sm text-[#676256]">{listening.speaker}</p>

      <div className="audio-player mt-4">
        <button
          type="button"
          className="audio-player__btn"
          onClick={toggle}
          aria-label={playing ? t("reader.pause") : t("reader.play")}
        >
          {playing ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
        </button>
        <span className="audio-player__time">{mmss(elapsed)}</span>
        <div className="h-1.5 min-w-[90px] flex-1 overflow-hidden rounded-full bg-[#E6DCCD]">
          <div className="h-full rounded-full bg-[#5D7052]" style={{ width: `${progress}%` }} />
        </div>
        <span className="audio-player__time">{mmss(TOTAL_SEC)}</span>
      </div>

      <button
        type="button"
        onClick={() => setShowText((v) => !v)}
        className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#5D7052]"
      >
        <CaretDown size={14} weight="bold" className={cn("transition-transform", showText && "rotate-180")} />
        {showText ? t("reader.hideTranscript") : t("reader.showTranscript")}
      </button>

      {showText && (
        <div className="bubble-in mt-3 space-y-2 rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA] p-4 text-[#45403A]">
          {listening.lines.map((l, i) => (
            <p key={i} className="m-0 text-[1.02rem] leading-relaxed">
              {l}
            </p>
          ))}
        </div>
      )}

      <div className="mt-6">
        <button type="button" className="submit-btn" onClick={onDone}>
          {t("reader.continue")}
        </button>
      </div>
    </div>
  );
}
