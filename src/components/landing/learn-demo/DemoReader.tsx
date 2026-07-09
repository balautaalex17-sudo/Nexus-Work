"use client";

import { useTranslations } from "next-intl";
import { BookmarkSimple, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { GLOSSES, tokenize, type DemoArticle, type LocaleCode } from "./demoData";

// The demo's Reader tab: every word in the headline + body is a real
// <button>, tap-to-gloss, mirroring GlossedText/WordBubble styling exactly
// (without importing them — this family stays import-free from
// src/lib/teaching/*). Only one bubble is ever open (openWord is a single
// value owned by LearnShowcase), so the Save button inside it can carry a
// stable data-ld-target for the ghost cursor.

export interface OpenWord {
  id: string;
  word: string;
  flip: boolean;
}

export function DemoReader({
  article,
  locale,
  openWord,
  saved,
  onOpenWord,
  onSave,
}: {
  article: DemoArticle;
  locale: LocaleCode;
  openWord: OpenWord | null;
  saved: string[];
  onOpenWord: (id: string, word: string, flip: boolean) => void;
  onSave: (word: string) => void;
}) {
  const t = useTranslations("landing");

  const gloss = (word: string) => GLOSSES[word]?.[locale] ?? GLOSSES[word]?.en ?? word;

  const renderTokens = (text: string, prefix: string) =>
    tokenize(text).map((tok, i) => {
      if (!tok.word) return <span key={`${prefix}-${i}`}>{tok.text}</span>;
      const id = `${prefix}-${i}`;
      const word = tok.word;
      const isOpen = openWord?.id === id;
      const isSaved = saved.includes(word);
      return (
        <span key={id} className="relative inline-block">
          <button
            type="button"
            data-ld-word={word}
            onClick={(e) => {
              e.stopPropagation();
              const r = e.currentTarget.getBoundingClientRect();
              const flip = r.bottom > window.innerHeight * 0.62;
              onOpenWord(id, word, flip);
            }}
            className={cn(
              "rounded px-0.5 border-b border-dotted border-[rgba(120,120,108,0.65)] transition-colors hover:bg-[#5D7052]/10 active:bg-[#5D7052]/15",
              isOpen && "bg-[#5D7052]/12",
            )}
          >
            {tok.text}
          </button>
          {isOpen && (
            <span
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "bubble-in absolute left-1/2 z-20 w-[min(17rem,78vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left shadow-float",
                openWord?.flip ? "bottom-full mb-1.5" : "top-full mt-1.5",
              )}
            >
              <span className="block font-display text-base font-bold text-[#2C2C24]">{word}</span>
              <span className="mt-0.5 block font-semibold text-[#5D7052]">{gloss(word)}</span>
              <span className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  data-ld-target="save-button"
                  onClick={() => onSave(word)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
                >
                  {isSaved ? (
                    <>
                      <Check size={13} weight="bold" /> {t("learnDemo.saved")}
                    </>
                  ) : (
                    <>
                      <BookmarkSimple size={13} weight="bold" /> {t("learnDemo.save")}
                    </>
                  )}
                </button>
              </span>
            </span>
          )}
        </span>
      );
    });

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">
          {t("learnDemo.level")}
        </span>
        <span className="text-[11px] font-semibold text-[#A6A192]">{t("learnDemo.demoByline")}</span>
      </div>
      <h3 className="font-display text-xl font-bold leading-snug text-[#2C2C24]">{renderTokens(article.headline, "h")}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-[#45403A]">{renderTokens(article.body, "b")}</p>
    </div>
  );
}
