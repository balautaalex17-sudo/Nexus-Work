"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
import CircleArrowReload02Icon from "@hugeicons/core-free-icons/CircleArrowReload02Icon";
import { speakModelAction } from "@/actions/speaking";
import { SequencePlayer } from "@/components/exercises/listeningAudio";
import { cn } from "@/lib/utils";
import { listening } from "@/lib/teaching/stub";

const AUDIO_KEY = "daily-session-listening";

export function ListeningBlock({ onDone }: { onDone: () => void }) {
  const t = useTranslations("learn");
  const [showText, setShowText] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioStatus, setAudioStatus] = useState<"loading" | "ready" | "failed">("loading");

  const prepareAudio = useCallback(async () => {
    setAudioStatus("loading");
    const result = await speakModelAction({
      text: listening.lines.join(" "),
      language: "en-GB",
      contentType: "listening",
    }).catch(() => null);
    if (!result || !("url" in result)) {
      setAudioStatus("failed");
      return;
    }
    setAudioUrl(result.url);
    setAudioStatus("ready");
  }, []);

  useEffect(() => {
    void prepareAudio();
  }, [prepareAudio]);

  return (
    <div>
      <p className="eyebrow">{t("reader.listen")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{listening.title}</h2>
      <p className="text-sm text-[#676256]">{listening.speaker}</p>

      <div className="mt-4" aria-live="polite">
        {audioStatus === "loading" && (
          <p className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#676256]">
            <span className="audio-spinner" aria-hidden="true" />
            {t("reader.narrationPreparing")}
          </p>
        )}
        {audioStatus === "ready" && audioUrl && (
          <SequencePlayer lineKeys={[AUDIO_KEY]} urls={{ [AUDIO_KEY]: audioUrl }} />
        )}
        {audioStatus === "failed" && (
          <div className="flex flex-wrap items-center gap-2" role="alert">
            <span className="text-sm font-semibold text-[#676256]">
              {t("reader.narrationUnavailable")}
            </span>
            <button
              type="button"
              onClick={() => void prepareAudio()}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
            >
              <HugeiconsIcon icon={CircleArrowReload02Icon} size={17} strokeWidth={2} aria-hidden />
              {t("reader.narrationRetry")}
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShowText((visible) => !visible)}
        className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
      >
        <HugeiconsIcon
          icon={ChevronDownIcon}
          size={14}
          strokeWidth={2}
          className={cn("transition-transform motion-reduce:transition-none", showText && "rotate-180")}
        />
        {showText ? t("reader.hideTranscript") : t("reader.showTranscript")}
      </button>

      {showText && (
        <div className="bubble-in mt-3 space-y-2 rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA] p-4 text-[#45403A] motion-reduce:animate-none">
          {listening.lines.map((line, index) => (
            <p key={index} className="m-0 text-[1.02rem] leading-relaxed">
              {line}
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
