"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { theoryTopicLabel, type CefrLevel, type TheoryEntry, type TheoryTopicId } from "@/lib/teaching/theory/types";

// The browsable Theory notebook — same chrome as the Learn feed (ExploreFeed):
// header → search → ONE controls row (a level <select> pinned left + horizontal
// topic chips) → cards.
//   • "All topics" selected: entries grouped under topic headers (a scannable
//     table of contents).
//   • A topic chip selected: just that topic's entries.
//   • Searching: a flat result list across every topic (search is its own lens).
// The level <select> only lists levels that actually have entries.

const LEVEL_ORDER: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function TheoryList({ entries, topics }: { entries: TheoryEntry[]; topics: TheoryTopicId[] }) {
  const [level, setLevel] = useState<CefrLevel | "all">("all");
  const [topic, setTopic] = useState<TheoryTopicId | "all">("all");
  const [query, setQuery] = useState("");

  // Levels that actually have content, in CEFR order — no broken empty options.
  const levels = useMemo(() => {
    const present = new Set(entries.map((e) => e.level));
    return LEVEL_ORDER.filter((l) => present.has(l));
  }, [entries]);

  const q = query.trim().toLowerCase();
  const searching = q.length > 0;

  // Level filter applies to every view.
  const byLevel = useMemo(
    () => entries.filter((e) => (level === "all" ? true : e.level === level)),
    [entries, level],
  );

  // Search is its own lens: it spans all topics (ignores the topic chip).
  const results = useMemo(() => {
    if (!searching) return [];
    return byLevel.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q) ||
        theoryTopicLabel(e.topic).toLowerCase().includes(q),
    );
  }, [byLevel, q, searching]);

  // A single topic selected → just that topic's entries, sorted A1→C2.
  const single = useMemo(() => {
    if (searching || topic === "all") return [];
    return byLevel
      .filter((e) => e.topic === topic)
      .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));
  }, [byLevel, topic, searching]);

  // "All topics" → group by topic (in the given topic order), each group A1→C2.
  const groups = useMemo(() => {
    if (searching || topic !== "all") return [];
    return topics
      .map((t) => ({
        topic: t,
        entries: byLevel
          .filter((e) => e.topic === t)
          .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)),
      }))
      .filter((g) => g.entries.length > 0);
  }, [byLevel, topics, topic, searching]);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Learn · Theory</p>
        <h1 className="font-display text-xl font-bold leading-tight text-[#2C2C24] sm:text-[var(--text-2xl)]">
          Grammar &amp; usage
        </h1>
        <p className="mt-1 text-sm text-[#78786C]">Pick a topic, or search for a specific point.</p>
      </div>

      <div className="relative">
        <MagnifyingGlass
          size={20}
          weight="bold"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A6A192]"
          aria-hidden
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search grammar — present perfect, conditionals…"
          aria-label="Search theory"
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-10 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A6A192] transition-colors hover:text-[#45403A]"
          >
            <X size={16} weight="bold" aria-hidden />
          </button>
        )}
      </div>

      {/* One controls row — level <select> pinned left, topic chips scroll in the
          remaining space (matches the Learn feed). */}
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="theory-level">
          Level
        </label>
        <select
          id="theory-level"
          value={level}
          onChange={(e) => setLevel(e.target.value as CefrLevel | "all")}
          className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
          aria-label="Level"
          title="Filter by CEFR level"
        >
          <option value="all">All levels</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 pb-1">
          <Chip label="All topics" active={topic === "all"} onClick={() => setTopic("all")} />
          {topics.map((t) => (
            <Chip key={t} label={theoryTopicLabel(t)} active={topic === t} onClick={() => setTopic(t)} />
          ))}
        </div>
      </div>

      {searching ? (
        results.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[#78786C]">
              {results.length} result{results.length === 1 ? "" : "s"}
            </p>
            {results.map((e) => (
              <EntryCard key={e.id} entry={e} showTopic />
            ))}
          </div>
        )
      ) : topic !== "all" ? (
        single.length === 0 ? (
          <EmptyState />
        ) : (
          <section className="space-y-3">
            <SectionHeader label={theoryTopicLabel(topic)} count={single.length} />
            {single.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </section>
        )
      ) : groups.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <section key={g.topic} className="space-y-3">
              <SectionHeader label={theoryTopicLabel(g.topic)} count={g.entries.length} />
              <div className="space-y-3">
                {g.entries.map((e) => (
                  <EntryCard key={e.id} entry={e} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionHeader({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#DED8CF] pb-2">
      <h2 className="font-display text-base font-bold text-[#45403A]">{label}</h2>
      <span className="flex-none text-xs font-semibold text-[#A6A192]">{count}</span>
    </div>
  );
}

function EntryCard({ entry, showTopic }: { entry: TheoryEntry; showTopic?: boolean }) {
  return (
    <Link
      href={`/learn/theory/${entry.id}`}
      className="group flex items-center justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-4 shadow-soft transition-colors hover:border-[#5D7052]/50 active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#A6A192]">
          <span className="rounded-full bg-[#5D7052]/12 px-2 py-0.5 text-[#5D7052]">{entry.level}</span>
          {showTopic && theoryTopicLabel(entry.topic)}
        </span>
        <span className="mt-1 block font-display text-lg font-bold leading-tight text-[#2C2C24]">{entry.title}</span>
        <span className="mt-0.5 block line-clamp-2 text-sm leading-snug text-[#78786C]">{entry.summary}</span>
      </span>
      <ArrowRight size={18} weight="bold" className="flex-none text-[#5D7052]" aria-hidden />
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
      <p className="font-display text-xl font-bold text-[#2C2C24]">No matching topics</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">Try a different level, topic, or search term.</p>
    </div>
  );
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
        active
          ? "border-[#5D7052] bg-[#5D7052] text-white"
          : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
      )}
    >
      {label}
    </button>
  );
}
