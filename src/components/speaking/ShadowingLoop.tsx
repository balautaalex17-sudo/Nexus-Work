"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { assessUtteranceAction, speakModelAction, type AssessUtteranceResult } from "@/actions/speaking";
import { SHADOW_ITEMS } from "@/lib/speaking/shadowBank";
import { Button } from "@/components/ui/Button";
import { useSingleRecording } from "@/components/speaking/useSingleRecording";

type Phase = "idle" | "scoring" | "done";

function ScoreBar({ label, value }: { label: string; value: number }) {
  const color = value >= 80 ? "#5D7052" : value >= 60 ? "#C18C5D" : "#A85448";
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold text-[#2C2C24]">{label}</span>
        <span className="font-display font-bold" style={{ color }}>
          {value}%
        </span>
      </div>
      <span className="mt-1 block h-2 w-full overflow-hidden rounded-full bg-[#EDE7DC]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: color }} />
      </span>
    </div>
  );
}

export function ShadowingLoop() {
  const t = useTranslations("practice.lab");
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<Extract<AssessUtteranceResult, { ok: true }> | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const item = SHADOW_ITEMS[index];

  const onResult = useCallback(
    async (base64: string, mimeType: string) => {
      setPhase("scoring");
      setMessage(null);
      const res = await assessUtteranceAction({ referenceText: item.text, audioBase64: base64, mimeType });
      if (res.ok) {
        setResult(res);
      } else {
        setResult(null);
        setMessage(res.reason === "unavailable" ? t("shadow.unavailable") : t("couldNotScore"));
      }
      setPhase("done");
    },
    [item.text, t],
  );

  const { recording, error, start, stop } = useSingleRecording(onResult);

  // Prefetch the model audio so "Hear the model" can play() synchronously in the
  // click gesture (Chrome autoplay rule).
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setModelUrl(null);
    void speakModelAction({ text: item.text }).then((res) => {
      if (!cancelled && "url" in res) setModelUrl(res.url);
    });
    return () => {
      cancelled = true;
    };
  }, [item.text]);

  const hearModel = () => {
    if (modelUrl) void new Audio(modelUrl).play().catch(() => {});
  };

  const reset = (nextIndex?: number) => {
    if (nextIndex != null) setIndex(nextIndex);
    setPhase("idle");
    setResult(null);
    setMessage(null);
  };

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="eyebrow">{item.topic}</p>
        <span className="text-sm text-[#78786C]">
          {t("shadow.ofTotal", { index: index + 1, total: SHADOW_ITEMS.length })}
        </span>
      </div>

      <p className="mt-3 font-display text-xl leading-relaxed text-[#2C2C24]">{item.text}</p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={hearModel}>
          {t("shadow.hearModel")}
        </Button>
        {!recording ? (
          <Button type="button" onClick={start} disabled={phase === "scoring"}>
            {phase === "scoring" ? t("scoring") : t("shadow.recordYourself")}
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={stop}>
            {t("stop")}
          </Button>
        )}
        {phase === "done" ? (
          <>
            <Button type="button" variant="ghost" size="sm" onClick={() => reset()}>
              {t("shadow.tryAgain")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => reset((index + 1) % SHADOW_ITEMS.length)}
            >
              {t("shadow.next")}
            </Button>
          </>
        ) : null}
      </div>

      {recording ? (
        <p className="mt-3 text-sm font-bold text-[#A85448]">{t("recordingHint")}</p>
      ) : null}
      {error ? <p className="mt-3 text-sm font-bold text-[#A85448]">{error}</p> : null}

      {phase === "done" && result ? (
        <div className="mt-6 space-y-3 rounded-xl border border-[#DED8CF] bg-white/70 p-4">
          <p className="text-sm text-[#78786C]">{t("shadow.vsModel")}</p>
          <ScoreBar label={t("shadow.pronunciation")} value={result.pron} />
          <ScoreBar label={t("shadow.accuracy")} value={result.accuracy} />
          <ScoreBar label={t("shadow.fluency")} value={result.fluency} />
          <ScoreBar label={t("shadow.completeness")} value={result.completeness} />
        </div>
      ) : null}
      {message ? (
        <p className="mt-4 rounded-md border border-[#C18C5D]/30 bg-[#C18C5D]/10 px-4 py-3 text-sm text-[#4A4A40]">
          {message}
        </p>
      ) : null}
    </div>
  );
}
