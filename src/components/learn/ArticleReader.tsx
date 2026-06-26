"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookmarkSimple, ChatCircle, Check, Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { Article, WordStatus } from "@/lib/teaching/stub";

// The article reader opened from a feed card: a leveled news story with tap-to-
// gloss + save (S3 input), ending in a "Talk about this" CTA that hands off to the
// conversation loop (S2). Stub article; the live version pulls real leveled news.

const STATUS_LABEL: Record<WordStatus, string> = { new: "New word", learning: "Learning", known: "Known" };

export function ArticleReader({ article }: { article: Article }) {
  const router = useRouter();
  const [active, setActive] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [imgFailed, setImgFailed] = useState(false);

  const tokenize = (para: string, pi: number) =>
    para.split(/(\s+)/).map((tok, i) => {
      const key = tok.toLowerCase().replace(/[^a-z']/g, "");
      const entry = article.glossary[key];
      if (!entry) return <span key={i}>{tok}</span>;

      const id = `${pi}-${i}`;
      const isSaved = saved.has(key);
      const open = active === id;

      return (
        <span key={i} className="relative inline-block">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActive(open ? null : id);
            }}
            className={cn(
              "reader-word",
              entry.status === "new" && "border-b-2 border-[#C18C5D]/70",
              entry.status === "learning" && "border-b-2 border-dotted border-[#5D7052]/80",
              isSaved && "bg-[#5D7052]/12",
            )}
          >
            {tok}
          </button>
          {open && (
            <span className="bubble-in absolute left-1/2 top-full z-20 mt-1.5 w-44 -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left shadow-float">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-[#A6A192]">
                {STATUS_LABEL[entry.status]}
              </span>
              <span className="block font-display text-base font-bold text-[#2C2C24]">{entry.gloss}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSaved((s) => new Set(s).add(key));
                }}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#5D7052]"
              >
                {isSaved ? (
                  <>
                    <Check size={13} weight="bold" /> Saved
                  </>
                ) : (
                  <>
                    <BookmarkSimple size={13} weight="bold" /> Save word
                  </>
                )}
              </button>
            </span>
          )}
        </span>
      );
    });

  return (
    <div onClick={() => setActive(null)}>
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
          aria-label="Back to feed"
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
            <span>{article.minutes} min read</span>
          </div>

          <h1 className="mt-3 font-display text-[var(--text-3xl)] font-bold leading-[1.1] text-[#2C2C24]">
            {article.title}
          </h1>

          <div className="mt-4 space-y-4 font-display text-[1.12rem] leading-[1.85] text-[#2C2C24]">
            {article.paragraphs.map((p, pi) => (
              <p key={pi} className="m-0">
                {tokenize(p, pi)}
              </p>
            ))}
          </div>

          <p className="mt-4 text-sm text-[#78786C]">Tap any underlined word for a translation.</p>

          <div className="mt-6 rounded-[1.25rem] bg-[#5D7052]/8 p-4 text-center">
            <p className="font-display text-lg font-bold text-[#2C2C24]">Now talk about it</p>
            <p className="mx-auto mt-0.5 max-w-sm text-sm text-[#45403A]">
              Have a short chat about this story to lock in the new words.
            </p>
            <Link href="/learn/session" className="submit-btn mt-3">
              <ChatCircle size={16} weight="fill" aria-hidden /> Talk about this
            </Link>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link href="/learn" className="begin-button">
            Back to feed
          </Link>
        </div>
      </div>
    </div>
  );
}
