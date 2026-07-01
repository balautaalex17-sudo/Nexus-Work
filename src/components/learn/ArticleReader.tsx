"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookmarkSimple,
  ChatCircle,
  Check,
  Clock,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { ReadableArticle, WordEntry, WordStatus } from "@/lib/teaching/feedTypes";
import { splitSentences, tokenizeForDisplay } from "@/lib/teaching/words";
import {
  glossArticleAction,
  harvestArticleAction,
  saveWordAction,
  wordEntryAction,
} from "@/actions/teaching";

// The article reader opened from a feed card: a real, AI-leveled news story at the
// learner's CEFR level. Tap ANY word for an instant translation into your native
// language (pre-glossed in one batched call on open; a rare miss fetches on
// demand), tap again for a fuller entry, and save words into your Personal
// Language Graph. Ends in "Talk about this" → the conversation loop. Source
// attribution + a link to the original (we never republish the source text).

interface ActiveWord {
  id: string;
  word: string;
  sentence: string;
  /** Open the gloss bubble ABOVE the word (it sits low in the viewport). */
  flip: boolean;
}

export function ArticleReader({
  article,
  articleId,
}: {
  article: ReadableArticle;
  articleId: string;
}) {
  const t = useTranslations("learn");
  const router = useRouter();
  const [imgFailed, setImgFailed] = useState(false);

  const statusLabel: Record<WordStatus, string> = {
    new: t("reader.statusNew"),
    learning: t("reader.statusLearning"),
    known: t("reader.statusKnown"),
  };

  // Pre-glossed words + saved statuses (loaded once on open; taps work before it
  // arrives via the on-demand fetch fallback).
  const [glosses, setGlosses] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, WordStatus>>({});
  const [active, setActive] = useState<ActiveWord | null>(null);
  // On-demand fuller entries, keyed by word ("loading" while in flight).
  const [entries, setEntries] = useState<Record<string, WordEntry | "loading" | null>>({});

  useEffect(() => {
    let cancelled = false;
    glossArticleAction(articleId).then((res) => {
      if (cancelled) return;
      setGlosses(res.glosses);
      setSaved(res.saved);
    });
    // Record reading into the Personal Language Graph (passive exposure). Fire and
    // forget — it must never block or affect the reader.
    void harvestArticleAction(articleId);
    return () => {
      cancelled = true;
    };
  }, [articleId]);

  // Paragraphs → sentences → display tokens (memoized; the lookup key per word
  // matches the server's pre-gloss key).
  const blocks = useMemo(
    () => article.paragraphs.map((p) => splitSentences(p).map((s) => ({ sentence: s, tokens: tokenizeForDisplay(s) }))),
    [article.paragraphs],
  );

  const lookupEntry = useCallback(
    (word: string, sentence: string) => {
      setEntries((prev) => (prev[word] ? prev : { ...prev, [word]: "loading" }));
      wordEntryAction({ word, sentence }).then((res) => {
        setEntries((prev) => ({ ...prev, [word]: "error" in res ? null : res.entry }));
      });
    },
    [],
  );

  const openWord = useCallback(
    (id: string, word: string, sentence: string, flip: boolean) => {
      if (active?.id === id) {
        setActive(null);
        return;
      }
      setActive({ id, word, sentence, flip });
      // No pre-gloss yet (rare miss / still loading) → fetch the entry for a gloss.
      if (!glosses[word]) lookupEntry(word, sentence);
    },
    [active, glosses, lookupEntry],
  );

  const save = useCallback(
    (word: string, sentence: string) => {
      const gloss = glosses[word] ?? (typeof entries[word] === "object" && entries[word] ? (entries[word] as WordEntry).gloss : "");
      setSaved((prev) => ({ ...prev, [word]: prev[word] ?? "learning" }));
      void saveWordAction({ word, gloss: gloss || null, context: sentence, articleId });
    },
    [glosses, entries, articleId],
  );

  return (
    <div className="reveal" onClick={() => setActive(null)}>
      <div className="relative h-56 w-full overflow-hidden sm:h-72">
        {article.image && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image}
            alt=""
            aria-hidden
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/15" />
        <button
          type="button"
          onClick={() => router.push("/learn")}
          aria-label={t("reader.backToFeed")}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55"
        >
          <ArrowLeft size={18} weight="bold" aria-hidden />
        </button>
      </div>

      <div className="mx-auto -mt-12 w-full max-w-2xl px-4 pb-4 sm:px-6">
        <div className="rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FEFEFA] p-5 shadow-soft sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#78786C]">
            <span className="rounded-full bg-[#5D7052]/12 px-2.5 py-0.5 font-bold text-[#5D7052]">{article.level}</span>
            <span>{article.source}</span>
            <span aria-hidden>·</span>
            <Clock size={12} weight="bold" aria-hidden />
            <span>{t("reader.minRead", { count: article.minutes })}</span>
          </div>

          <h1 className="mt-3 font-display text-[var(--text-3xl)] font-bold leading-[1.1] text-[#2C2C24]">
            {article.title}
          </h1>

          <div className="mt-4 space-y-4 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
            {blocks.map((sentences, pi) => (
              <p key={pi} className="m-0">
                {sentences.map((s, si) =>
                  s.tokens.map((tok, ti) => {
                    if (!tok.word) return <span key={`${si}-${ti}`}>{tok.text}</span>;
                    const word = tok.word;
                    const id = `${pi}-${si}-${ti}`;
                    const status = saved[word];
                    const open = active?.id === id;
                    return (
                      <span key={`${si}-${ti}`} className="relative inline-block">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const r = e.currentTarget.getBoundingClientRect();
                            const flip = r.bottom > window.innerHeight * 0.62;
                            openWord(id, word, s.sentence, flip);
                          }}
                          className={cn(
                            "reader-word",
                            !status && "reader-word--plain",
                            status === "new" && "border-b-2 border-[#C18C5D]/70",
                            status === "learning" && "border-b-2 border-dotted border-[#5D7052]/80",
                            open && "bg-[#5D7052]/12",
                          )}
                        >
                          {tok.text}
                        </button>
                        {open && (
                          <WordBubble
                            word={word}
                            quickGloss={glosses[word]}
                            entry={entries[word]}
                            saved={Boolean(status)}
                            status={status}
                            statusLabel={status ? statusLabel[status] : undefined}
                            flip={Boolean(active?.flip)}
                            onMore={() => lookupEntry(word, s.sentence)}
                            onSave={() => save(word, s.sentence)}
                            savedLabel={t("reader.saved")}
                            saveLabel={t("reader.saveWord")}
                            moreLabel={t("reader.more")}
                          />
                        )}
                      </span>
                    );
                  }),
                )}
              </p>
            ))}
          </div>

          <p className="mt-4 text-sm text-[#78786C]">{t("reader.tapHint")}</p>

          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#5D7052]"
            >
              {t("reader.readOriginal", { source: article.source })}
              <ArrowUpRight size={14} weight="bold" aria-hidden />
            </a>
          )}

          <div className="mt-6 rounded-[1.25rem] bg-[#5D7052]/8 p-4 text-center">
            <p className="font-display text-lg font-bold text-[#2C2C24]">{t("reader.nowTalkTitle")}</p>
            <p className="mx-auto mt-0.5 max-w-sm text-sm text-[#45403A]">
              {t("reader.nowTalkBody")}
            </p>
            <Link href={`/learn/talk/${articleId}`} className="submit-btn mt-3">
              <ChatCircle size={16} weight="fill" aria-hidden /> {t("reader.talkAbout")}
            </Link>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link href="/learn" className="begin-button">
            {t("reader.backToFeedLink")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function WordBubble({
  word,
  quickGloss,
  entry,
  saved,
  status,
  statusLabel,
  flip,
  onMore,
  onSave,
  savedLabel,
  saveLabel,
  moreLabel,
}: {
  word: string;
  quickGloss?: string;
  entry: WordEntry | "loading" | null | undefined;
  saved: boolean;
  status?: WordStatus;
  statusLabel?: string;
  flip?: boolean;
  onMore: () => void;
  onSave: () => void;
  savedLabel: string;
  saveLabel: string;
  moreLabel: string;
}) {
  const entryObj = entry && entry !== "loading" ? entry : null;
  const gloss = quickGloss ?? entryObj?.gloss ?? (entry === "loading" ? "…" : "—");
  const hasMore = Boolean(entryObj?.example || entryObj?.partOfSpeech);

  return (
    <span
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "bubble-in absolute left-1/2 z-20 w-[min(17rem,78vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left shadow-float",
        flip ? "bottom-full mb-1.5" : "top-full mt-1.5",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="block font-display text-base font-bold text-[#2C2C24]">{word}</span>
        {status && statusLabel && (
          <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#A6A192]">
            {statusLabel}
          </span>
        )}
      </span>

      <span className="mt-0.5 block font-semibold text-[#5D7052]">{gloss}</span>

      {entryObj?.partOfSpeech && (
        <span className="mt-1 block text-[11px] italic text-[#A6A192]">{entryObj.partOfSpeech}</span>
      )}
      {entryObj?.example && (
        <span className="mt-1 block text-sm italic leading-snug text-[#78786C]">“{entryObj.example}”</span>
      )}

      <span className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
        >
          {saved ? (
            <>
              <Check size={13} weight="bold" /> {savedLabel}
            </>
          ) : (
            <>
              <BookmarkSimple size={13} weight="bold" /> {saveLabel}
            </>
          )}
        </button>
        {!hasMore && entry !== "loading" && (
          <button
            type="button"
            onClick={onMore}
            className="text-xs font-bold text-[#A6A192] transition-colors hover:text-[#45403A]"
          >
            {moreLabel}
          </button>
        )}
      </span>
    </span>
  );
}
