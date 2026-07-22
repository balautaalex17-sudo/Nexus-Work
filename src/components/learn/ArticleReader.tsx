"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import type { ArticleBlock, FeedArticle, ReadableArticle, WordEntry, WordStatus } from "@/lib/teaching/feedTypes";
import {
  getDueReviewsAction,
  glossArticleAction,
  glossWordAction,
  harvestArticleAction,
  recordArticleOpenAction,
  saveWordAction,
  toggleSavedArticleAction,
  wordEntryAction,
} from "@/actions/teaching";
import { articleGlossText, normalizeWord } from "@/lib/teaching/words";
import { emitTourEvent } from "@/components/tours/tourBus";
import { BylineRow } from "@/components/learn/reader/BylineRow";
import { GlossedText, type ActiveWord, type GlossContext } from "@/components/learn/reader/GlossedText";
import { InBriefCard } from "@/components/learn/reader/InBriefCard";
import { TagChips } from "@/components/learn/reader/TagChips";
import { RelatedList } from "@/components/learn/reader/RelatedList";
import { TalkPromoCard } from "@/components/learn/reader/TalkPromoCard";
import { FeedbackShareRow } from "@/components/learn/reader/FeedbackShareRow";
import { PrevNextNav } from "@/components/learn/reader/PrevNextNav";
import { ComprehensionCheck } from "@/components/learn/reader/ComprehensionCheck";
import { StayInformedCard } from "@/components/learn/portal/StayInformedCard";
import { PerfMarker } from "@/components/dev/PerfMarker";
import { BackLink } from "@/components/ui/BackLink";
import { ArticleNarration } from "@/components/learn/ArticleNarration";

// The article reader opened from a feed card: a real, AI-leveled news story at the
// learner's CEFR level. Tap ANY word (headings, bullets, quote included) for an
// instant translation into your native language (pre-glossed in one batched call
// on open; a rare miss fetches on demand), tap again for a fuller entry, and save
// words into your Personal Language Graph. Ends in "Talk about this" → the
// conversation loop. Source attribution + a link to the original (we never
// republish the source text).

