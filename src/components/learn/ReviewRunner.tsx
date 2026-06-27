"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle, Sparkle } from "@phosphor-icons/react/dist/ssr";
import type { DueReview } from "@/lib/teaching/feedTypes";
import { getDueReviewsAction, gradeReviewAction } from "@/actions/teaching";
import { WarmRetrieval, type RetrievalCard } from "./WarmRetrieval";

// The real spaced-repetition review surface (U8): loads the learner's due words
// from the Personal Language Graph and runs warm retrieval, grading each card
// back into the SRS. Honest empty state when nothing is due.

export function ReviewRunner() {
  const [items, setItems] = useState<DueReview[] | null>(null);
  const [done, setDone] = useState(false);
  const [reviewed, setReviewed] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getDueReviewsAction().then((res) => {
      if (cancelled) return;
      setItems("error" in res ? [] : res.reviews);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items === null) {
    return <div className="mx-auto mt-10 h-44 max-w-sm animate-pulse rounded-[1.5rem] bg-[#E6DCCD]/60" />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto mt-6 max-w-md rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
          <CheckCircle size={24} weight="fill" aria-hidden />
        </span>
        <p className="mt-3 font-display text-xl font-bold text-[#2C2C24]">Nothing due right now</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">
          You’re all caught up. Read a story and save a few words — they’ll come back here exactly when you’re about to forget them.
        </p>
        <Link href="/learn" className="submit-btn mt-5">
          Back to reading
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto mt-6 max-w-md rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FEFEFA] px-6 py-12 text-center shadow-soft">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
          <Sparkle size={24} weight="fill" aria-hidden />
        </span>
        <p className="mt-3 font-display text-2xl font-bold text-[#2C2C24]">
          {reviewed} {reviewed === 1 ? "word" : "words"} reviewed
        </p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">
          Nicely done. The ones you recalled will come back later; the tricky ones, sooner.
        </p>
        <Link href="/learn" className="submit-btn mt-5">
          Back to reading
        </Link>
      </div>
    );
  }

  const cards: RetrievalCard[] = items.map((r) => ({ lemma: r.lemma, word: r.word, gloss: r.gloss }));
  return (
    <WarmRetrieval
      items={cards}
      onGrade={(lemma, grade) => {
        setReviewed((n) => n + 1);
        void gradeReviewAction({ lemma, grade });
      }}
      onDone={() => setDone(true)}
    />
  );
}
