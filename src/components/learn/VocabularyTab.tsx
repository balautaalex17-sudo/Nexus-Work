"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ArrowsClockwise, BookmarkSimple } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { VocabHorizonData, VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";
import { getVocabularyAction } from "@/actions/teaching";

const EMPTY_HORIZON: VocabHorizonData = { wordsKnown: 0, learning: 0, eRVS: null, dueCount: 0 };

// The Vocabulary tab — every word the learner saved from articles, with its L1
// gloss, status, and the sentence it came from, backed by the real Personal
// Language Graph. Counts are honest (no fabricated "words known"). A lookup never
// dead-ends: saved words feed review (and become speaking targets).

const STATUS_CLS: Record<WordStatus, string> = {
  new: "bg-[#C18C5D]/15 text-[#C18C5D]",
  learning: "bg-[#5D7052]/15 text-[#5D7052]",
  known: "bg-[#183F73]/12 text-[#183F73]",
};

export function VocabularyTab() {
  const t = useTranslations("learn");
  const statusLabel: Record<WordStatus, string> = {
    new: t("vocab.statusNew"),
    learning: t("vocab.statusLearning"),
    known: t("vocab.statusKnown"),
  };
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [stats, setStats] = useState<VocabularyStats>({ known: 0, learning: 0, thisWeek: 0 });
  const [horizon, setHorizon] = useState<VocabHorizonData>(EMPTY_HORIZON);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getVocabularyAction().then((res) => {
      if (cancelled) return;
      if (!("error" in res)) {
        setWords(res.words);
        setStats(res.stats);
        setHorizon(res.horizon);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <VocabSkeleton />;
  if (words.length === 0 && horizon.dueCount === 0) return <VocabEmpty />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Stat value={horizon.wordsKnown.toLocaleString()} label={t("vocab.wordsKnown")} />
        <Stat
          value={horizon.eRVS !== null ? `~${horizon.eRVS.toLocaleString()}` : t("vocab.calibrating")}
          label={t("vocab.estVocabulary")}
        />
        <Stat value={`+${stats.thisWeek}`} label={t("vocab.thisWeek")} accent />
        {horizon.dueCount > 0 && (
          <Link href="/learn/review" className="submit-btn ml-auto">
            <ArrowsClockwise size={16} weight="bold" aria-hidden />
            {t("vocab.review", { count: horizon.dueCount })}
          </Link>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {words.map((w) => {
          return (
            <div key={w.word} className="rounded-[1.25rem] border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-lg font-bold text-[#2C2C24]">{w.word}</p>
                <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", STATUS_CLS[w.status])}>
                  {statusLabel[w.status]}
                </span>
              </div>
              {w.gloss && <p className="mt-0.5 text-sm font-semibold text-[#5D7052]">{w.gloss}</p>}
              {w.sentence && <p className="mt-2 text-sm italic leading-snug text-[#78786C]">“{w.sentence}”</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ value, label, accent = false }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] px-4 py-2.5">
      <p className={cn("font-display text-xl font-bold leading-none", accent ? "text-[#5D7052]" : "text-[#2C2C24]")}>
        {value}
      </p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#A6A192]">{label}</p>
    </div>
  );
}

function VocabSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 w-28 animate-pulse rounded-[1.25rem] bg-[#E6DCCD]/60" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-[1.25rem] bg-[#E6DCCD]/50" />
        ))}
      </div>
    </div>
  );
}

function VocabEmpty() {
  const t = useTranslations("learn");
  return (
    <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
        <BookmarkSimple size={22} weight="bold" aria-hidden />
      </span>
      <p className="mt-3 font-display text-xl font-bold text-[#2C2C24]">{t("vocab.emptyTitle")}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">
        {t("vocab.emptyBody")}
      </p>
    </div>
  );
}
