"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon";
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon";
import VolumeHighIcon from "@hugeicons/core-free-icons/VolumeHighIcon";
import Undo02Icon from "@hugeicons/core-free-icons/Undo02Icon";
import { gradeReviewAction, undoReviewAction } from "@/actions/teaching";
import { speakModelAction, speakWordAction } from "@/actions/speaking";
import { buildCloze } from "@/lib/teaching/cloze";
import type { VocabularyWord } from "@/lib/teaching/feedTypes";
import {
  grammaticalDetailFields,
  type GrammaticalDetailKey,
  type PartOfSpeech,
} from "@/lib/teaching/wordDetails";
import { cn } from "@/lib/utils";
import { schedule } from "@/lib/teaching/graph/srs";

type StudyMode = "meaning" | "cloze";
type StudyScope = "all" | "learning" | "due";
type RecallGrade = 1 | 3 | 4 | 5;

const GRADES: Array<{ grade: RecallGrade; key: "again" | "hard" | "good" | "easy" }> = [
  { grade: 1, key: "again" },
  { grade: 3, key: "hard" },
  { grade: 4, key: "good" },
  { grade: 5, key: "easy" },
];
const SESSION_SIZE = 20;

interface LastRating {
  grade: RecallGrade;
  intervalDays: number;
  cardIndex: number;
  undoToken: string | null;
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const next = Math.floor(Math.random() * (index + 1));
    [result[index], result[next]] = [result[next], result[index]];
  }
  return result;
}

function stableDeck(items: VocabularyWord[]): VocabularyWord[] {
  return [...items].sort((first, second) => {
    const firstKey = `${first.language}\u0000${first.lemma}\u0000${first.word}`;
    const secondKey = `${second.language}\u0000${second.lemma}\u0000${second.word}`;
    return firstKey < secondKey ? -1 : firstKey > secondKey ? 1 : 0;
  });
}

function partLabel(part: PartOfSpeech, t: ReturnType<typeof useTranslations>): string {
  return t(`parts.${part}`);
}

function fieldLabel(key: GrammaticalDetailKey, t: ReturnType<typeof useTranslations>): string {
  return t(key);
}

function matchesScope(word: VocabularyWord, scope: StudyScope): boolean {
  if (scope === "due") return word.review.due;
  if (scope === "learning") return word.status === "learning";
  return true;
}

