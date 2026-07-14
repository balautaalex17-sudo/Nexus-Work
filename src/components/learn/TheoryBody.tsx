"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { cn } from "@/lib/utils";
import {
  theoryTopicLabel,
  type CefrLevel,
  type TheoryListItem,
  type TheoryTopicId,
} from "@/lib/teaching/theory/types";
import { normalizeLearnLang, type LearnLangCode } from "@/lib/teaching/language";
import { getTheoryContentAction } from "@/actions/teaching";
import { LanguageSelect } from "./ExploreFeed";

// The Theory notebook BODY — a language switcher (English/Spanish/French, same
// control as Discover/Vocabulary) + search + a topic filter + the grammar
// syllabus as one COLLAPSIBLE ACCORDION PER CEFR LEVEL (A1 → C2). Rendered BOTH
// as the Learn feed's in-page "Theory" tab (so switching is instant, like
// Discover/Vocabulary) AND on the standalone /learn/theory route. Takes
// lightweight list items (no markdown body) so the client bundle stays small; a
// different language's items are fetched on demand via getTheoryContentAction
// (the full entry arrays, including every markdown body, never reach the
// client).
//
// Every level starts COLLAPSED: you see all six level headers (code + name +
// lesson count) at a glance and tap the one you want — one tap to C2, no
// scrolling through the whole syllabus. Search is its own flat lens across
// everything; the topic <select> narrows to one grammar area within the
// accordions. Only levels/topics that actually have entries are shown. English,
// French, and Spanish all have full A1-C2 notebooks.

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function TheoryBody({
  items: initialItems,
  topics: initialTopics,
  lang = "en",
  language,
  onLanguageChange,
}: {
  items: TheoryListItem[];
  topics: TheoryTopicId[];
  // The notebook's CONTENT language — labels the grammar topics in it (a French
  // notebook reads as French). Defaults to English.
  lang?: LearnLangCode;
  // Shared language control (the feed/Vocabulary pattern). When provided, a
  // language <select> is rendered and switching it fetches that language's
  // notebook; persistence + keeping sibling tabs in sync is the caller's job
  // (ExploreFeed's changeLanguage / TheoryList's own handler).
  language?: string;
  onLanguageChange?: (code: string) => void;
}) {
  const t = useTranslations("learn");
  const [items, setItems] = useState(initialItems);
  const [topics, setTopics] = useState(initialTopics);
  const [switching, setSwitching] = useState(false);
  // The language the CURRENT items/topics were resolved for — reactive (drives
  // the topic labels) and mirrored into a ref so the fetch effect below can
  // skip a redundant round trip on mount (where `language` === `lang`) without
  // depending on its own state.
  const [currentLang, setCurrentLang] = useState<LearnLangCode>(lang);
  const loadedLangRef = useRef<LearnLangCode>(lang);

  useEffect(() => {
    if (language === undefined) return;
    const next = normalizeLearnLang(language);
    if (next === loadedLangRef.current) return;
    let cancelled = false;
    setSwitching(true);
    getTheoryContentAction(next).then((res) => {
      if (cancelled) return;
      setItems(res.items);
      setTopics(res.topics);
      loadedLangRef.current = next;
      setCurrentLang(next);
      setSwitching(false);
    });
    return () => {
      cancelled = true;
    };
  }, [language]);
  const levelName: Record<CefrLevel, string> = {
    A1: t("theory.levelBeginner"),
    A2: t("theory.levelElementary"),
    B1: t("theory.levelIntermediate"),
    B2: t("theory.levelUpperIntermediate"),
    C1: t("theory.levelAdvanced"),
    C2: t("theory.levelProficient"),
  };

  const [topic, setTopic] = useState<TheoryTopicId | "all">("all");
  const [query, setQuery] = useState("");
  // Which level accordions are open. All collapsed on load (and reset whenever
  // the notebook language changes, since a new language brings new levels).
  const [openLevels, setOpenLevels] = useState<Set<CefrLevel>>(() => new Set());
  const toggleLevel = (l: CefrLevel) =>
    setOpenLevels((prev) => {
      const next = new Set(prev);
      if (next.has(l)) next.delete(l);
      else next.add(l);
      return next;
    });
  useEffect(() => {
    setOpenLevels(new Set());
  }, [currentLang]);

  // Levels that actually have content, in CEFR order.
  const levels = useMemo(() => {
    const present = new Set(items.map((e) => e.level));
    return LEVELS.filter((l) => present.has(l));
  }, [items]);

  const q = query.trim().toLowerCase();
  const searching = q.length > 0;

  // Topic filter applies to every view.
  const byTopic = useMemo(
    () => items.filter((e) => (topic === "all" ? true : e.topic === topic)),
    [items, topic],
  );

  // Search is its own lens, across all levels (a flat result grid).
  const results = useMemo(() => {
    if (!searching) return [];
    return byTopic
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q) ||
          theoryTopicLabel(e.topic, currentLang).toLowerCase().includes(q),
      )
      .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  }, [byTopic, q, searching, currentLang]);

  // Browse mode: one accordion per level (A1 → C2), each grouped/sorted by topic
  // so related grammar points sit together. Empty levels (after the topic
  // filter) are dropped.
  const groups = useMemo(() => {
    if (searching) return [];
    return levels
      .map((l) => ({
        level: l,
        entries: byTopic
          .filter((e) => e.level === l)
          .sort((a, b) => topics.indexOf(a.topic) - topics.indexOf(b.topic) || a.title.localeCompare(b.title)),
      }))
      .filter((g) => g.entries.length > 0);
  }, [byTopic, levels, topics, searching]);

  return (
    <div className="space-y-5">
      {language !== undefined && onLanguageChange && (
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#6E6A5B]">
            {t("vocab.languageLabel")}
          </span>
          <LanguageSelect language={currentLang} onChange={onLanguageChange} />
        </div>
      )}
      <div data-tour="theory-search" className={cn("relative", switching && "opacity-60")}>
        <HugeiconsIcon icon={Search01Icon}
          size={20} strokeWidth={2}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6E6A5B]"
          aria-hidden
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("theory.searchPlaceholder")}
          aria-label={t("theory.searchAria")}
          className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-10 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#6E6A5B] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("theory.clearSearch")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E6A5B] transition-colors hover:text-[#45403A]"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} aria-hidden />
          </button>
        )}
      </div>

      {/* Topic filter — narrows to one grammar area across every level. Styled
          as the same card family as the level accordions below it. */}
      <div data-tour="theory-topic" className="relative">
        <label className="sr-only" htmlFor="theory-topic">
          {t("theory.grammarArea")}
        </label>
        <select
          id="theory-topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value as TheoryTopicId | "all")}
          className="w-full appearance-none rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-4 text-left text-sm font-semibold text-[#45403A] shadow-soft outline-none transition-colors hover:border-[#5D7052]/50 focus:border-[#5D7052]"
          aria-label={t("theory.grammarArea")}
          title={t("theory.grammarAreaTitle")}
        >
          <option value="all">{t("theory.allTopics")}</option>
          {topics.map((tp) => (
            <option key={tp} value={tp}>
              {theoryTopicLabel(tp, currentLang)}
            </option>
          ))}
        </select>
        <HugeiconsIcon icon={ChevronDownIcon}
          size={16} strokeWidth={2}
          aria-hidden
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5D7052]"
        />
      </div>

      {searching ? (
        results.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[#676256]">{t("theory.results", { count: results.length })}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {results.map((e) => (
                <EntryCard key={e.id} entry={e} lang={currentLang} showLevel />
              ))}
            </div>
          </div>
        )
      ) : groups.length === 0 ? (
        <EmptyState />
      ) : (
        <div data-tour="theory-levels" className="space-y-3">
          {groups.map((g) => {
            const open = openLevels.has(g.level);
            return (
              <section key={g.level}>
                <button
                  type="button"
                  onClick={() => toggleLevel(g.level)}
                  aria-expanded={open}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[1.25rem] border bg-[#FEFEFA] px-4 py-4 text-left shadow-soft transition-colors hover:border-[#5D7052]/50 active:scale-[0.995]",
                    open ? "border-[#5D7052]/50" : "border-[#DED8CF]",
                  )}
                >
                  <span className="flex items-baseline gap-2.5">
                    <span className="font-display text-lg font-bold text-[#2C2C24]">{g.level}</span>
                    <span className="text-sm font-semibold text-[#6E6A5B]">{levelName[g.level]}</span>
                  </span>
                  <span className="flex flex-none items-center gap-3">
                    <span className="text-xs font-semibold text-[#6E6A5B]">{g.entries.length}</span>
                    <HugeiconsIcon icon={ChevronDownIcon}
                      size={16} strokeWidth={2}
                      aria-hidden
                      className={cn("text-[#5D7052] transition-transform", open && "rotate-180")}
                    />
                  </span>
                </button>
                {open && (
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {g.entries.map((e) => (
                      <EntryCard key={e.id} entry={e} lang={currentLang} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EntryCard({
  entry,
  lang,
  showLevel,
}: {
  entry: TheoryListItem;
  lang: LearnLangCode;
  showLevel?: boolean;
}) {
  return (
    <Link
      href={`/learn/theory/${entry.id}`}
      className="group flex items-center justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-4 shadow-soft transition-colors hover:border-[#5D7052]/50 active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6E6A5B]">
          {showLevel && <span className="rounded-full bg-[#5D7052]/12 px-2 py-0.5 text-[#5D7052]">{entry.level}</span>}
          {theoryTopicLabel(entry.topic, lang)}
        </span>
        <span className="mt-1 block font-display text-lg font-bold leading-tight text-[#2C2C24]">{entry.title}</span>
        <span className="mt-0.5 block line-clamp-2 text-sm leading-snug text-[#676256]">{entry.summary}</span>
      </span>
      <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} className="flex-none text-[#5D7052]" aria-hidden />
    </Link>
  );
}

function EmptyState() {
  const t = useTranslations("learn");
  return (
    <div className="rounded-[1.5rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA] px-6 py-12 text-center">
      <p className="font-display text-xl font-bold text-[#2C2C24]">{t("theory.emptyTitle")}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#676256]">{t("theory.emptyBody")}</p>
    </div>
  );
}
