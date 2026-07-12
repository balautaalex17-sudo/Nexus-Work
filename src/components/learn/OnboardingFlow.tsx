"use client";

import { useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { cn } from "@/lib/utils";
import { interests } from "@/lib/teaching/stub";
import { completeOnboardingAction } from "@/actions/teaching";
import { GetStartedChecklist } from "./GetStartedChecklist";

// First-run placement — interest + level. Persists the level + interest, warms the
// first feed on that interest, and routes into it (the activation hook, R15).

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const delay = (s: number) => ({ "--reveal-delay": `${s}s` }) as CSSProperties;

export function OnboardingFlow() {
  const t = useTranslations("learn.onboarding");
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [topic, setTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);
  // Fallback display topic; overwritten with the real derived topic from the action.
  const [savedTopic, setSavedTopic] = useState<string>("your topic");
  const [submitting, setSubmitting] = useState(false);

  async function finish(chosenLevel: string) {
    if (!topic) return;
    setLevel(chosenLevel);
    setSubmitting(true);
    // NOTE: `topic` is the raw interest label (content) — it is passed straight to
    // the server action and drives the news feed query. Never localize it.
    const res = await completeOnboardingAction({ interest: topic, level: chosenLevel as never });
    setSubmitting(false);
    if (!("error" in res)) setSavedTopic(res.topic);
    setStep(2);
  }

  if (step === 2) {
    return (
      <div className="space-y-7 text-center">
        <header className="reveal" style={delay(0)}>
          <p className="eyebrow">{t("done.eyebrow")}</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">
            {t("done.title")}
          </h1>
          <p className="lede mx-auto mt-2">
            {t.rich("done.summary", {
              topic: savedTopic,
              level: level ?? "",
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        </header>
        <div className="reveal flex justify-center" style={delay(0.1)}>
          {/* Hard navigation (not router.push): a full load bypasses the client
              Router Cache, so a stale prefetched "/learn → onboarding" redirect
              can never replay here. */}
          <button type="button" onClick={() => window.location.assign("/learn")} className="submit-btn">
            {t("done.start")}
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
        <div className="reveal mx-auto max-w-md text-left" style={delay(0.2)}>
          <GetStartedChecklist />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {step === 0 && (
        <div className="reveal" style={delay(0)}>
          <p className="eyebrow">{t("interest.step")}</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">
            {t("interest.title")}
          </h1>
          <p className="lede mt-2">{t("interest.prompt")}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {interests.map((it) => (
              // `it` is the interest label (content / feed query) — not localized.
              <Chip key={it} label={it} selected={topic === it} onClick={() => setTopic(it)} />
            ))}
          </div>
          <button
            type="button"
            disabled={!topic}
            onClick={() => setStep(1)}
            className="submit-btn mt-7"
          >
            {t("continue")}
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="reveal" style={delay(0)}>
          <p className="eyebrow">{t("level.step")}</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">
            {t("level.title")}
          </h1>
          <p className="lede mt-2">{t("level.prompt")}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {LEVELS.map((l) => (
              // `l` is a CEFR level code (proper noun) — not localized.
              <Chip key={l} label={l} selected={level === l} onClick={() => setLevel(l)} wide />
            ))}
          </div>
          <button
            type="button"
            onClick={() => finish("B1")}
            disabled={submitting}
            className="mt-4 block text-sm font-bold text-[#5D7052]"
          >
            {t("level.notSure")}
          </button>
          <button
            type="button"
            disabled={!level || submitting}
            onClick={() => finish(level!)}
            className="submit-btn mt-5"
          >
            {submitting ? t("level.submitting") : t("level.submit")}
            <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

function Chip({
  label,
  selected,
  onClick,
  wide = false,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all",
        wide && "min-w-[56px] justify-center",
        selected
          ? "border-[#5D7052] bg-[#5D7052] text-white shadow-soft"
          : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
      )}
    >
      {selected && <HugeiconsIcon icon={Tick01Icon} size={14} strokeWidth={2} aria-hidden />}
      {label}
    </button>
  );
}
