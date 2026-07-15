"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
import { cn } from "@/lib/utils";
import type {
  DueReview,
  UnknownWord,
  VocabHorizonData,
  VocabularyStats,
  VocabularyWord,
  WordStatus,
} from "@/lib/teaching/feedTypes";
import { getDueReviewsAction, getVocabularyAction, saveWordAction } from "@/actions/teaching";
import { LanguageSelect } from "./ExploreFeed";

const EMPTY_HORIZON: VocabHorizonData = { wordsKnown: 0, learning: 0, eRVS: null, dueCount: 0 };

// VocabularyTab unmounts whenever `tab` flips away from "vocab" in ExploreFeed
// (it's only rendered while active), so its useState reset on every tab switch
// meant re-fetching from scratch each time you tapped back into Vocabulary —
// same remount problem as ExploreFeed's own feed bundle. Same fix: a
// module-level cache (survives the unmount) keyed by language, TTL matching
// the app's staleTimes.dynamic convention.
const VOCAB_CACHE_TTL_MS = 30_000;
type VocabCacheEntry = {
  words: VocabularyWord[];
  stats: VocabularyStats;
  horizon: VocabHorizonData;
  dueReviews: DueReview[];
  unknown: { words: UnknownWord[]; totalCount: number };
  savedAt: number;
};
const vocabCache = new Map<string, VocabCacheEntry>();

// The Vocabulary tab — every word the learner saved from articles, with its L1
// gloss, status, and the sentence it came from, backed by the real Personal
// Language Graph. Counts are honest (no fabricated "words known"). A lookup never
// dead-ends: saved words feed review (and become speaking targets).
//
// Reframed from a flat save-order list into a map of what the learner has
// actually read: grouped by the topic of the article each word came from, with
// the words about to be forgotten surfaced up front instead of behind a count.

const STATUS_CLS: Record<WordStatus, string> = {
  new: "bg-[#8F5E35]/15 text-[#8F5E35]",
  learning: "bg-[#5D7052]/15 text-[#5D7052]",
  known: "bg-[#183F73]/12 text-[#183F73]",
};

type StatusFilter = "all" | "learning" | "known";

function topicLabel(topic: string, fallback: string): string {
  if (!topic) return fallback;
  return topic.charAt(0).toUpperCase() + topic.slice(1);
}

