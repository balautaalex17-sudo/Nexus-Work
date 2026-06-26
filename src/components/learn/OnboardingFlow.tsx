"use client";

import { useState, type CSSProperties } from "react";
import { ArrowRight, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { interests } from "@/lib/teaching/stub";
import { SessionEntry } from "./SessionEntry";
import { GetStartedChecklist } from "./GetStartedChecklist";

// First-run placement — interest + level, then a first lesson built on that
// interest immediately (first-lesson-on-interest: the activation hook). Stub flow;
// the live version seeds the graph + curriculum.

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const delay = (s: number) => ({ "--reveal-delay": `${s}s` }) as CSSProperties;

export function OnboardingFlow() {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [topic, setTopic] = useState<string | null>(null);
  const [level, setLevel] = useState<string | null>(null);

  if (step === 2) {
    return (
      <div className="space-y-7 text-center">
        <header className="reveal" style={delay(0)}>
          <p className="eyebrow">You’re all set</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">
            Your first lesson is ready.
          </h1>
          <p className="lede mx-auto mt-2">
            Built around <strong>{topic}</strong> at level <strong>{level}</strong>. Let’s have a quick
            chat — it takes a few minutes.
          </p>
        </header>
        <div className="reveal flex justify-center" style={delay(0.1)}>
          <SessionEntry topic={topic ?? "your topic"} minutes={6} />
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
          <p className="eyebrow">Step 1 of 2</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">
            What do you want to talk about?
          </h1>
          <p className="lede mt-2">Pick a theme — your reading and conversations will be built around it.</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {interests.map((it) => (
              <Chip key={it} label={it} selected={topic === it} onClick={() => setTopic(it)} />
            ))}
          </div>
          <button
            type="button"
            disabled={!topic}
            onClick={() => setStep(1)}
            className="submit-btn mt-7"
          >
            Continue
            <ArrowRight size={16} weight="bold" aria-hidden />
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="reveal" style={delay(0)}>
          <p className="eyebrow">Step 2 of 2</p>
          <h1 className="font-display text-[var(--text-3xl)] font-bold text-[#2C2C24]">Where are you now?</h1>
          <p className="lede mt-2">A rough idea is fine — we’ll fine-tune as you go.</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {LEVELS.map((l) => (
              <Chip key={l} label={l} selected={level === l} onClick={() => setLevel(l)} wide />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setLevel("B1");
              setStep(2);
            }}
            className="mt-4 block text-sm font-bold text-[#5D7052]"
          >
            Not sure? Take a 2-minute check →
          </button>
          <button type="button" disabled={!level} onClick={() => setStep(2)} className="submit-btn mt-5">
            Build my first lesson
            <ArrowRight size={16} weight="bold" aria-hidden />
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
      {selected && <Check size={14} weight="bold" aria-hidden />}
      {label}
    </button>
  );
}