export function ArticleReader({
  article,
  articleId,
  related,
  neighbors,
  initialSaved,
  initialGlosses,
}: {
  article: ReadableArticle;
  articleId: string;
  related: FeedArticle[];
  neighbors: { prev: FeedArticle | null; next: FeedArticle | null };
  initialSaved: boolean;
  initialGlosses: Record<string, string>;
}) {
  const t = useTranslations("learn");
  const router = useRouter();
  const [imgFailed, setImgFailed] = useState(false);
  const [saved, setSavedArticle] = useState(initialSaved);
  // This is also the exact string sent to the server preload. Keeping one
  // projection prevents a regenerated database row from translating different
  // words than the article snapshot currently visible in the browser.
  const blocks: ArticleBlock[] =
    article.blocks ?? article.paragraphs.map((text) => ({ t: "p" as const, text }));
  const articleText = articleGlossText(article.paragraphs, article.blocks);

  const statusLabel: Record<WordStatus, string> = {
    new: t("reader.statusNew"),
    learning: t("reader.statusLearning"),
    known: t("reader.statusKnown"),
  };

  // Durable cached glosses arrive with the page. The client action only tops up
  // a genuinely incomplete cache and loads learner-specific saved statuses.
  const [glosses, setGlosses] = useState<Record<string, string>>(initialGlosses);
  const [glossesLoading, setGlossesLoading] = useState(true);
  const [wordSaved, setWordSaved] = useState<Record<string, WordStatus>>({});
  const [dueWords, setDueWords] = useState<Record<string, boolean>>({});
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [active, setActive] = useState<ActiveWord | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  // On-demand fuller entries, keyed by word ("loading" while in flight).
  const [entries, setEntries] = useState<Record<string, WordEntry | "loading" | null>>({});
  const detailRequestsRef = useRef(new Set<string>());
  const [quickGlossState, setQuickGlossState] = useState<Record<string, "loading" | "failed">>({});
  const quickGlossRequestsRef = useRef(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    // Translation owns its own response path. Vocabulary lemmatization and due
    // reviews are useful, but neither is allowed to hold the quick glosses back.
    void glossArticleAction({ articleId, articleText })
      .then((res) => {
        if (cancelled) return;
        if (res.stale) {
          cancelled = true;
          router.refresh();
          return;
        }
        setGlosses((current) => ({ ...current, ...res.glosses }));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setGlossesLoading(false);
      });

    void harvestArticleAction({ articleId, articleText })
      .then((res) => {
        if (cancelled || "error" in res) return;
        // Passive-exposure ("new") words are harvested silently in the background for
        // spaced-repetition scheduling, but were never explicitly saved by the learner
        // — never show them as saved in the reader.
        setWordSaved(Object.fromEntries(Object.entries(res.saved).filter(([, s]) => s !== "new")));
      })
      .catch(() => undefined);

    void getDueReviewsAction(article.language)
      .then((dueRes) => {
        if (cancelled) return;
        if (!("error" in dueRes)) {
          const dueSet: Record<string, boolean> = {};
          for (const r of dueRes.reviews) {
            dueSet[normalizeWord(r.lemma)] = true;
            dueSet[normalizeWord(r.word)] = true;
          }
          setDueWords(dueSet);
        }
      })
      .catch(() => undefined);
    // The "Most read" counter fires from the client mount so a Link prefetch
    // never counts as a real read.
    void recordArticleOpenAction(articleId);
    return () => {
      cancelled = true;
    };
  }, [article.language, articleId, articleText, router]);

  const requestQuickGloss = useCallback(
    (word: string) => {
      if (glosses[word] || quickGlossRequestsRef.current.has(word)) return;
      quickGlossRequestsRef.current.add(word);
      setQuickGlossState((current) => ({ ...current, [word]: "loading" }));
      void glossWordAction({ articleId, word })
        .then(({ gloss }) => {
          if (gloss) {
            setGlosses((current) => ({ ...current, [word]: gloss }));
            setQuickGlossState((current) => {
              const next = { ...current };
              delete next[word];
              return next;
            });
          } else {
            setQuickGlossState((current) => ({ ...current, [word]: "failed" }));
          }
        })
        .catch(() => setQuickGlossState((current) => ({ ...current, [word]: "failed" })))
        .finally(() => quickGlossRequestsRef.current.delete(word));
    },
    [articleId, glosses],
  );

  // Initial article words arrive from the batch preload. Only a genuine miss
  // starts this one-word fallback, and only after the batch has had first chance.
  useEffect(() => {
    if (!active || glossesLoading || glosses[active.word] || quickGlossState[active.word]) return;
    requestQuickGloss(active.word);
  }, [active, glosses, glossesLoading, quickGlossState, requestQuickGloss]);

  // Contextual grammar is demand-driven. A single-flight set closes the small
  // gap before React commits "loading", so rapid accordion toggles still issue
  // at most one request for an occurrence.
  const requestDetails = useCallback(
    (id: string, word: string, sentence: string) => {
      const current = entries[id];
      if (current === "loading" || (current !== null && typeof current === "object")) return;
      if (detailRequestsRef.current.has(id)) return;
      detailRequestsRef.current.add(id);
      setEntries((prev) => ({ ...prev, [id]: "loading" }));
      void wordEntryAction({ word, sentence, sourceLang: article.language, articleId })
        .then((res) => {
          setEntries((prev) => ({ ...prev, [id]: "error" in res ? null : res.entry }));
        })
        .finally(() => detailRequestsRef.current.delete(id));
    },
    [article.language, articleId, entries],
  );

  const openWord = useCallback(
    (id: string, word: string, sentence: string) => {
      if (active?.id === id) {
        setActive(null);
        return;
      }
      setActive({ id, word, sentence });
      emitTourEvent("learn:glossOpened");
    },
    [active],
  );

  const saveWord = useCallback(
    (id: string, word: string, sentence: string) => {
      const entry = entries[id];
      const gloss = (typeof entry === "object" && entry ? entry.gloss : null) ?? glosses[word] ?? "";
      setSaveNotice(null);
      setSavingId(id);
      void saveWordAction({
        word,
        gloss: gloss || null,
        grammar: typeof entry === "object" && entry ? entry.grammar : undefined,
        context: sentence,
        articleId,
      })
        .then((res) => {
          if ("error" in res) {
            if (res.limitReached) setSaveNotice(t("reader.limitReached"));
            return;
          }
          if (res.confirmed) {
            setWordSaved((prev) => ({ ...prev, [word]: "learning" }));
          } else {
            setSaveNotice(t("reader.tapAgainToSave"));
          }
        })
        .finally(() => setSavingId((current) => (current === id ? null : current)));
    },
    [glosses, entries, articleId, t],
  );

  const toggleArticleSave = useCallback(() => {
    setSavedArticle((prev) => !prev);
    void toggleSavedArticleAction({
      id: articleId,
      title: article.title,
      source: article.source,
      image: article.image,
      topic: article.topic,
    });
  }, [articleId, article.title, article.source, article.image, article.topic]);

  const glossCtx: GlossContext = {
    glosses,
    glossesLoading,
    quickGlossState,
    saved: wordSaved,
    due: dueWords,
    active,
    entries,
    savingId,
    statusLabel,
    notSavedLabel: t("wordDetails.notSaved"),
    openWord,
    closeWord: () => setActive(null),
    onRetryTranslation: requestQuickGloss,
    onRequestDetails: requestDetails,
    onSave: saveWord,
    onRetry: requestDetails,
  };

  return (
    <div onClick={() => setActive(null)}>
      {process.env.NODE_ENV !== "production" && (
        <PerfMarker label="open article" category="article" />
      )}
      <BackLink href="/learn">
        {t("reader.backToFeedLink")}
      </BackLink>

      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="max-w-[720px]">
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#5D7052]/12 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#5D7052]">
              {article.topic}
            </span>
            <span className="rounded-full border border-[#DED8CF] bg-[#fdfcf8] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#45403A]">
              {article.level}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold leading-[1.1] text-[#2C2C24] sm:text-[var(--text-3xl)]">
            {article.title}
          </h1>

          <BylineRow
            source={article.source}
            publishedAt={article.publishedAt}
            minutes={article.minutes}
            saved={saved}
            onToggleSave={toggleArticleSave}
          />

          <ArticleNarration articleId={articleId} />

          {article.image && !imgFailed && (
            <div className="mt-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.image}
                alt=""
                aria-hidden
                onError={() => setImgFailed(true)}
                className="aspect-[16/9] w-full rounded-[1.5rem] object-cover ring-1 ring-inset ring-black/[0.06]"
              />
              <p className="mt-1.5 text-xs text-[#6E6A5B]">{t("reader.imageCredit", { source: article.source })}</p>
            </div>
          )}

          {saveNotice && (
            <p className="mb-4 rounded-full border border-[#8F5E35]/40 bg-[#8F5E35]/[0.08] px-4 py-2 text-center text-sm font-semibold text-[#8a6540]">
              {saveNotice}
            </p>
          )}

          <div className="mt-5" data-tour="learn-article">
            {blocks.map((block, bi) => (
              <ArticleBlockView key={bi} block={block} blockIndex={bi} isFirst={bi === 0} ctx={glossCtx} />
            ))}
          </div>

          <p className="mt-4 text-sm text-[#676256]">{t("reader.tapHint")}</p>

          <ComprehensionCheck questions={article.questions} />

          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#5D7052]"
            >
              {t("reader.readOriginal", { source: article.source })}
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={2} aria-hidden />
            </a>
          )}

          <div className="mt-6">
            <FeedbackShareRow articleId={articleId} sourceUrl={article.sourceUrl} title={article.title} />
          </div>

          {/* Mobile: sidebar cards flow here, after the body, in mock order. */}
          <div className="mt-6 space-y-4 lg:hidden">
            <RelatedList topic={article.topic} articles={related} />
            <InBriefCard keyPoints={article.keyPoints} />
            <TagChips tags={article.tags} />
            <TalkPromoCard articleId={articleId} tourAnchor />
          </div>

          <div className="mt-6">
            <PrevNextNav prev={neighbors.prev} next={neighbors.next} />
          </div>

          <div className="mt-5 text-center">
            <Link href="/learn" className="begin-button">
              <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
              {t("reader.backToFeedLink")}
            </Link>
          </div>
        </div>

        <aside className="mt-6 hidden space-y-4 lg:mt-0 lg:block">
          <RelatedList topic={article.topic} articles={related} />
          <InBriefCard keyPoints={article.keyPoints} />
          <TagChips tags={article.tags} />
          <StayInformedCard />
          <TalkPromoCard articleId={articleId} tourAnchor />
        </aside>
      </div>
    </div>
  );
}