export function VocabularyTab({
  language,
  onLanguageChange,
}: {
  language: string;
  onLanguageChange: (code: string) => void;
}) {
  const t = useTranslations("learn");
  const statusLabel: Record<WordStatus, string> = {
    new: t("vocab.statusNew"),
    learning: t("vocab.statusLearning"),
    known: t("vocab.statusKnown"),
  };
  const [words, setWords] = useState<VocabularyWord[]>([]);
  const [stats, setStats] = useState<VocabularyStats>({ known: 0, learning: 0, thisWeek: 0 });
  const [horizon, setHorizon] = useState<VocabHorizonData>(EMPTY_HORIZON);
  const [dueReviews, setDueReviews] = useState<DueReview[]>([]);
  const [unknown, setUnknown] = useState<{ words: UnknownWord[]; totalCount: number }>({ words: [], totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [savingLemma, setSavingLemma] = useState<string | null>(null);
  const [selectedLemma, setSelectedLemma] = useState<string | null>(null);
  const [unknownOpen, setUnknownOpen] = useState(false);
  const [refreshingUnknown, setRefreshingUnknown] = useState(false);

  useEffect(() => {
    const cached = vocabCache.get(language);
    if (cached) {
      // Instant re-render from the last fetch — no skeleton flash on a tab
      // switch back into Vocabulary this session.
      setWords(cached.words);
      setStats(cached.stats);
      setHorizon(cached.horizon);
      setDueReviews(cached.dueReviews);
      setUnknown(cached.unknown);
      setLoading(false);
      if (Date.now() - cached.savedAt < VOCAB_CACHE_TTL_MS) return;
      // Stale — keep showing it while quietly revalidating in the background.
    } else {
      setLoading(true);
    }

    let cancelled = false;
    Promise.all([getVocabularyAction(language), getDueReviewsAction(language)]).then(([vocabRes, dueRes]) => {
      if (cancelled) return;
      if (!("error" in vocabRes)) {
        setWords(vocabRes.words);
        setStats(vocabRes.stats);
        setHorizon(vocabRes.horizon);
        setUnknown(vocabRes.unknown);
        vocabCache.set(language, {
          words: vocabRes.words,
          stats: vocabRes.stats,
          horizon: vocabRes.horizon,
          dueReviews: !("error" in dueRes) ? dueRes.reviews : (cached?.dueReviews ?? []),
          unknown: vocabRes.unknown,
          savedAt: Date.now(),
        });
      }
      if (!("error" in dueRes)) setDueReviews(dueRes.reviews);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [language]);

  const saveUnknown = async (w: UnknownWord) => {
    setSaveNotice(null);
    setSavingLemma(w.lemma);
    try {
      const res = await saveWordAction({ word: w.word, context: w.context || undefined, language: w.language });
      if (!("error" in res) && res.confirmed) {
        setUnknown((prev) => {
          const next = {
            words: prev.words.filter((x) => x.lemma !== w.lemma),
            totalCount: Math.max(0, prev.totalCount - 1),
          };
          const entry = vocabCache.get(language);
          if (entry) entry.unknown = next;
          return next;
        });
        setSaveNotice(t("vocab.savedNotice", { word: w.word }));
      } else if ("error" in res && res.limitReached) {
        setSaveNotice(t("vocab.unknownLimitReached", { count: res.limit ?? 0 }));
      } else if ("error" in res) {
        setSaveNotice(t("vocab.unknownSaveError"));
      }
    } catch {
      setSaveNotice(t("vocab.unknownSaveError"));
    } finally {
      setSavingLemma(null);
    }
  };

  const topics = useMemo(() => {
    const present = new Set(words.map((w) => w.topic));
    return Array.from(present).sort((a, b) => (a || "￿").localeCompare(b || "￿"));
  }, [words]);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return words.filter((w) => {
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      if (topicFilter !== "all" && w.topic !== topicFilter) return false;
      if (q && !w.word.toLowerCase().includes(q) && !w.gloss.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [words, statusFilter, topicFilter, q]);

  const groups = useMemo(() => {
    const by = new Map<string, VocabularyWord[]>();
    for (const w of filtered) {
      const list = by.get(w.topic) ?? [];
      list.push(w);
      by.set(w.topic, list);
    }
    return Array.from(by.entries())
      .sort(([topicA, itemsA], [topicB, itemsB]) => {
        if (topicA === "" && topicB !== "") return 1;
        if (topicB === "" && topicA !== "") return -1;
        if (itemsB.length !== itemsA.length) return itemsB.length - itemsA.length;
        return topicA.localeCompare(topicB);
      })
      .map(([topic, items]) => ({ topic, items }));
  }, [filtered]);

  const selectedWord = useMemo(
    () => filtered.find((word) => word.lemma === selectedLemma) ?? null,
    [filtered, selectedLemma],
  );

  const languageBar = (
    <div className="flex items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wider text-[#6E6A5B]">{t("vocab.languageLabel")}</span>
      <LanguageSelect language={language} onChange={onLanguageChange} />
    </div>
  );

  const refreshUnknownWords = async () => {
    setRefreshingUnknown(true);
    try {
      const result = await getVocabularyAction(language);
      if ("error" in result) return;

      setWords(result.words);
      setStats(result.stats);
      setHorizon(result.horizon);
      setUnknown(result.unknown);
      const cached = vocabCache.get(language);
      vocabCache.set(language, {
        words: result.words,
        stats: result.stats,
        horizon: result.horizon,
        dueReviews: cached?.dueReviews ?? dueReviews,
        unknown: result.unknown,
        savedAt: Date.now(),
      });
    } finally {
      setRefreshingUnknown(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        {languageBar}
        <VocabSkeleton />
      </div>
    );
  }
  if (words.length === 0 && horizon.dueCount === 0 && unknown.words.length === 0) {
    return (
      <div className="space-y-5">
        {languageBar}
        <VocabEmpty />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {languageBar}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div data-tour="vocab-stats" className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
          <Stat value={horizon.wordsKnown.toLocaleString()} label={t("vocab.wordsKnown")} />
          <Stat
            value={horizon.eRVS !== null ? `~${horizon.eRVS.toLocaleString()}` : t("vocab.calibrating")}
            label={t("vocab.estVocabulary")}
          />
          <Stat value={`+${stats.thisWeek}`} label={t("vocab.thisWeek")} accent />
        </div>
        {(words.length > 0 || horizon.dueCount > 0) && (
          <div data-tour="vocab-actions" className="flex items-center gap-2 sm:ml-auto">
            {words.length > 0 && (
              <Link
                href={`/learn/flashcards?lang=${language}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#5D7052] px-7 py-3 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052] hover:text-white active:scale-[0.96] sm:flex-none"
              >
                <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2.25} aria-hidden />
                {t("vocab.practiceAll")}
              </Link>
            )}
            {horizon.dueCount > 0 && (
              <Link href={`/learn/review?lang=${language}`} className="submit-btn flex-1 sm:flex-none">
                <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
                {t("vocab.review", { count: horizon.dueCount })}
              </Link>
            )}
          </div>
        )}
      </div>

      {dueReviews.length > 0 && (
        <div className="rounded-[1.25rem] border border-[#8F5E35]/30 bg-[#8F5E35]/[0.06] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8F5E35]">{t("vocab.dueTodayTitle")}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {dueReviews.slice(0, 8).map((r) => (
              <Link
                key={r.lemma}
                href={`/learn/review?lang=${language}`}
                className="rounded-full border border-[#8F5E35]/40 bg-[#FEFEFA] px-3 py-1 text-sm font-semibold text-[#45403A] transition-colors hover:border-[#8F5E35]"
              >
                {r.word}
              </Link>
            ))}
          </div>
        </div>
      )}

      {unknown.words.length > 0 && (
        <section
          aria-busy={refreshingUnknown}
          className="rounded-[1.25rem] border border-[#DED8CF]/70 bg-[#FEFEFA] p-4"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={unknownOpen}
              aria-controls="unknown-words-panel"
              onClick={() => setUnknownOpen((open) => !open)}
              className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FEFEFA]"
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6E6A5B]">{t("vocab.unknownTitle")}</span>
                <span className="mt-1 block text-xs font-semibold text-[#6E6A5B]">
                  {t("vocab.unknownSummary", { shown: unknown.words.length, total: unknown.totalCount })}
                </span>
              </span>
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                size={18}
                strokeWidth={2}
                className={cn("flex-none transition-transform duration-200 motion-reduce:transition-none", unknownOpen && "rotate-180")}
                aria-hidden
              />
            </button>
            <button
              type="button"
              onClick={() => void refreshUnknownWords()}
              disabled={refreshingUnknown}
              aria-label={t("vocab.refreshUnknownAriaLabel")}
              title={t("vocab.refreshUnknownTitle")}
              className="flex min-h-11 min-w-11 flex-none items-center justify-center rounded-full border border-[#DED8CF] text-[#5D7052] transition-colors hover:border-[#5D7052]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:opacity-50 motion-reduce:transition-none"
            >
              <HugeiconsIcon icon={Refresh01Icon} size={17} strokeWidth={2} className={cn(refreshingUnknown && "animate-spin motion-reduce:animate-none")} aria-hidden />
            </button>
          </div>
          {unknownOpen && (
            <div id="unknown-words-panel" className="mt-3">
              <p className="text-sm text-[#676256]">{t("vocab.unknownHint")}</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {unknown.words.map((w) => {
                  const isSaving = savingLemma === w.lemma;
                  return (
                    <button
                      key={w.lemma}
                      type="button"
                      onClick={() => void saveUnknown(w)}
                      disabled={savingLemma !== null}
                      aria-label={isSaving ? t("vocab.savingWord", { word: w.word }) : t("vocab.saveWord", { word: w.word })}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-[#DED8CF] bg-white/60 px-3.5 py-2.5 text-left text-sm font-semibold text-[#45403A] transition-colors hover:border-[#5D7052] hover:text-[#5D7052] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FEFEFA] disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
                    >
                      <span className="min-w-0 truncate">{w.word}</span>
                      <span className="flex-none text-xs font-bold text-[#5D7052]">{isSaving ? "…" : "+"}</span>
                    </button>
                  );
                })}
              </div>
              {saveNotice && (
                <p role="status" className="mt-3 rounded-xl bg-[#5D7052]/10 px-3 py-2 text-xs font-semibold text-[#486040]">
                  {saveNotice}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {words.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <HugeiconsIcon icon={Search01Icon}
              size={16} strokeWidth={2}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E6A5B]"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("vocab.searchPlaceholder")}
              className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2.5 pl-9 pr-4 text-sm text-[#2C2C24] outline-none transition-shadow placeholder:text-[#6E6A5B] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
          >
            <option value="all">{t("vocab.filterAllStatuses")}</option>
            <option value="learning">{t("vocab.filterLearning")}</option>
            <option value="known">{t("vocab.filterKnown")}</option>
          </select>
          {topics.length > 1 && (
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
            >
              <option value="all">{t("vocab.filterAll")}</option>
              {topics.map((tp) => (
                <option key={tp} value={tp}>
                  {topicLabel(tp, t("vocab.noTopic"))}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {filtered.length === 0 && words.length > 0 && (
        <p className="rounded-[1.25rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-8 text-center text-sm text-[#676256]">
          {t("vocab.noResults")}
        </p>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.18fr)_minmax(19rem,0.82fr)]">
        <div data-tour="vocab-list" className="space-y-7">
          <div className="flex items-start justify-between gap-3 border-b border-[#DED8CF] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#2C2C24]">{t("vocab.wordListTitle")}</h2>
              <p className="mt-1 text-sm text-[#676256]">{t("vocab.wordListHint")}</p>
            </div>
            <span className="flex-none rounded-full bg-[#F0EBE5] px-2.5 py-1 text-xs font-bold text-[#6E6A5B]">
              {filtered.length}
            </span>
          </div>
          {groups.map(({ topic, items }) => (
            <section key={topic || "__none"} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-baseline gap-2.5 text-sm font-bold text-[#6E6A5B]">
                  {topicLabel(topic, t("vocab.noTopic"))}
                  <span className="font-normal">{items.length}</span>
                </h3>
                {topic && (
                  <Link
                    href={`/learn/flashcards?topic=${encodeURIComponent(topic)}&lang=${language}`}
                    className="inline-flex min-h-11 flex-none items-center gap-1 rounded-full px-3 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052]"
                  >
                    <HugeiconsIcon icon={PlayIcon} size={11} strokeWidth={2.25} aria-hidden />
                    {t("vocab.practiceTopic")}
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {items.map((w) => {
                  const isSelected = selectedWord?.lemma === w.lemma;
                  return (
                    <button
                      key={w.lemma}
                      type="button"
                      aria-label={`${w.word}. ${isSelected ? t("vocab.selectedLabel") : t("vocab.selectWord")}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedLemma(w.lemma)}
                      className={cn(
                        "group min-h-[92px] rounded-2xl border bg-[#FEFEFA] p-4 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#5D7052]/60 hover:shadow-[0_5px_14px_-8px_rgba(44,44,36,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8] active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none",
                        isSelected ? "border-[#5D7052] bg-[#F3F4F1] shadow-[0_0_0_3px_rgba(93,112,82,0.12)]" : "border-[#DED8CF]/70",
                      )}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate font-display text-lg font-bold text-[#2C2C24]">{w.word}</span>
                          {w.gloss && <span className="mt-0.5 block truncate text-sm font-semibold text-[#5D7052]">{w.gloss}</span>}
                        </span>
                        <span className={cn("flex-none rounded-full px-2.5 py-0.5 text-[11px] font-bold", STATUS_CLS[w.status])}>
                          {statusLabel[w.status]}
                        </span>
                      </span>
                      <span className="mt-3 flex items-center justify-between text-xs font-semibold text-[#6E6A5B]">
                        <span>{isSelected ? t("vocab.selectedLabel") : t("vocab.selectWord")}</span>
                        <span aria-hidden className={cn("text-base transition-transform duration-200", isSelected && "translate-x-0.5")}>→</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="order-first space-y-3 lg:order-last lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <aside
            aria-live="polite"
            className="min-h-[294px] rounded-2xl border border-[#DED8CF]/80 bg-[#F0EBE5]/70 p-5 sm:p-6"
          >
            {selectedWord ? (
              <div className="flex min-h-[246px] flex-col">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("vocab.wordDetails")}</p>
                <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", STATUS_CLS[selectedWord.status])}>
                  {statusLabel[selectedWord.status]}
                </span>
              </div>
              <h2 className="mt-4 max-w-full break-words font-display text-3xl font-bold leading-tight text-[#2C2C24]">{selectedWord.word}</h2>
              {selectedWord.gloss && <p className="mt-1 text-base font-semibold text-[#5D7052]">{selectedWord.gloss}</p>}
              <div className="mt-5 border-t border-[#DED8CF] pt-4">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("vocab.contextLabel")}</p>
                <p className="mt-2 break-words text-sm italic leading-relaxed text-[#45403A]">
                  {selectedWord.sentence ? `“${selectedWord.sentence}”` : t("vocab.noContext")}
                </p>
              </div>
              <div className="mt-auto pt-5">
                <p className="mb-2 text-xs font-semibold text-[#6E6A5B]">{t("vocab.nextStep")}</p>
                <Link
                  href={selectedWord.topic ? `/learn/flashcards?topic=${encodeURIComponent(selectedWord.topic)}&lang=${language}` : `/learn/flashcards?lang=${language}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#5D7052] px-5 py-3 text-sm font-bold text-[#F3F4F1] transition-colors hover:bg-[#486040] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F0EBE5] active:scale-[0.98]"
                >
                  <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2.25} aria-hidden />
                  {selectedWord.topic ? t("vocab.practiceTopic") : t("vocab.practiceAll")}
                </Link>
              </div>
              </div>
            ) : (
              <div className="flex min-h-[246px] flex-col justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
                  <HugeiconsIcon icon={Bookmark01Icon} size={18} strokeWidth={2} aria-hidden />
                </span>
                <h2 className="mt-4 font-display text-xl font-bold text-[#2C2C24]">{t("vocab.selectWord")}</h2>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-[#676256]">{t("vocab.selectWordHint")}</p>
              </div>
            )}
          </aside>

          <section className="rounded-2xl border border-[#DED8CF]/70 bg-[#FEFEFA]/80 p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#6E6A5B]">{t("vocab.nextStep")}</p>
            <h2 className="mt-2 font-display text-xl font-bold text-[#2C2C24]">{t("vocab.dueTodayTitle")}</h2>
            {dueReviews.length > 0 ? (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {dueReviews.slice(0, 3).map((review) => (
                    <span key={review.lemma} className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-sm font-semibold text-[#486040]">
                      {review.word}
                    </span>
                  ))}
                </div>
                <Link href={`/learn/review?lang=${language}`} className="submit-btn mt-4 flex w-full justify-center">
                  <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
                  {t("vocab.review", { count: horizon.dueCount })}
                </Link>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm leading-relaxed text-[#676256]">{t("vocab.dueTodayEmpty")}</p>
                <Link href={`/learn/flashcards?lang=${language}`} className="submit-btn mt-4 flex w-full justify-center">
                  <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={2.25} aria-hidden />
                  {t("vocab.practiceAll")}
                </Link>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Stat({ value, label, accent = false }: { value: string | number; label: string; accent?: boolean }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#DED8CF]/60 bg-[#FEFEFA] px-2.5 py-2 sm:rounded-[1.25rem] sm:px-4 sm:py-2.5">
      <p
        className={cn(
          "truncate font-display text-base font-bold leading-none sm:text-xl",
          accent ? "text-[#5D7052]" : "text-[#2C2C24]",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-[9.5px] font-bold uppercase leading-tight tracking-wide text-[#6E6A5B] sm:text-[11px] sm:tracking-wider">
        {label}
      </p>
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
        <HugeiconsIcon icon={Bookmark01Icon} size={22} strokeWidth={2} aria-hidden />
      </span>
      <p className="mt-3 font-display text-xl font-bold text-[#2C2C24]">{t("vocab.emptyTitle")}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#676256]">
        {t("vocab.emptyBody")}
      </p>
    </div>
  );
}
