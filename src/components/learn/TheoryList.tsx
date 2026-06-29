"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { theoryTopicLabel, type CefrLevel, type TheoryEntry, type TheoryTopicId } from "@/lib/teaching/theory/types";

// The browsable Theory list: filter by CEFR level + topic chips + text search.
// Pure client-side filtering over the entries passed by the server route. A real
// empty state when nothing matches.

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function TheoryList({ entries, topics }: { entries: TheoryEntry[]; topics: TheoryTopicId[] }) {
  const [level, setLevel] = useState<CefrLevel | "all">("all");
  const [topic, setTopic] = useState<TheoryTopicId | "all">("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (level !== "all" && e.level !== level) return false;
      if (topic !== "all" && e.topic !== topic) return false;
      if (q && !(e.title.toLowerCase().includes(q) || e.summary.toLowerCase().includes(q) || e.topic.includes(q)))
        return false;
      return true;
    });
  }, [entries, level, topic, query]);

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Learn · Theory</p>
        <h1 className="font-display text-xl font-bold leading-tight text-[#2C2C24] sm:text-[var(--text-2xl)]">
          Grammar &amp; usage
        </h1>
        <p className="mt-1 text-sm text-[#78786C]">Clear, leveled explanations with examples. Browse by level or topic.</p>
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
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3 pl-12 pr-10 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A6A192] hover:text-[#45403A]"
          >
            <X size={16} weight="bold" aria-hidden />
          </button>
        )}
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip label="All levels" active={level === "all"} onClick={() => setLevel("all")} />
        {LEVELS.map((l) => (
          <Chip key={l} label={l} active={level === l} onClick={() => setLevel(l)} />
        ))}
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Chip label="All topics" active={topic === "all"} onClick={() => setTopic("all")} />
        {topics.map((t) => (
          <Chip key={t} label={theoryTopicLabel(t)} active={topic === t} onClick={() => setTopic(t)} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
          <p className="font-display text-xl font-bold text-[#2C2C24]">No matching topics</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#78786C]">Try a different level, topic, or search term.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => (
            <Link
              key={e.id}
              href={`/learn/theory/${e.id}`}
              className="group flex items-center justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-4 shadow-soft transition-colors hover:border-[#5D7052]/50 active:scale-[0.99]"
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#A6A192]">
                  <span className="rounded-full bg-[#5D7052]/12 px-2 py-0.5 text-[#5D7052]">{e.level}</span>
                  {theoryTopicLabel(e.topic)}
                </span>
                <span className="mt-1 block font-display text-lg font-bold leading-tight text-[#2C2C24]">{e.title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-[#78786C]">{e.summary}</span>
              </span>
              <ArrowRight size={18} weight="bold" className="flex-none text-[#5D7052]" aria-hidden />
            </Link>
          ))}
        </div>
      )}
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