function ArticleBlockView({
  block,
  blockIndex,
  isFirst,
  ctx,
}: {
  block: ArticleBlock;
  blockIndex: number;
  isFirst: boolean;
  ctx: GlossContext;
}) {
  const pathKey = `b${blockIndex}`;

  if (block.t === "h2") {
    return (
      <h2 className="mb-1 mt-7 font-display text-xl font-bold text-[#2C2C24] sm:text-2xl">
        <GlossedText text={block.text} pathKey={pathKey} ctx={ctx} />
      </h2>
    );
  }

  if (block.t === "ul") {
    return (
      <ul className="my-2 space-y-2">
        {block.items.map((item, ii) => (
          <li key={ii} className="flex items-start gap-2.5">
            <span className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#5D7052]" aria-hidden />
            <span className="font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]">
              <GlossedText text={item} pathKey={`${pathKey}.${ii}`} ctx={ctx} />
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (block.t === "quote") {
    return (
      <div className="my-5 rounded-[1.25rem] bg-[#5D7052]/8 p-5">
        <span aria-hidden className="block font-display text-4xl leading-none text-[#5D7052]/40">
          “
        </span>
        <p className="-mt-3 font-display text-lg italic leading-relaxed text-[#2C2C24]">
          <GlossedText text={block.text} pathKey={pathKey} ctx={ctx} />
        </p>
        {block.by && <p className="mt-2 text-sm text-[#676256]">— {block.by}</p>}
      </div>
    );
  }

  // Paragraph — the first block in the article renders as the lede.
  return (
    <p
      className={
        isFirst
          ? "m-0 font-display text-[1.2rem] leading-[1.9] text-[#45403A]"
          : "m-0 mt-4 font-display text-[1.12rem] leading-[1.9] text-[#2C2C24]"
      }
    >
      <GlossedText text={block.text} pathKey={pathKey} ctx={ctx} />
    </p>
  );
}
