"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { assessUtteranceAction } from "@/actions/speaking";
import { speakWordAction } from "@/actions/speaking";
import { STRESS_WORDS } from "@/lib/speaking/stressBank";
import { Button } from "@/components/ui/Button";
import { useSingleRecording } from "@/components/speaking/useSingleRecording";

type Phase = "idle" | "scoring" | "done";

export function StressDrill() {
  const t = useTranslations("practice.lab");
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [score, setScore] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const item = STRESS_WORDS[index];

  const onResult = useCallback(
    async (base64: string, mimeType: string) => {
      setPhase("scoring");
      setMessage(null);
      const res = await assessUtteranceAction({ referenceText: item.word, audioBase64: base64, mimeType });
      setRevealed(true);
      if (res.ok) {
        setScore(res.accuracy);
      } else {
        setScore(null);
        setMessage(res.reason === "unavailable" ? t("stress.unavailable") : t("couldNotScore"));
      }
      setPhase("done");
    },
    [item.word, t],
  );

  const { recording, error, start, stop } = useSingleRecording(onResult);

  // Prefetch the model audio for the current word so "Hear it" can play()
  // synchronously inside the click gesture (Chrome autoplay rule).
  const [wordUrl, setWordUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setWordUrl(null);
    void speakWordAction({ word: item.word }).then((res) => {
      if (!cancelled && "url" in res) setWordUrl(res.url);
    });
    return () => {
      cancelled = true;
    };
  }, [item.word]);

  const hear = () => {
    if (wordUrl) void new Audio(wordUrl).play().catch(() => {});
  };

  const next = () => {
    setIndex((i) => (i + 1) % STRESS_WORDS.length);
    setPhase("idle");
    setScore(null);
    setRevealed(false);
    setMessage(null);
  };

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <p className="text-sm text-[#676256]">
        {t("stress.wordOfTotal", { index: index + 1, total: STRESS_WORDS.length })}
      </p>

      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        {item.syllables.map((syl, i) => (
          <span
            key={i}
            className={`font-display text-3xl md:text-4xl ${
              revealed && i === item.stressIndex
                ? "font-bold text-[#183F73] underline decoration-[#8F5E35] decoration-4 underline-offset-4"
                : "text-[#2C2C24]"
            }`}
          >
            {syl}
            {i < item.syllables.length - 1 ? <span className="text-[#6E6A5B]">·</span> : null}
          </span>
        ))}
      </div>
      <p className="mt-1 text-sm text-[#676256]">
        {revealed ? t("stress.stressSyllable", { n: item.stressIndex + 1 }) : t("stress.sayWord")}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!recording ? (
          <Button type="button" onClick={start} disabled={phase === "scoring"}>
            {phase === "scoring" ? t("scoring") : t("stress.record")}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={stop}>
            {t("stop")}
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={hear}>
          {t("stress.hearIt")}
        </Button>
        {phase === "done" ? (
          <Button type="button" variant="ghost" size="sm" onClick={next}>
            {t("stress.nextWord")}
          </Button>
        ) : null}
      </div>

      {recording ? (
        <p className="mt-3 text-sm font-bold text-[#A85448]">{t("recordingHint")}</p>
      ) : null}
      {error ? <p className="mt-3 text-sm font-bold text-[#A85448]">{error}</p> : null}

      {phase === "done" && score !== null ? (
        <div className="mt-5 rounded-xl border border-[#DED8CF] bg-white/70 p-4">
          <p className="font-display text-2xl font-bold text-[#183F73]">{score}%</p>
          <p className="text-sm text-[#676256]">
            {score >= 80 ? t("stress.scoreClear") : score >= 60 ? t("stress.scoreClose") : t("stress.scoreTry")}
          </p>
        </div>
      ) : null}
      {message ? (
        <p className="mt-4 rounded-md border border-[#8F5E35]/30 bg-[#8F5E35]/10 px-4 py-3 text-sm text-[#4A4A40]">
          {message}
        </p>
      ) : null}
    </div>
  );
}
