"use client";

import { useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon";
import { cn } from "@/lib/utils";
import type { VocabularyWord } from "@/lib/teaching/feedTypes";
import { buildCloze } from "@/lib/teaching/cloze";
import { speakWordAction } from "@/actions/speaking";

// A lightweight, ungraded flip-through deck — deliberately separate from the
// scored SRS runner at /learn/review. Two card kinds, both built from data
// already on the word (zero extra AI calls at practice time):
//  - "meaning": word -> its cached L1 gloss.
//  - "cloze": the word's own real first_context sentence with the word blanked,
//    a stronger recall hook than an isolated word+gloss pair.

type Mode = "meaning" | "cloze";

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function FlashcardDeck({ words }: { words: VocabularyWord[] }) {
  const t = useTranslations("learn.flashcards");
  const [deck, setDeck] = useState(() => shuffle(words));
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>("meaning");
  const [revealed, setRevealed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const current = deck[index];
  const cloze = useMemo(() => (current ? buildCloze(current.sentence, current.word) : null), [current]);
  const showCloze = mode === "cloze" && cloze !== null;

  if (deck.length === 0) return null;

  function go(delta: number) {
    setRevealed(false);
    setIndex((i) => (i + delta + deck.length) % deck.length);
  }

  function onShuffle() {
    setDeck(shuffle(words));
    setIndex(0);
    setRevealed(false);
  }

  async function onListen() {
    const res = await speakWordAction({ word: current.word });
    if ("url" in res) {
      if (!audioRef.current) audioRef.current = new Audio();
      audioRef.current.src = res.url;
      void audioRef.current.play().catch(() => {});
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2">
          <ModeButton active={mode === "meaning"} onClick={() => setMode("meaning")} label={t("modeMeaning")} />
          <ModeButton active={mode === "cloze"} onClick={() => setMode("cloze")} label={t("modeCloze")} />
        </div>
        <p className="text-sm font-semibold text-[#6E6A5B]">
          {t("progress", { current: index + 1, total: deck.length })}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setRevealed((r) => !r)}
        className="flex min-h-[220px] w-full flex-col items-center justify-center gap-4 rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-6 py-10 text-center shadow-soft transition-transform active:scale-[0.99]"
      >
        {!revealed ? (
          showCloze ? (
            <p className="font-display text-xl font-bold leading-snug text-[#2C2C24]">
              {cloze!.before}
              <span className="mx-1 inline-block rounded bg-[#5D7052]/15 px-2 text-[#5D7052]">____</span>
              {cloze!.after}
            </p>
          ) : (
            <p className="font-display text-3xl font-bold text-[#2C2C24]">{current.word}</p>
          )
        ) : showCloze ? (
          <div className="space-y-2">
            <p className="font-display text-xl font-bold leading-snug text-[#2C2C24]">
              {cloze!.before}
              <span className="text-[#5D7052] underline decoration-2 underline-offset-2">{cloze!.answer}</span>
              {cloze!.after}
            </p>
            {current.gloss && <p className="text-sm font-semibold text-[#5D7052]">{current.gloss}</p>}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="font-display text-3xl font-bold text-[#2C2C24]">{current.word}</p>
            {current.gloss && <p className="text-base font-semibold text-[#5D7052]">{current.gloss}</p>}
            {current.sentence && (
              <p className="mx-auto max-w-sm text-sm italic leading-snug text-[#676256]">“{current.sentence}”</p>
            )}
          </div>
        )}
        {!revealed && <p className="text-xs font-bold uppercase tracking-wider text-[#6E6A5B]">{t("tapToReveal")}</p>}
      </button>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(-1)}
          className="submit-btn !bg-transparent !text-[#45403A] !shadow-none border border-[#DED8CF]"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} aria-hidden />
          {t("prev")}
        </button>
        <button
          type="button"
          onClick={() => void onListen()}
          className="flex h-10 flex-none items-center justify-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 text-sm font-semibold text-[#5D7052] transition-colors hover:border-[#5D7052]"
        >
          {t("listen")}
        </button>
        <button type="button" onClick={onShuffle} className="submit-btn !bg-transparent !text-[#45403A] !shadow-none border border-[#DED8CF]">
          <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
          {t("shuffle")}
        </button>
        <button type="button" onClick={() => go(1)} className="submit-btn">
          {t("next")}
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
        </button>
      </div>

      <div className="text-center">
        <Link href="/learn?tab=vocab" className="begin-button !px-5 !py-2 !text-xs">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
          {t("backToVocabulary")}
        </Link>
      </div>
    </div>
  );
}

function ModeButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
        active
          ? "border-[#5D7052] bg-[#5D7052] text-white"
          : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
      )}
    >
      {label}
    </button>
  );
}
