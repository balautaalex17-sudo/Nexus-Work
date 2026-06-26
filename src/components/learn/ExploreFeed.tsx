"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MagnifyingGlass, Plant } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { activeTopic, feed, learnHome, topics } from "@/lib/teaching/stub";
import { NewsCard } from "./NewsCard";
import { VocabularyTab } from "./VocabularyTab";

// The explore surface: type a topic up top, a visual news feed fills in, tap a
// card to read it. A Vocabulary tab holds saved words. Topic search + chips are
// interactive; the preview ships live stories for Space (other topics show a real
// empty state instead of mislabeled content).

export function ExploreFeed() {
  const [tab, setTab] = useState<"discover" | "vocab">("discover");
  const [topic, setTopic] = useState(activeTopic);
  const [query, setQuery] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) setTopic(q);
  };

  const hasFeed = topic.toLowerCase() === "space";

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Learn</p>
          <h1 className="font-display text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
            Read what you love
          </h1>
        </div>
        <span
          className={cn(
            "inline-flex flex-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold",
            learnHome.atRisk
              ? "streak-at-risk border-[#C18C5D]/50 bg-[#C18C5D]/10 text-[#A85448]"
              : "border-[#DED8CF] bg-[#FEFEFA] text-[#2C2C24]",
          )}
          title={learnHome.atRisk ? "Streak at risk — read something today" : `${learnHome.streak}-day streak`}
        >
          <Plant size={16} weight="fill" className="text-[#5D7052]" aria-hidden />
          {learnHome.streak}
        </span>
      </div>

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
          placeholder={`Show me news about ${topic.toLowerCase()}…`}
          aria-label="Search a topic"
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-4 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
        />
      </form>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {topics.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTopic(t);
              setQuery("");
            }}
            aria-pressed={topic === t}
            className={cn(
              "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              topic === t
                ? "border-[#5D7052] bg-[#5D7052] text-white"
                : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex gap-5 border-b border-[#E6DCCD]">
        <TabBtn label="Discover" active={tab === "discover"} onClick={() => setTab("discover")} />
        <TabBtn label="Vocabulary" active={tab === "vocab"} onClick={() => setTab("vocab")} />
      </div>

      {tab === "vocab" ? (
        <VocabularyTab />
      ) : hasFeed ? (
        <div className="grid auto-rows-[150px] grid-flow-row-dense grid-cols-2 gap-3 sm:auto-rows-[180px] md:grid-cols-3">
          {feed.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyTopic
          topic={topic}
          onBrowse={() => {
            setTopic("Space");
            setQuery("");
          }}
        />
      )}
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
      <p className="font-display text-xl font-bold text-[#2C2C24]">Building your {topic} feed…</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">
        This preview has live stories for Space. Your other topics fill in as you read.
      </p>
      <button type="button" onClick={onBrowse} className="submit-btn mt-5">
        Browse Space stories
      </button>
    </div>
  );
}
