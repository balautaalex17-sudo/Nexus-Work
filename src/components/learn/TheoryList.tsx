"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { theoryTopicLabel, type CefrLevel, type TheoryEntry, type TheoryTopicId } from "@/lib/teaching/theory/types";
import { LearnSectionTabsDesktop, LearnSectionTabsMobile, type SectionItem } from "./LearnSectionTabs";

// The Theory notebook, organized the way the curriculum is — by CEFR LEVEL
// (A1 → C2), matching the grammar syllabus. Default view: a section per level,
// in order, each listing that level's grammar points. A level chip narrows to
// one level; a topic <select> narrows to one grammar area; search is its own lens
// across everything. Only levels/topics that actually have entries are shown.

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LEVEL_NAME: Record<CefrLevel, string> = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper-intermediate",
  C1: "Advanced",
  C2: "Proficient",
};

// The section nav (shared with the feed). On the Theory route all three are links
// so you can jump straight back to the feed's Discover / Vocabulary tabs.
const SECTION_ITEMS: SectionItem[] = [
  { key: "discover", label: "Discover", href: "/learn" },
  { key: "vocab", label: "Vocabulary", href: "/learn?tab=vocab" },
  { key: "theory", label: "Theory", href: "/learn/theory" },
];

export function TheoryList({ entries, topics }: { entries: TheoryEntry[]; topics: TheoryTopicId[] }) {
  const [level, setLevel] = useState<CefrLevel | "all">("all");
  const [topic, setTopic] = useState<TheoryTopicId | "all">("all");
  const [query, setQuery] = useState("");

  // Levels that actually have content, in CEFR order.
  const levels = useMemo(() => {
    const present = new Set(entries.map((e) => e.level));
    return LEVELS.filter((l) => present.has(l));
  }, [entries]);

  const q = query.trim().toLowerCase();
  const searching = q.length > 0;

  // Topic filter applies to every view.
  const byTopic = useMemo(
    () => entries.filter((e) => (topic === "all" ? true : e.topic === topic)),
    [entries, topic],
  );

  // Search is its own lens, across all levels (ignores the level chip).
  const results = useMemo(() => {
    if (!searching) return [];
    return byTopic
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q) ||
          theoryTopicLabel(e.topic).toLowerCase().includes(q),
      )
      .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  }, [byTopic, q, searching]);

  // Browse mode: a section per level (A1 → C2), each grouped/sorted by topic so
  // related grammar points sit together. Empty levels are dropped.
  const groups = useMemo(() => {
    if (searching) return [];
    return levels
      .filter((l) => level === "all" || l === level)
      .map((l) => ({
        level: l,
        entries: byTopic
          .filter((e) => e.level === l)
          .sort((a, b) => topics.indexOf(a.topic) - topics.indexOf(b.topic) || a.title.localeCompare(b.title)),
      }))
      .filter((g) => g.entries.length > 0);
  }, [byTopic, levels, level, topics, searching]);

  return (
    <div className="space-y-5">
      {/* Header row: title on the left; the section nav sits top-right on desktop
          (a bordered row below the header on phones) so Discover / Vocabulary /
          Theory stay reachable from here. */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Learn · Theory</p>
          <h1 className="font-display text-xl font-bold leading-tight text-[#2C2C24] sm:text-[var(--text-2xl)]">
            Grammar &amp; usage
          </h1>
          <p className="mt-1 text-sm text-[#78786C]">The full grammar syllabus, A1 to C2. Pick a level, or search.</p>
        </div>
        <LearnSectionTabsDesktop active="theory" items={SECTION_ITEMS} />
      </div>

      <LearnSectionTabsMobile active="theory" items={SECTION_ITEMS} />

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

      {/* One controls row — level chips (primary, matches the A1→C2 syllabus) +
          a topic <select> to narrow a grammar area. */}
      <div className="flex items-center gap-2">
        <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 pb-1">
          <Chip label="All levels" active={level === "all"} onClick={() => setLevel("all")} />
          {levels.map((l) => (
            <Chip key={l} label={l} active={level === l} onClick={() => setLevel(l)} />
          ))}
        </div>
        <label className="sr-only" htmlFor="theory-topic">
          Grammar area
        </label>
        <select
          id="theory-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value as TheoryTopicId | "all")}
          className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
          aria-label="Grammar area"
          title="Filter by grammar area"
        >
          <option value="all">All topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {theoryTopicLabel(t)}
            </option>
          ))}
        </select>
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
              <EntryCard key={e.id} entry={e} showLevel />
            ))}
          </div>
        )
      ) : groups.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-8">
          {groups.map((g) => (
            <section key={g.level} className="space-y-3">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#DED8CF] pb-2">
                <h2 className="flex items-baseline gap-2.5 font-display text-lg font-bold text-[#2C2C24]">
                  {g.level}
                  <span className="text-sm font-semibold text-[#A6A192]">{LEVEL_NAME[g.level]}</span>
                </h2>
                <span className="flex-none text-xs font-semibold text-[#A6A192]">{g.entries.length}</span>
              </div>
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

function EntryCard({ entry, showLevel }: { entry: TheoryEntry; showLevel?: boolean }) {
  return (
    <Link
      href={`/learn/theory/${entry.id}`}
      className="group flex items-center justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-4 shadow-soft transition-colors hover:border-[#5D7052]/50 active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#A6A192]">
          {showLevel && <span className="rounded-full bg-[#5D7052]/12 px-2 py-0.5 text-[#5D7052]">{entry.level}</span>}
          {theoryTopicLabel(entry.topic)}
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
