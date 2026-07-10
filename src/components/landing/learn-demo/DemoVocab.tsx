"use client";

import { useTranslations } from "next-intl";

// The demo's Vocabulary tab: chips of the words the visitor actually saved,
// in save order — live state, not preset. Honest numbers: empty until a
// real save happens (no fabricated totals). Each saved word carries the gloss
// it was saved WITH (live articles gloss from the bank cache, presets from
// the built-in map), so this tab needs no lookup of its own.

export interface SavedWord {
  word: string;
  gloss: string;
}

export function DemoVocab({ saved }: { saved: SavedWord[] }) {
  const t = useTranslations("landing");

  if (saved.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DED8CF] px-5 py-8 text-center">
        <p className="font-display text-base font-bold text-[#2C2C24]">{t("learnDemo.vocabEmptyTitle")}</p>
        <p className="mt-1 text-sm text-[#65645C]">{t("learnDemo.vocabEmptyBody")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {saved.map(({ word, gloss }) => (
        <div key={word} className="rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] px-3.5 py-2.5 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-[15px] font-bold text-[#2C2C24]">{word}</span>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#A6A192]">{t("learnDemo.learning")}</span>
          </div>
          <p className="mt-0.5 text-sm font-semibold text-[#5D7052]">{gloss}</p>
        </div>
      ))}
    </div>
  );
}
