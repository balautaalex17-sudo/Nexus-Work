"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { DEMO_ARTICLES, GLOSSES, resolveLocale, tokenize } from "./demoData";
import { Mascot } from "./Mascot";

// The Learn Showcase's collapsed default state: a small, static preview that
// demonstrates the core "tap a word" mechanic (one gloss bubble, already
// open) without shipping the full interactive frame or touching the network.
// Renders from the preset demo data only — must always work, first paint,
// zero AI/network dependency (this is the very first thing visitors see).

const TEASER_ARTICLE = DEMO_ARTICLES[0]; // Mars headline — "ancient" is glossed
const TEASER_WORD = "ancient";
const BUBBLE_DELAY_MS = 500;

export function DemoTeaser({ onExpand }: { onExpand: () => void }) {
  const t = useTranslations("landing");
  const locale = resolveLocale(useLocale());
  const [bubbleShown, setBubbleShown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || bubbleShown) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          timer = setTimeout(() => setBubbleShown(true), BUBBLE_DELAY_MS);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [bubbleShown]);

  const tokens = tokenize(TEASER_ARTICLE.headline);
  const gloss = GLOSSES[TEASER_WORD]?.[locale] ?? GLOSSES[TEASER_WORD]?.en ?? "";

  return (
    <div ref={ref} className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 shadow-soft sm:p-6">
      <div className="grid items-center gap-5 md:grid-cols-2">
        <div>
          <p className="text-[15px] font-medium leading-relaxed text-[#45403A]">{t("learnDemo.teaserSubhead")}</p>
          <div className="mt-4">
            <Button type="button" onClick={onExpand}>
              {t("learnDemo.teaserButton")}
            </Button>
          </div>
        </div>

        <div className="relative">
          <div className="relative overflow-hidden rounded-2xl border border-[#EFE9DE] bg-[#FBFAF4] p-4">
            <p className="m-0 font-display text-base font-bold leading-snug text-[#2C2C24]">
              {tokens.map((tok, i) => {
                if (!tok.word) return <span key={i}>{tok.text}</span>;
                const isTarget = tok.word === TEASER_WORD;
                return (
                  <span key={i} className="relative inline-block">
                    <span
                      className={cn(
                        "rounded px-0.5",
                        isTarget && "border-b border-dotted border-[rgba(120,120,108,0.65)] bg-[#5D7052]/12",
                      )}
                    >
                      {tok.text}
                    </span>
                    {isTarget && bubbleShown && (
                      <span className="bubble-in absolute left-1/2 top-full z-20 mt-1.5 w-[min(15rem,72vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left font-sans text-sm font-normal normal-case leading-snug tracking-normal shadow-float">
                        <span className="block font-display text-base font-bold text-[#2C2C24]">{TEASER_WORD}</span>
                        <span className="mt-0.5 block font-semibold text-[#5D7052]">{gloss}</span>
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
          </div>
          <div className="pointer-events-none absolute -bottom-4 -right-3 z-10">
            <Mascot pose="read" animate={false} width={64} />
          </div>
        </div>
      </div>
    </div>
  );
}
