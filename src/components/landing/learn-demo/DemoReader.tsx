"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BookmarkSimple, Check, Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { GLOSSES, tokenize, type DemoArticle, type LocaleCode } from "./demoData";

// The demo's Reader tab — a 1:1 miniature of the real magazine ArticleReader:
// tappable headline (font-display, leading-[1.1]) → byline row (source · read
// time · level pill) → the article image below the headline (aspect-[16/9]
// box so layout never shifts while it loads) → the serif body at the reader's
// exact type scale (text-[1.12rem] leading-[1.9]). Every word is a real
// <button> with the gloss bubble copied from GlossedText/WordBubble — without
// importing them (the landing stays decoupled from src/lib/teaching/*).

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
  const [imgFailed, setImgFailed] = useState(false);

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
                // font-sans/text-sm reset: the bubble also renders inside the
                // display-type HEADLINE, and must not inherit its scale.
                "bubble-in absolute left-1/2 z-20 w-[min(17rem,78vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left font-sans text-sm font-normal normal-case leading-snug tracking-normal shadow-float",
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
    <div className="mx-auto max-w-2xl">
      <h3 className="font-display text-2xl font-bold leading-[1.1] text-[#2C2C24] sm:text-3xl">
        {renderTokens(article.headline, "h")}
      </h3>

      {/* Byline row — source · read time · level, like the reader's BylineRow. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px] font-medium text-[#65645C]">
        <span>{t("learnDemo.demoByline")}</span>
        <span aria-hidden>·</span>
        <Clock size={13} weight="bold" aria-hidden className="flex-none" />
        <span>{t("learnDemo.readTime")}</span>
        <span aria-hidden>·</span>
        <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">
          {t("learnDemo.level")}
        </span>
      </div>

      {/* Image below the headline, in a fixed aspect box (no layout shift while
          it loads — the ghost cursor measures word positions at glide time). */}
      {!imgFailed && (
        <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
          {/* eslint-disable-next-line @next/next/no-img-element -- demo photo; hides on error */}
          <img
            src={article.image}
            alt=""
            aria-hidden
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      <p className="mt-5 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
        {renderTokens(article.body, "b")}
      </p>
    </div>
  );
}
