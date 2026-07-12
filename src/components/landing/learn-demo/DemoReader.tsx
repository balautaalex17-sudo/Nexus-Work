"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import BarChartIcon from "@hugeicons/core-free-icons/BarChartIcon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import Target01Icon from "@hugeicons/core-free-icons/Target01Icon";
import { cn } from "@/lib/utils";
import { GLOSSES, tokenize, type LocaleCode } from "./demoData";

// The demo's Reader tab — a 1:1 miniature of the real magazine ArticleReader:
// tappable headline (font-display, leading-[1.1]) → byline row (source · read
// time · level pill) → the article image below the headline (aspect-[16/9]
// box so layout never shifts while it loads) → the serif body at the reader's
// exact type scale (text-[1.12rem] leading-[1.9]) → the reader's tap-hint
// line, with the "In brief" card in a right sidebar on lg (after the body on
// mobile), like the real two-column reader. Every word is a real <button>
// with the gloss bubble copied from GlossedText/WordBubble. Live articles
// gloss from the bank's shared per-article cache (view.glosses); the preset
// stories fall back to the built-in GLOSSES map.

export interface OpenWord {
  id: string;
  word: string;
  flip: boolean;
}

/** What the reader renders — resolved by LearnShowcase from a preset story or
 *  a fetched live article. null while a live article is still loading. */
export interface ReaderView {
  headline: string;
  paragraphs: string[];
  keyPoints: string[];
  /** Live articles: the bank's word->gloss map for the visitor's locale. */
  glosses?: Record<string, string>;
  image: string | null;
  sourceLabel: string;
  minutes: number;
  /** CEFR level pill (the bank partition's level; presets are B1). */
  level: string;
}

export function DemoReader({
  view,
  failed,
  locale,
  openWord,
  savedWords,
  onOpenWord,
  onSave,
  onRetry,
}: {
  view: ReaderView | null;
  failed: boolean;
  locale: LocaleCode;
  openWord: OpenWord | null;
  savedWords: string[];
  onOpenWord: (id: string, word: string, flip: boolean) => void;
  onSave: (word: string, gloss: string) => void;
  onRetry: () => void;
}) {
  const t = useTranslations("landing");
  const [imgFailed, setImgFailed] = useState(false);

  if (failed) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-dashed border-[#DED8CF] px-5 py-10 text-center">
        <p className="m-0 font-display text-base font-bold text-[#2C2C24]">{t("learnDemo.readerFailed")}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#5D7052]/30 bg-[#5D7052]/10 px-4 py-1.5 text-sm font-bold text-[#5D7052]"
        >
          <HugeiconsIcon icon={Refresh01Icon} size={14} strokeWidth={2} aria-hidden />
          {t("learnDemo.retry")}
        </button>
      </div>
    );
  }

  if (!view) {
    // A live article being leveled/glossed right now (first open ever of this
    // story+language — afterwards it serves from the shared cache instantly).
    return (
      <div className="mx-auto max-w-2xl" aria-busy>
        <div className="h-8 w-4/5 animate-pulse rounded-lg bg-[#EDE8E1]" />
        <div className="mt-3 h-4 w-2/5 animate-pulse rounded bg-[#EDE8E1]" style={{ animationDelay: "0.12s" }} />
        <div className="mt-5 aspect-[16/9] w-full animate-pulse rounded-[1.5rem] bg-[#EDE8E1]" style={{ animationDelay: "0.2s" }} />
        <div className="mt-5 space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-4 animate-pulse rounded bg-[#EDE8E1]" style={{ animationDelay: `${0.28 + i * 0.08}s`, width: `${100 - i * 9}%` }} />
          ))}
        </div>
        <p className="mt-5 text-sm font-medium text-[#65645C]">{t("learnDemo.readerLoading")}</p>
      </div>
    );
  }

  const glossFor = (word: string): string | null =>
    view.glosses?.[word] ?? GLOSSES[word]?.[locale] ?? GLOSSES[word]?.en ?? null;

  const renderTokens = (text: string, prefix: string) =>
    tokenize(text).map((tok, i) => {
      if (!tok.word) return <span key={`${prefix}-${i}`}>{tok.text}</span>;
      const id = `${prefix}-${i}`;
      const word = tok.word;
      const isOpen = openWord?.id === id;
      const isSaved = savedWords.includes(word);
      const gloss = isOpen ? glossFor(word) : null;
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
              <span className="mt-0.5 block font-semibold text-[#5D7052]">{gloss ?? "—"}</span>
              <span className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSave(word, gloss ?? word)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
                >
                  {isSaved ? (
                    <>
                      <HugeiconsIcon icon={Tick01Icon} size={13} strokeWidth={2} /> {t("learnDemo.saved")}
                    </>
                  ) : (
                    <>
                      <HugeiconsIcon icon={Bookmark01Icon} size={13} strokeWidth={2} /> {t("learnDemo.save")}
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
    <div className="mx-auto max-w-4xl lg:grid lg:grid-cols-[minmax(0,1fr)_260px] lg:items-start lg:gap-8">
      <div>
        <h3 className="font-display text-2xl font-bold leading-[1.1] text-[#2C2C24] sm:text-3xl">
          {renderTokens(view.headline, "h")}
        </h3>

        {/* Byline row — source · read time · level, like the reader's BylineRow. */}
        <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px] font-medium text-[#65645C]">
          <span>{view.sourceLabel}</span>
          <span aria-hidden>·</span>
          <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={2} aria-hidden className="flex-none" />
          <span>{t("learnDemo.readTime", { minutes: view.minutes })}</span>
          <span aria-hidden>·</span>
          <span className="rounded-md bg-[#5D7052]/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">
            {view.level}
          </span>
        </div>

        {/* Image below the headline, in a fixed aspect box (no layout shift while it loads). */}
        {!imgFailed && view.image && (
          <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-[1.5rem] bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
            {/* eslint-disable-next-line @next/next/no-img-element -- demo photo; hides on error */}
            <img
              src={view.image}
              alt=""
              aria-hidden
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="mt-5 space-y-4">
          {view.paragraphs.map((p, pi) => (
            <p key={pi} className="m-0 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
              {renderTokens(p, `b${pi}`)}
            </p>
          ))}
        </div>

        {/* The real reader's tap-hint line — doubles as the demo instruction. */}
        <p className="mt-4 text-sm text-[#676256]">{t("learnDemo.tapHint")}</p>

        {/* Mobile: the sidebar card flows here, after the body, like the real reader. */}
        <div className="mt-6 lg:hidden">
          <InBrief keyPoints={view.keyPoints} />
        </div>
      </div>

      <aside className="hidden lg:block">
        <InBrief keyPoints={view.keyPoints} />
      </aside>
    </div>
  );
}

// Clone of the real reader's InBriefCard (icons cycle purely for visual rhythm).
const IN_BRIEF_ICONS = [SparklesIcon, Target01Icon, BarChartIcon];

function InBrief({ keyPoints }: { keyPoints: string[] }) {
  const t = useTranslations("landing");
  if (keyPoints.length === 0) return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("learnDemo.inBrief")}</p>
      <ul className="mt-3 list-none space-y-3 p-0">
        {keyPoints.map((point, i) => {
          const icon = IN_BRIEF_ICONS[i % IN_BRIEF_ICONS.length];
          return (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
                <HugeiconsIcon icon={icon} size={13} strokeWidth={2} aria-hidden />
              </span>
              <span className="text-sm leading-relaxed text-[#45403A]">{point}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