export function FlashcardDeck({
  words,
  initialScope = "all",
}: {
  words: VocabularyWord[];
  initialScope?: StudyScope;
}) {
  const t = useTranslations("learn.flashcards");
  const detailsT = useTranslations("learn.wordDetails");
  const [deck, setDeck] = useState(() => stableDeck(words));
  const [scope, setScope] = useState<StudyScope>(initialScope);
  const [mode, setMode] = useState<StudyMode>("meaning");
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);
  const [ratingPending, setRatingPending] = useState<RecallGrade | null>(null);
  const [undoPending, setUndoPending] = useState(false);
  const [audioPending, setAudioPending] = useState<"word" | "sentence" | null>(null);
  const [lastRating, setLastRating] = useState<LastRating | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ratingCounts, setRatingCounts] = useState<Record<RecallGrade, number>>({ 1: 0, 3: 0, 4: 0, 5: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ratingLockRef = useRef(false);
  const undoLockRef = useRef(false);
  const audioLockRef = useRef(false);

  const scopedDeck = useMemo(() => deck.filter((word) => matchesScope(word, scope)), [deck, scope]);
  const activeDeck = useMemo(() => scopedDeck.slice(0, SESSION_SIZE), [scopedDeck]);
  const queuedForLater = Math.max(0, scopedDeck.length - activeDeck.length);
  const current = activeDeck[index];
  const cloze = useMemo(
    () => (current ? buildCloze(current.sentence, current.word) : null),
    [current],
  );
  const showCloze = mode === "cloze" && cloze !== null;
  const reviewed = Object.values(ratingCounts).reduce((total, count) => total + count, 0);
  const remaining = Math.max(0, activeDeck.length - index);

  function resetCard(nextIndex = 0) {
    setIndex(nextIndex);
    setRevealed(false);
    setDone(false);
    setError(null);
    setLastRating(null);
  }

  function changeScope(nextScope: StudyScope) {
    setScope(nextScope);
    resetCard();
    setRatingCounts({ 1: 0, 3: 0, 4: 0, 5: 0 });
  }

  function reshuffle() {
    setDeck(shuffle(words));
    resetCard();
    setRatingCounts({ 1: 0, 3: 0, 4: 0, 5: 0 });
  }

  async function listen(kind: "word" | "sentence") {
    if (!current || audioLockRef.current) return;
    audioLockRef.current = true;
    setAudioPending(kind);
    setError(null);
    try {
      const result =
        kind === "word"
          ? await speakWordAction({ word: current.word, language: current.language })
          : await speakModelAction({
              text: current.sentence,
              language: current.language,
              contentType: "sentence",
            });
      if (!("url" in result)) {
        setError(t("audioError"));
        return;
      }
      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.preload = "auto";
      }
      const audio = audioRef.current;
      if (audio.src === result.url) audio.currentTime = 0;
      else audio.src = result.url;
      await audio.play();
    } catch {
      setError(t("audioError"));
    } finally {
      audioLockRef.current = false;
      setAudioPending(null);
    }
  }

  const rate = useCallback(async (grade: RecallGrade) => {
    if (!current || ratingLockRef.current) return;
    ratingLockRef.current = true;
    setRatingPending(grade);
    setError(null);
    try {
      const result = await gradeReviewAction({
        lemma: current.lemma,
        grade,
        language: current.language,
      });
      if ("error" in result) {
        setError(t("ratingError"));
        return;
      }

      setLastRating({
        grade,
        intervalDays: result.nextSrs.intervalDays,
        cardIndex: index,
        undoToken: result.undoToken,
      });
      setRatingCounts((counts) => ({ ...counts, [grade]: counts[grade] + 1 }));
      if (index + 1 >= activeDeck.length) {
        setDone(true);
      } else {
        setIndex((value) => value + 1);
        setRevealed(false);
      }
    } catch {
      setError(t("ratingError"));
    } finally {
      ratingLockRef.current = false;
      setRatingPending(null);
    }
  }, [activeDeck.length, current, index, t]);

  const undoLastRating = useCallback(async () => {
    if (!lastRating?.undoToken || undoLockRef.current) return;
    undoLockRef.current = true;
    setUndoPending(true);
    setError(null);
    try {
      const result = await undoReviewAction({ token: lastRating.undoToken });
      if ("error" in result) {
        setError(t("undoError"));
        return;
      }
      setRatingCounts((counts) => ({
        ...counts,
        [lastRating.grade]: Math.max(0, counts[lastRating.grade] - 1),
      }));
      setIndex(lastRating.cardIndex);
      setRevealed(true);
      setDone(false);
      setLastRating(null);
    } catch {
      setError(t("undoError"));
    } finally {
      undoLockRef.current = false;
      setUndoPending(false);
    }
  }, [lastRating, t]);

  function intervalLabel(days: number): string {
    return t("intervalDays", { count: days });
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.isContentEditable ||
        Boolean(target?.closest("button, a, input, textarea, select, [role='button']"));
      if (event.repeat || isTyping) return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && lastRating?.undoToken) {
        event.preventDefault();
        void undoLastRating();
        return;
      }

      if (!revealed && current && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        setRevealed(true);
        return;
      }

      if (revealed && current && ratingPending === null) {
        const grade = GRADES[Number(event.key) - 1]?.grade;
        if (grade) {
          event.preventDefault();
          void rate(grade);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [current, lastRating?.undoToken, rate, ratingPending, revealed, undoLastRating]);

  if (activeDeck.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-10 text-center">
        <p className="font-display text-xl font-bold text-[#2C2C24]">{t("scopeEmptyTitle")}</p>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#676256]">{t("scopeEmptyBody")}</p>
        <button type="button" onClick={() => changeScope("all")} className="submit-btn mt-5">
          {t("showAll")}
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <section className="rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] px-6 py-10 text-center sm:px-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#5D7052]/10 text-[#5D7052]">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={25} strokeWidth={2.1} aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-2xl font-bold text-[#2C2C24]">{t("completeTitle")}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#676256]">
          {t("completeBody", { count: reviewed })}
        </p>
        <div className="mx-auto mt-6 grid max-w-md grid-cols-4 border-y border-[#DED8CF] py-4">
          {GRADES.map(({ grade, key }) => (
            <div key={grade} className="border-r border-[#DED8CF] last:border-r-0">
              <span className="block text-lg font-bold text-[#2C2C24]">{ratingCounts[grade]}</span>
              <span className="block text-xs font-semibold text-[#676256]">{t(key)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          {lastRating?.undoToken && (
            <button
              type="button"
              onClick={() => void undoLastRating()}
              disabled={undoPending}
              className="begin-button disabled:cursor-wait disabled:opacity-55"
            >
              <HugeiconsIcon icon={Undo02Icon} size={16} strokeWidth={2} aria-hidden />
              {undoPending ? t("undoing") : t("undo")}
            </button>
          )}
          <button type="button" onClick={reshuffle} className="submit-btn">
            <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
            {t("studyAgain")}
          </button>
          <Link href="/learn?tab=vocab" className="begin-button">
            {t("backToVocabulary")}
          </Link>
        </div>
      </section>
    );
  }

  const grammarFields = grammaticalDetailFields(current.grammar).filter((field) => Boolean(field.value));
  const progress = activeDeck.length > 0 ? ((index + (revealed ? 0.5 : 0)) / activeDeck.length) * 100 : 0;

  return (
    <section aria-label={t("studyArea")}>
      <div className="flex flex-col gap-2 border-b border-[#DED8CF] pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="sr-only">{t("chooseCards")}</span>
          <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label={t("scopeLabel")}>
            {(["all", "learning", "due"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => changeScope(value)}
                aria-pressed={scope === value}
                className={cn(
                  "min-h-11 border-b-2 px-0.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 motion-reduce:transition-none",
                  scope === value
                    ? "border-[#5D7052] text-[#486040]"
                    : "border-transparent text-[#676256] hover:text-[#2C2C24]",
                )}
              >
                {t(`scope.${value}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="flex gap-1 rounded-lg bg-[#F0EBE5] p-1" role="group" aria-label={t("modeLabel")}>
            {(["meaning", "cloze"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setMode(value);
                  setRevealed(false);
                }}
                aria-pressed={mode === value}
                className={cn(
                  "min-h-11 rounded-md px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none",
                  mode === value ? "bg-[#FEFEFA] text-[#2C2C24]" : "text-[#676256] hover:text-[#2C2C24]",
                )}
              >
                {t(`mode.${value}`)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={reshuffle}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] motion-reduce:transition-none"
          >
            <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
            <span className="hidden sm:inline">{t("shuffle")}</span>
          </button>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#DED8CF]"
          role="progressbar"
          aria-label={t("sessionProgress")}
          aria-valuemin={0}
          aria-valuemax={activeDeck.length}
          aria-valuenow={Math.min(index + 1, activeDeck.length)}
        >
          <div
            className="h-full rounded-full bg-[#5D7052] transition-[width] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none"
            style={{ width: `${Math.max(2, progress)}%` }}
          />
        </div>
        <p className="mb-0 flex-none text-sm font-semibold tabular-nums text-[#676256]">
          {t("remaining", { count: remaining })}
          {queuedForLater > 0 && <span className="hidden sm:inline"> · {t("queuedLater", { count: queuedForLater })}</span>}
        </p>
      </div>

      <article className="mt-3 overflow-hidden rounded-2xl border border-[#DED8CF] bg-[#FEFEFA]">
        <header className="flex min-h-12 items-center justify-between gap-3 border-b border-[#DED8CF] px-5 py-2 sm:px-7">
          {lastRating ? (
            <div className="flex min-w-0 items-center gap-2" aria-live="polite">
              <span className="truncate text-xs font-bold text-[#486040]">
                {t("ratingSaved", {
                  rating: t(GRADES.find((item) => item.grade === lastRating.grade)?.key ?? "good"),
                  interval: intervalLabel(lastRating.intervalDays),
                })}
              </span>
              {lastRating.undoToken && (
                <button
                  type="button"
                  onClick={() => void undoLastRating()}
                  disabled={undoPending}
                  aria-keyshortcuts="Control+Z Meta+Z"
                  className="flex min-h-11 flex-none items-center gap-1 rounded-md px-2 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:cursor-wait disabled:opacity-55 motion-reduce:transition-none"
                >
                  <HugeiconsIcon icon={Undo02Icon} size={14} strokeWidth={2} aria-hidden />
                  {undoPending ? t("undoing") : t("undo")}
                </button>
              )}
            </div>
          ) : (
            <span className="text-xs font-bold text-[#676256]">
              {current.review.due ? t("status.due") : current.status === "known" ? t("status.known") : t("status.learning")}
            </span>
          )}
          <span className="text-xs font-semibold tabular-nums text-[#676256]">
            {t("progress", { current: index + 1, total: activeDeck.length })}
          </span>
        </header>

        <div
          key={`${current.language}:${current.lemma}:${revealed ? "back" : "front"}`}
          className={cn(
            "flashcard-face grid content-center px-5 text-center sm:px-10",
            revealed ? "min-h-[150px] bg-[#F0EBE5]/20 py-4" : "min-h-[250px] py-6",
          )}
        >
          {!revealed ? (
            <div className="mx-auto w-full max-w-xl">
              {showCloze ? (
                <>
                  <p className="text-sm font-semibold text-[#676256]">{t("clozePrompt")}</p>
                  <p className="mt-3 break-words font-display text-xl font-bold leading-relaxed text-[#2C2C24] sm:text-2xl">
                    {cloze.before}
                    <span className="mx-1 inline-block min-w-20 border-b-2 border-[#5D7052] text-[#5D7052]">?</span>
                    {cloze.after}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-[#676256]">{t("recallPrompt")}</p>
                  <p className="mt-3 break-words [overflow-wrap:anywhere] font-display text-4xl font-bold leading-tight text-[#2C2C24] sm:text-5xl">
                    {current.word}
                  </p>
                </>
              )}
              <button
                type="button"
                onClick={() => setRevealed(true)}
                aria-keyshortcuts="Space Enter"
                className="mx-auto mt-6 flex min-h-12 w-full max-w-xs items-center justify-center rounded-lg bg-[#5D7052] px-5 text-base font-bold text-white transition-[background-color,transform] duration-150 hover:bg-[#486040] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 motion-reduce:transition-none"
              >
                {t("reveal")}
              </button>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-xl text-left">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="mb-0 break-words font-display text-2xl font-bold leading-tight text-[#2C2C24] sm:text-3xl">
                    {showCloze ? cloze.answer : current.word}
                  </p>
                  <p className="mt-2 break-words text-lg font-bold leading-snug text-[#486040] sm:text-xl">
                    {current.gloss || t("meaningUnavailable")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void listen("word")}
                  disabled={audioPending !== null}
                  className="flex min-h-11 flex-none items-center gap-2 rounded-lg border border-[#DED8CF] px-3 text-sm font-bold text-[#5D7052] transition-colors hover:border-[#5D7052] hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:cursor-wait disabled:opacity-55 motion-reduce:transition-none"
                  aria-label={t("listenTo", { word: current.word })}
                >
                  <HugeiconsIcon icon={VolumeHighIcon} size={18} strokeWidth={2} aria-hidden />
                  <span className="hidden sm:inline">
                    {audioPending === "word" ? t("audioLoading") : t("listen")}
                  </span>
                </button>
              </div>

              {grammarFields.length > 0 ? (
                <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#DED8CF] pt-5 sm:grid-cols-3">
                  {grammarFields.map((field) => (
                    <div key={field.key} className="min-w-0">
                      <dt className="text-xs font-semibold text-[#676256]">{fieldLabel(field.key, detailsT)}</dt>
                      <dd className="mt-0.5 break-words text-sm font-bold text-[#45403A]">
                        {field.key === "partOfSpeech" && current.grammar.partOfSpeech
                          ? partLabel(current.grammar.partOfSpeech, detailsT)
                          : field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-xs font-semibold text-[#817B70]">
                  {t("grammarUnavailable")}
                </p>
              )}

              {current.sentence && (
                <div className="mt-6 border-t border-[#DED8CF] pt-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-[#676256]">
                      {current.articleTitle ? t("fromSource", { title: current.articleTitle }) : t("sourceContext")}
                    </p>
                    <button
                      type="button"
                      onClick={() => void listen("sentence")}
                      disabled={audioPending !== null}
                      className="flex min-h-11 flex-none items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:cursor-wait disabled:opacity-55 motion-reduce:transition-none"
                      aria-label={t("listenToSentence")}
                    >
                      <HugeiconsIcon icon={VolumeHighIcon} size={16} strokeWidth={2} aria-hidden />
                      {audioPending === "sentence" ? t("audioLoading") : t("listenSentence")}
                    </button>
                  </div>
                  <p className="mt-2 break-words text-sm leading-relaxed text-[#45403A]">“{current.sentence}”</p>
                </div>
              )}
            </div>
          )}
        </div>

        {revealed && (
          <footer className="border-t border-[#DED8CF] bg-[#FDFCF8] px-4 py-4 sm:px-7 sm:py-5">
            <fieldset disabled={ratingPending !== null}>
              <legend className="w-full text-center text-sm font-bold text-[#45403A]">{t("ratePrompt")}</legend>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {GRADES.map(({ grade, key }, shortcutIndex) => (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => void rate(grade)}
                    aria-label={t("ratingLabel", { rating: t(key) })}
                    aria-keyshortcuts={`${shortcutIndex + 1}`}
                    className={cn(
                      "min-h-14 rounded-lg border px-3 py-2 text-sm font-bold transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] disabled:cursor-wait disabled:opacity-55 motion-reduce:transition-none",
                      grade === 1
                        ? "border-[#A85448]/45 text-[#8F4038] hover:bg-[#A85448]/8"
                        : grade === 3
                          ? "border-[#8F5E35]/45 text-[#7B4E2B] hover:bg-[#8F5E35]/8"
                          : "border-[#5D7052]/45 text-[#486040] hover:bg-[#5D7052]/8",
                      ratingPending === grade && "bg-[#5D7052]/10",
                    )}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <kbd className="hidden rounded border border-current/25 px-1 text-[10px] font-bold opacity-65 sm:inline-block" aria-hidden>
                        {shortcutIndex + 1}
                      </kbd>
                      {t(key)}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-semibold opacity-75">
                      {intervalLabel(schedule(current.review.srs, grade, new Date()).intervalDays)}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          </footer>
        )}
      </article>
      {error && <p role="alert" className="mt-3 text-center text-sm font-semibold text-[#A85448]">{error}</p>}
      <p className="mt-2 hidden text-center text-xs font-semibold text-[#817B70] sm:block">
        {revealed ? t("ratingShortcuts") : t("revealShortcut")}
      </p>
    </section>
  );
}
