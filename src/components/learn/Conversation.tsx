"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon";
import AudioWaveformIcon from "@hugeicons/core-free-icons/AudioWaveformIcon";
import { cn } from "@/lib/utils";
import { conversation } from "@/lib/teaching/stub";
import { PartnerAvatar } from "./PartnerAvatar";

// The output block (S2) and the Variable Reward — a real back-and-forth with the
// AI partner. Voice-first: the learner taps to speak (zero-willpower rep), the
// partner replies meaningfully (being understood = the dopamine). Stub turns;
// the live version reuses the speaking stack (VAD + Azure STT/TTS).

export function Conversation({ onComplete }: { onComplete: () => void }) {
  const t = useTranslations("learn.conversation");
  const [shown, setShown] = useState(1); // the opening partner turn is visible
  const [typing, setTyping] = useState(false);
  const [recording, setRecording] = useState(false);

  // Partner turns appear on their own (with a "typing" beat); learner turns wait
  // for the mic tap.
  useEffect(() => {
    if (shown >= conversation.length) return;
    if (conversation[shown].role !== "partner") return;
    setTyping(true);
    const t = window.setTimeout(() => {
      setTyping(false);
      setShown((s) => s + 1);
    }, 1300);
    return () => window.clearTimeout(t);
  }, [shown]);

  const speak = () => {
    if (shown >= conversation.length || conversation[shown].role !== "learner" || recording) return;
    setRecording(true);
    window.setTimeout(() => {
      setRecording(false);
      setShown((s) => s + 1);
    }, 1100);
  };

  const ended = shown >= conversation.length && !typing;
  const awaitingLearner = !ended && !typing && !recording && conversation[shown]?.role === "learner";

  return (
    <div>
      <p className="eyebrow">{t("eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{t("title")}</h2>

      <div className="mt-4 space-y-3">
        {conversation.slice(0, shown).map((turn, i) =>
          turn.role === "partner" ? (
            <div key={i} className="bubble-in flex items-end gap-2">
              <PartnerAvatar size={36} />
              <p className="m-0 max-w-[80%] rounded-2xl rounded-bl-md bg-[#F0EBE5] px-4 py-2.5 text-[1.02rem] leading-snug text-[#2C2C24]">
                {turn.text}
              </p>
            </div>
          ) : (
            <div key={i} className="bubble-in flex justify-end">
              <p className="m-0 max-w-[80%] rounded-2xl rounded-br-md bg-[#5D7052] px-4 py-2.5 text-[1.02rem] leading-snug text-white">
                {turn.text}
              </p>
            </div>
          ),
        )}

        {typing && (
          <div className="flex items-end gap-2">
            <PartnerAvatar size={36} />
            <span className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md bg-[#F0EBE5] px-4 py-3">
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="h-1.5 w-1.5 rounded-full bg-[#676256]"
                  style={{ animation: `typing-dot 1.1s ${d * 0.18}s infinite ease-in-out` }}
                />
              ))}
            </span>
          </div>
        )}
      </div>

      {/* Input area: voice-first mic, or the end-of-conversation action. */}
      <div className="mt-6 flex flex-col items-center gap-2">
        {ended ? (
          <button type="button" className="submit-btn" onClick={onComplete}>
            {t("endAndFeedback")}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={speak}
              disabled={!awaitingLearner}
              aria-label={t("holdToSpeak")}
              className={cn(
                "flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lift transition-transform",
                recording ? "scale-110 bg-[#A85448]" : awaitingLearner ? "bg-[#5D7052] active:scale-95" : "bg-[#C9C2B5]",
              )}
            >
              {recording ? <HugeiconsIcon icon={AudioWaveformIcon} size={26} strokeWidth={2.25} /> : <HugeiconsIcon icon={Mic01Icon} size={26} strokeWidth={2.25} />}
            </button>
            <span className="text-xs font-semibold text-[#676256]">
              {recording ? t("listening") : awaitingLearner ? t("tapToSpeak") : "…"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
