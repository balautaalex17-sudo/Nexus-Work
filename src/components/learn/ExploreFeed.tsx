"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MagnifyingGlass, Plant } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { activeTopic, topics } from "@/lib/teaching/stub";
import type { FeedArticle } from "@/lib/teaching/feedTypes";
import { getFeedAction, getForYouFeedAction } from "@/actions/teaching";
import { NewsCard } from "./NewsCard";
import { VocabularyTab } from "./VocabularyTab";
import { PushOptIn } from "./PushOptIn";

// streak/atRisk come from the real teaching_engagement row (fetched by the page).

// The explore surface: type a topic, a feed of real AI-leveled news fills in, tap
// a card to read it. A Vocabulary tab holds saved words. The feed is fetched per
// topic (getFeedAction levels to the learner's CEFR + caches), with a skeleton
// while loading and a real empty state when a topic has no fresh stories.

export function ExploreFeed({
  streak = 0,
  atRisk = false,
  initialTopic,
}: {
  streak?: number;
  atRisk?: boolean;
  initialTopic?: string;
}) {
  const [tab, setTab] = useState<"discover" | "vocab">("discover");
  // "foryou" = the coherence-anchored blend (default); "topic" = an explicit
  // search or chip tap on a single subject.
  const [mode, setMode] = useState<"foryou" | "topic">("foryou");
  const [topic, setTopic] = useState(initialTopic || activeTopic);
  const [query, setQuery] = useState("");
  const [feed, setFeed] = useState<FeedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  // Slide the sticky search away in sync with the top nav on scroll-down (phone).
  const hidden = useHideOnScroll();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const load = mode === "foryou" ? getForYouFeedAction() : getFeedAction(topic);
    load.then((res) => {
      if (cancelled) return;
      setFeed("feed" in res ? res.feed : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, topic]);

  const openForYou = () => {
    setQuery("");
    setMode("foryou");
  };
  const openTopic = (t: string) => {
    setTopic(t);
    setQuery("");
    setMode("topic");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) openTopic(q);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Learn</p>
          <h1 className="font-display text-xl sm:text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
            Read what you love
          </h1>
        </div>
        <span
          className={cn(
            "inline-flex flex-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold",
            atRisk
              ? "streak-at-risk border-[#C18C5D]/50 bg-[#C18C5D]/10 text-[#A85448]"
              : "border-[#DED8CF] bg-[#FEFEFA] text-[#2C2C24]",
          )}
          title={atRisk ? "Streak at risk — read something today" : `${streak}-day streak`}
        >
          <Plant size={16} weight="fill" className="text-[#5D7052]" aria-hidden />
          {streak}
        </span>
      </div>

      {/* Sticky on mobile so search stays reachable while scrolling; the
          backdrop blur keeps cream cards from showing through. Offset clears the
          floating NavPill (sticky top-4). Static on desktop. */}
      <div
        className={cn(
          "sticky top-[calc(env(safe-area-inset-top)+4.25rem)] z-20 -mx-4 bg-[#fdfcf8]/85 px-4 py-2 backdrop-blur-md transition-transform duration-300 ease-out sm:static sm:mx-0 sm:translate-y-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none",
          hidden && "max-md:-translate-y-[250%]",
        )}
      >
        <form onSubmit={submit} className="relative">
          <MagnifyingGlass
            size={20}
            weight="bold"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A6A192]"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any topic — electric cars, climate, K-pop…"
            aria-label="Search a topic"
            className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-4 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
          />
        </form>
      </div>

      <div
        className={cn(
          "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 transition-opacity",
          loading && "pointer-events-none opacity-60",
        )}
      >
        <button
          type="button"
          onClick={openForYou}
          aria-pressed={mode === "foryou"}
          className={cn(
            "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
            mode === "foryou"
              ? "border-[#5D7052] bg-[#5D7052] text-white"
              : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
          )}
        >
          For you
        </button>
        {topics.map((t) => {
          const selected = mode === "topic" && topic === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => openTopic(t)}
              aria-pressed={selected}
              className={cn(
                "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                selected
                  ? "border-[#5D7052] bg-[#5D7052] text-white"
                  : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
              )}
            >
              {t}
            </button>
          );
        })}
      </div>

      <div className="flex gap-5 border-b border-[#E6DCCD]">
        <TabBtn label="Discover" active={tab === "discover"} onClick={() => setTab("discover")} />
        <TabBtn label="Vocabulary" active={tab === "vocab"} onClick={() => setTab("vocab")} />
      </div>

      {tab === "vocab" ? (
        <VocabularyTab />
      ) : (
        <div className="space-y-4">
          <PushOptIn />
          {!loading && feed.length > 0 && (
            <p className="reveal text-sm font-semibold text-[#78786C]">
              {mode === "foryou" ? (
                <span className="text-[#2C2C24]">For you</span>
              ) : (
                <>
                  Latest on <span className="text-[#2C2C24]">“{topic}”</span>
                  <span className="text-[#A6A192]"> · {feed[0].level} level</span>
                </>
              )}
            </p>
          )}
          {loading ? (
            <FeedSkeleton />
          ) : feed.length === 0 ? (
            <EmptyTopic topic={mode === "foryou" ? "your topics" : topic} onBrowse={() => openTopic("Space")} />
          ) : (
            <div className="-mx-4 sm:mx-0">
              <div className="space-y-3 px-3 sm:space-y-4 sm:px-0">
                {feed.map((item, i) => (
                  // Discover-style rhythm: featured (large) cards punctuate the feed
                  // (the lead + every 4th), but only when the story has a photo
                  // (~half the keyless feed is photoless → a giant gradient hero
                  // reads broken, so those stay standard).
                  <NewsCard key={item.id} item={item} hero={i % 4 === 0 && Boolean(item.image)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="-mx-4 sm:mx-0">
      <div className="space-y-3 px-3 sm:space-y-4 sm:px-0">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-[1.25rem] border-0 bg-[#FEFEFA] shadow-soft sm:border sm:border-[#DED8CF]"
          >
            <div className="aspect-[16/10] w-full animate-pulse bg-[#EDE8E1]" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-[#E6DCCD]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-[#E6DCCD]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative -mb-px border-b-2 pb-2.5 text-sm font-bold transition-colors",
        active ? "border-[#5D7052] text-[#2C2C24]" : "border-transparent text-[#A6A192] hover:text-[#45403A]",
      )}
    >
      {label}
    </button>
  );
}

function EmptyTopic({ topic, onBrowse }: { topic: string; onBrowse: () => void }) {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
      <p className="font-display text-xl font-bold text-[#2C2C24]">No fresh stories for “{topic}” right now</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">
        Try a different topic, or check back later — the feed updates through the day.
      </p>
      <button type="button" onClick={onBrowse} className="submit-btn mt-5">
        Browse Space stories
      </button>
    </div>
  );
}
