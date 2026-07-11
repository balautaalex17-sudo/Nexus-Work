"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

// Warm retrieval — production-weighted recall before the input. Shows the L1 gloss
// and asks the learner to recall the English (recall is harder + stickier than
// recognition). Driven by real due items + an onGrade callback when provided
// (the /learn/review surface); falls back to a tiny stub for the session shell.

export interface RetrievalCard {
  lemma?: string;
  word: string;
  gloss: string;
}

const STUB: RetrievalCard[] = [
  { word: "gravity", gloss: "gravitație" },
  { word: "to float", gloss: "a pluti" },
  { word: "dusty", gloss: "prăfuit" },
];

export function WarmRetrieval({
  items,
  onGrade,
  onDone,
}: {
  items?: RetrievalCard[];
  onGrade?: (lemma: string, grade: number) => void;
  onDone: () => void;
}) {
  const t = useTranslations("learn.review");
  const cards = items && items.length > 0 ? items : STUB;
  const [i, setI] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = cards[i];

  const grade = (g: number) => {
    if (onGrade && card.lemma) onGrade(card.lemma, g);
    if (i + 1 >= cards.length) {
      onDone();
    } else {
      setI(i + 1);
      setRevealed(false);
    }
  };

  return (
    <div className="text-center">
      <p className="eyebrow">
        {t("warmUpCounter", { current: i + 1, total: cards.length })}
      </p>
      <p className="mt-1 text-sm text-[#676256]">{t("warmUpSubtitle")}</p>

      <div className="mx-auto mt-5 max-w-sm">
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="block w-full rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-6 py-10 shadow-soft transition-transform active:scale-[0.99]"
        >
          <span className="block font-display text-3xl font-bold text-[#2C2C24]">{card.gloss || card.word}</span>
          <span className="mt-3 block text-sm font-semibold text-[#5D7052]">
            {revealed ? card.word : t("tapToReveal")}
          </span>
        </button>

        {revealed && (
          <div className="bubble-in mt-4 flex justify-center gap-2">
            <button type="button" onClick={() => grade(2)} className="begin-button">
              {t("again")}
            </button>
            <button type="button" onClick={() => grade(5)} className="submit-btn">
              {t("gotIt")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
