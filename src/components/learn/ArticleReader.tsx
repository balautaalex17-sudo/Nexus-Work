"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ChatCircle, Clock } from "@phosphor-icons/react/dist/ssr";
import type { ReadableArticle } from "@/lib/teaching/feedTypes";

// The article reader opened from a feed card: a real, AI-leveled news story at the
// learner's CEFR level, ending in "Talk about this" → the conversation loop. Source
// attribution + a link to the original (we never republish the source text — this
// is an original leveled retelling). Tap-to-gloss + word-saving land in Phase C.

export function ArticleReader({ article }: { article: ReadableArticle }) {
  const router = useRouter();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div>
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
            {article.paragraphs.map((p, i) => (
              <p key={i} className="m-0">
                {p}
              </p>
            ))}
          </div>

          {article.sourceUrl && (
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#5D7052]"
            >
              Read the original at {article.source}
              <ArrowUpRight size={14} weight="bold" aria-hidden />
            </a>
          )}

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
