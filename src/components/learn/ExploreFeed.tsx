"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowClockwise, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { activeTopic, topics } from "@/lib/teaching/stub";
import type { FeedArticle } from "@/lib/teaching/feedTypes";
import {
  getFeedAction,
  getForYouFeedAction,
  setLearnLanguageAction,
  setLearnLevelAction,
} from "@/actions/teaching";
import { LEARN_LANGUAGES, normalizeLearnLang } from "@/lib/teaching/language";
import type { TheoryListItem, TheoryTopicId } from "@/lib/teaching/theory/types";
import { NewsCard } from "./NewsCard";
import { VocabularyTab } from "./VocabularyTab";
import { TheoryBody } from "./TheoryBody";
import { LearnSectionTabs, type SectionItem } from "./LearnSectionTabs";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const DEFAULT_LEVEL = "B1";
const NUDGE_KEY = "learn-nudge-dismissed";

function normalizeLevel(v: string | undefined): string {
  return v && (LEVELS as readonly string[]).includes(v) ? v : DEFAULT_LEVEL;
}

// The explore surface: land straight here (no onboarding gate), type a topic, a
// feed of real AI-leveled news fills in, tap a card to read it. A CEFR level
// control re-levels the feed (persisted); a Vocabulary tab holds saved words. The
// feed is fetched per topic (getFeedAction levels to the chosen CEFR + caches),
// with a skeleton while loading and a real empty state when there are no stories.
//
// Layout: a top toolbar (section tabs beside the header, then search, then a
// horizontal topics bar with the level + refresh controls) sits above the feed.
// The feed itself lives in a dark warm-ink "media well" (editorial-portal look):
// the first photo story becomes a big featured hero, the next few a quick-scan
// rail beside it (lg+) or under it (phones), and the rest a cream card grid.
// The mobile single-column stack is preserved — all multi-column rules are
// lg:/md:-gated.

export function ExploreFeed({
  initialTopic,
  initialLevel,
  initialTab,
  initialLanguage,
  theoryItems,
  theoryTopics,
}: {
  initialTopic?: string;
  initialLevel?: string;
  // Deep-link to a specific section (/learn?tab=vocab, /learn?tab=theory).
  initialTab?: "discover" | "vocab" | "theory";
  // The CONTENT language the feed is in (en/es/fr) — seeded from the profile /
  // target exam; the language control changes + persists it.
  initialLanguage?: string;
  // The Theory notebook list (light items, no markdown body) — rendered in-page
  // as the "Theory" tab so switching to it is instant, like Discover/Vocabulary.
  theoryItems: TheoryListItem[];
  theoryTopics: TheoryTopicId[];
}) {
  const t = useTranslations("learn");
  const [tab, setTab] = useState<"discover" | "vocab" | "theory">(initialTab ?? "discover");
  // "foryou" = the coherence-anchored blend (default); "topic" = an explicit
  // search or chip tap on a single subject.
  const [mode, setMode] = useState<"foryou" | "topic">("foryou");
  const [topic, setTopic] = useState(initialTopic || activeTopic);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState(normalizeLevel(initialLevel));
  const [language, setLanguage] = useState(normalizeLearnLang(initialLanguage));
  const [feed, setFeed] = useState<FeedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [nudgeOpen, setNudgeOpen] = useState(false);
  // Refresh: re-fetch fresher news (force-skips the cache) while keeping the
  // current cards visible; a 3s cooldown stops rapid taps from re-spending calls.
  const [refreshing, setRefreshing] = useState(false);
  const [cooling, setCooling] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  // Slide the sticky search away in sync with the top nav on scroll-down (phone).
  const hidden = useHideOnScroll();

  // First-load nudge (replaces what the onboarding gate used to force): invite a
  // new learner to set a level / pick a topic. Shown once, dismissal persisted.
  useEffect(() => {
    try {
      if (!localStorage.getItem(NUDGE_KEY)) setNudgeOpen(true);
    } catch {
      /* localStorage unavailable — skip the nudge */
    }
  }, []);
  const dismissNudge = () => {
    setNudgeOpen(false);
    try {
      localStorage.setItem(NUDGE_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setRefreshNote(null);
    const load =
      mode === "foryou" ? getForYouFeedAction(level, language) : getFeedAction(topic, level, language);
    load.then((res) => {
      if (cancelled) return;
      setFeed("feed" in res ? res.feed : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, topic, level, language]);

  // Force a fresher set, excluding what's already shown so the feed visibly
  // varies. Keeps current cards on screen; degrades softly when nothing is newer.
  const refresh = () => {
    if (refreshing || cooling) return;
    setRefreshing(true);
    setRefreshNote(null);
    setCooling(true);
    setTimeout(() => setCooling(false), 3000);
    const excludeIds = feed.map((f) => f.id).slice(0, 20);
    const opts = { force: true, excludeIds };
    const load =
      mode === "foryou"
        ? getForYouFeedAction(level, language, opts)
        : getFeedAction(topic, level, language, opts);
    load.then((res) => {
      const next = "feed" in res ? res.feed : [];
      if (next.length > 0) setFeed(next);
      else setRefreshNote(t("feed.noNewerStories"));
      setRefreshing(false);
    });
  };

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
  // Re-level immediately (the new level is passed to the fetch) + persist it.
  const changeLevel = (lvl: string) => {
    setLevel(lvl);
    void setLearnLevelAction(lvl);
  };
  // Switch the content language (the feed re-fetches in it) + persist the choice.
  const changeLanguage = (code: string) => {
    setLanguage(normalizeLearnLang(code));
    void setLearnLanguageAction(code);
  };

  // The shared section nav. All three are in-page toggles here (no navigation) so
  // switching — including to Theory — is instant. Theory renders the shared
  // TheoryBody below. The standalone /learn/theory route (deep links, back from an
  // entry) renders the same nav as links + the same TheoryBody.
  const sectionItems: SectionItem[] = [
    { key: "discover", label: t("feed.tabDiscover"), onClick: () => setTab("discover") },
    { key: "vocab", label: t("feed.tabVocabulary"), onClick: () => setTab("vocab") },
    { key: "theory", label: t("feed.tabTheory"), onClick: () => setTab("theory") },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">{t("feed.eyebrow")}</p>
        <h1 className="font-display text-xl sm:text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
          {t("feed.heading")}
        </h1>
      </div>

      {/* Section nav — a left-aligned segmented control, shared with the Theory
          route so it's consistent and never disappears when you move between them. */}
      <LearnSectionTabs active={tab} items={sectionItems} />

      {/* News controls (search + topics + level/refresh/language) — only on the
          news tabs. The Theory tab renders its own search + level/topic controls
          inside TheoryBody, so these are hidden when it's active. */}
      {tab !== "theory" && (
        <>
      {/* Sticky on mobile so search stays reachable while scrolling; the
          backdrop blur keeps cream cards from showing through. Offset clears the
          floating NavPill (sticky top-4). Static on desktop. */}
      <div
        className={cn(
          "sticky top-[calc(env(safe-area-inset-top)+4.25rem)] z-20 -mx-4 bg-[#fdfcf8]/85 px-4 py-2 backdrop-blur-md transition-transform duration-300 ease-out sm:static sm:mx-0 sm:translate-y-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none",
          hidden && "max-md:-translate-y-[250%]",
        )}
      >
        <form onSubmit={submit} className="flex gap-2">
          <div className="relative flex-1">
            <MagnifyingGlass
              size={20}
              weight="bold"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A6A192]"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("feed.searchPlaceholder")}
              aria-label={t("feed.searchAriaLabel")}
              className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-10 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#A6A192] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("feed.clearSearch")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#A6A192] transition-colors hover:text-[#45403A]"
              >
                <X size={16} weight="bold" aria-hidden />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="flex-none rounded-full bg-[#5D7052] px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#4A5A41] active:scale-[0.98]"
          >
            {t("feed.searchButton")}
          </button>
        </form>
      </div>

      {nudgeOpen && (
        <div className="flex items-start justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-3 shadow-soft">
          <p className="text-sm text-[#45403A]">
            {t.rich("feed.nudge", {
              b: (chunks) => <span className="font-bold text-[#2C2C24]">{chunks}</span>,
            })}
          </p>
          <button
            type="button"
            onClick={dismissNudge}
            aria-label={t("feed.dismiss")}
            className="flex-none rounded-full p-1 text-[#A6A192] transition-colors hover:text-[#45403A]"
          >
            <X size={16} weight="bold" aria-hidden />
          </button>
        </div>
      )}

      {/* MOBILE topics + controls (lg:hidden): language + level select + refresh
          pinned left, then the horizontal topic chips. */}
      <div className="flex items-center gap-2 lg:hidden">
        <LanguageSelect language={language} onChange={changeLanguage} />
        <LevelSelect level={level} onChange={changeLevel} />
        <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
        <TopicChips
          className="flex-1"
          loading={loading}
          mode={mode}
          topic={topic}
          onForYou={openForYou}
          onTopic={openTopic}
        />
      </div>

      {/* DESKTOP topics bar (hidden lg:flex): the horizontal topic chips fill the
          row, with the level + refresh controls at the right end. */}
      <div className="hidden items-center gap-3 lg:flex">
        <TopicChips
          className="flex-1"
          loading={loading}
          mode={mode}
          topic={topic}
          onForYou={openForYou}
          onTopic={openTopic}
        />
        <div className="flex flex-none items-center gap-2">
          <LanguageSelect language={language} onChange={changeLanguage} />
          <LevelSelect level={level} onChange={changeLevel} />
          <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
        </div>
      </div>
        </>
      )}

      {tab === "vocab" ? (
        <VocabularyTab />
      ) : tab === "theory" ? (
        // The notebook shows the CONTENT language's grammar (seeded server-side to
        // match the initial language); topic labels use the same language.
        <TheoryBody items={theoryItems} topics={theoryTopics} lang={normalizeLearnLang(initialLanguage)} />
      ) : (
        // The media well: the whole feed sits on a deep warm-ink panel — full-
        // bleed on phones (-mx-4 exactly cancels the Section's px-4), a rounded
        // editorial block on sm+. Cream cards pop against it; the hero card is
        // ink-on-ink with a cream headline. Chrome above stays on the page cream.
        // No .reveal on this wrapper: it rests at opacity 0, and wrapping the
        // page's main content in it is the documented blank-page failure mode.
        <div className="-mx-4 space-y-4 bg-[#24211B] px-4 py-5 sm:mx-0 sm:rounded-[2rem] sm:px-5 sm:py-6 sm:shadow-[0_28px_60px_-34px_rgba(44,44,36,0.55)] lg:px-6">
          {!loading && feed.length > 0 && (
            <p className="text-sm font-semibold text-[#A8A395]">
              <FeedInfo mode={mode} topic={topic} level={feed[0].level} />
              {refreshNote && <span className="text-[#99938A]"> · {refreshNote}</span>}
            </p>
          )}
          {loading ? (
            <FeedSkeleton />
          ) : feed.length === 0 ? (
            <EmptyTopic
              topic={mode === "foryou" ? t("feed.yourTopics") : topic}
              onBrowse={() => openTopic("Space")}
            />
          ) : (
            <FeedGrid feed={feed} />
          )}
        </div>
      )}
    </div>
  );
}

// The editorial layout inside the well: the first photo-bearing story becomes
// the featured hero (2 columns wide on lg+, image flexing to match the rail's
// height), the next four become the quick-scan rail beside it (a stacked list
// under it on phones), and the rest fill the cream card grid under a "More
// stories" break. A photoless feed (no hero candidate) falls back to the plain
// grid — a giant gradient hero would read broken.
function FeedGrid({ feed }: { feed: FeedArticle[] }) {
  const t = useTranslations("learn");
  const heroIdx = feed.findIndex((f) => Boolean(f.image));
  const hero = heroIdx >= 0 ? feed[heroIdx] : null;
  const rest = hero ? feed.filter((_, i) => i !== heroIdx) : feed;
  const rail = hero ? rest.slice(0, 4) : [];
  const gridItems = hero ? rest.slice(4) : rest;

  return (
    <div className="space-y-4">
      {hero && (
        <div className="space-y-3 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
          <div className="lg:col-span-2">
            <NewsCard item={hero} variant="hero" />
          </div>
          {rail.length > 0 && (
            <div className="flex flex-col gap-3">
              {rail.map((item) => (
                <NewsCard key={item.id} item={item} variant="compact" />
              ))}
            </div>
          )}
        </div>
      )}
      {gridItems.length > 0 && (
        <div className="space-y-3">
          {hero && (
            <p className="pt-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#99938A]">
              {t("feed.moreStories")}
            </p>
          )}
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
            {gridItems.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// The feed label text ("For you" / "Latest on …") — the well's header line, so
// its strong spans are cream against the dark panel.
function FeedInfo({ mode, topic, level }: { mode: "foryou" | "topic"; topic: string; level: string }) {
  const t = useTranslations("learn");
  if (mode === "foryou") return <span className="text-[#F5F1E6]">{t("feed.forYou")}</span>;
  return (
    <>
      {t.rich("feed.latestOn", {
        topic,
        strong: (chunks) => <span className="text-[#F5F1E6]">{chunks}</span>,
      })}
      <span className="text-[#99938A]"> · {t("feed.levelSuffix", { level })}</span>
    </>
  );
}

function LevelSelect({ level, onChange }: { level: string; onChange: (l: string) => void }) {
  const t = useTranslations("learn");
  return (
    <select
      value={level}
      onChange={(e) => onChange(e.target.value)}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
      aria-label={t("feed.levelAriaLabel")}
      title={t("feed.levelTitle")}
    >
      {LEVELS.map((l) => (
        <option key={l} value={l}>
          {l}
        </option>
      ))}
    </select>
  );
}

// The CONTENT language of the feed (English / Español / Français). Options are the
// languages' own native names (proper nouns — not translated).
function LanguageSelect({ language, onChange }: { language: string; onChange: (c: string) => void }) {
  const t = useTranslations("learn");
  return (
    <select
      value={language}
      onChange={(e) => onChange(e.target.value)}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
      aria-label={t("feed.contentLangAria")}
      title={t("feed.contentLangTitle")}
    >
      {LEARN_LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>
          {l.label}
        </option>
      ))}
    </select>
  );
}

function RefreshButton({
  onClick,
  disabled,
  spinning,
}: {
  onClick: () => void;
  disabled: boolean;
  spinning: boolean;
}) {
  const t = useTranslations("learn");
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={t("feed.refreshAriaLabel")}
      title={t("feed.refreshTitle")}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-2.5 text-[#5D7052] transition-colors hover:border-[#5D7052]/50 disabled:opacity-50"
    >
      <ArrowClockwise size={18} weight="bold" className={cn(spinning && "animate-spin")} aria-hidden />
    </button>
  );
}

// The horizontal topic chips (For you + the fixed topics). Scrolls sideways when
// it runs out of room; shared by the mobile controls row and the desktop bar.
function TopicChips({
  className,
  loading,
  mode,
  topic,
  onForYou,
  onTopic,
}: {
  className?: string;
  loading: boolean;
  mode: "foryou" | "topic";
  topic: string;
  onForYou: () => void;
  onTopic: (t: string) => void;
}) {
  const t = useTranslations("learn");
  return (
    <div
      className={cn(
        "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 transition-opacity",
        loading && "pointer-events-none opacity-60",
        className,
      )}
    >
      <Chip label={t("feed.forYou")} active={mode === "foryou"} onClick={onForYou} />
      {topics.map((topicName) => (
        <Chip
          key={topicName}
          label={topicName}
          active={mode === "topic" && topic === topicName}
          onClick={() => onTopic(topicName)}
        />
      ))}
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

// Loading placeholder shaped like the real layout (hero + rail + grid) so the
// content doesn't jump when it lands. Tokens are dark-aware: white/α blocks —
// the old cream skeleton would be invisible on the ink well.
function FeedSkeleton() {
  return (
    <div className="space-y-4">
      <div className="space-y-3 lg:grid lg:grid-cols-3 lg:gap-4 lg:space-y-0">
        <div className="overflow-hidden rounded-[1.5rem] bg-white/[0.04] lg:col-span-2">
          <div className="aspect-[16/9] w-full animate-pulse bg-white/[0.06]" />
          <div className="space-y-2.5 p-5">
            <div className="h-5 w-4/5 animate-pulse rounded bg-white/[0.08]" />
            <div className="h-5 w-3/5 animate-pulse rounded bg-white/[0.08]" />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-[104px] animate-pulse rounded-[1.25rem] bg-white/[0.05] lg:flex-1",
                // Phones show the hero + two rows; the rest fill the lg rail.
                i >= 2 && "max-lg:hidden",
              )}
            />
          ))}
        </div>
      </div>
      <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-[1.25rem] bg-white/[0.04]">
            <div className="aspect-[16/10] w-full animate-pulse bg-white/[0.06]" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-white/[0.08]" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-white/[0.08]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyTopic({ topic, onBrowse }: { topic: string; onBrowse: () => void }) {
  const t = useTranslations("learn");
  return (
    <div className="rounded-[1.5rem] border border-dashed border-white/15 px-6 py-12 text-center">
      <p className="font-display text-xl font-bold text-[#F5F1E6]">{t("feed.emptyTitle", { topic })}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#A8A395]">{t("feed.emptyBody")}</p>
      <button type="button" onClick={onBrowse} className="submit-btn mt-5">
        {t("feed.browseSpace", { topic: "Space" })}
      </button>
    </div>
  );
}
