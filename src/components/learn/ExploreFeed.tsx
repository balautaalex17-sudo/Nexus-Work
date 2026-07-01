"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AirplaneTilt,
  ArrowClockwise,
  Briefcase,
  FilmSlate,
  GameController,
  MagnifyingGlass,
  MusicNotes,
  Newspaper,
  Planet,
  SoccerBall,
  Sparkle,
  X,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { activeTopic, topics } from "@/lib/teaching/stub";
import type { FeedArticle } from "@/lib/teaching/feedTypes";
import { getFeedAction, getForYouFeedAction, setLearnLevelAction } from "@/actions/teaching";
import { NewsCard } from "./NewsCard";
import { VocabularyTab } from "./VocabularyTab";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const DEFAULT_LEVEL = "B1";
const NUDGE_KEY = "learn-nudge-dismissed";

// Icon per topic for the desktop category rail (the Bing-News-style left nav).
const TOPIC_ICON: Record<string, typeof Planet> = {
  Space: Planet,
  Football: SoccerBall,
  Music: MusicNotes,
  Travel: AirplaneTilt,
  Gaming: GameController,
  Business: Briefcase,
  Films: FilmSlate,
};

function normalizeLevel(v: string | undefined): string {
  return v && (LEVELS as readonly string[]).includes(v) ? v : DEFAULT_LEVEL;
}

// The explore surface: land straight here (no onboarding gate), type a topic, a
// feed of real AI-leveled news fills in, tap a card to read it. A CEFR level
// control re-levels the feed (persisted); a Vocabulary tab holds saved words. The
// feed is fetched per topic (getFeedAction levels to the chosen CEFR + caches),
// with a skeleton while loading and a real empty state when there are no stories.
//
// Layout: mobile is a single-column stack (search on top, horizontal topic chips,
// full-width cards). Desktop (lg+) becomes a Bing-News-style portal — a left
// category rail + a multi-column card grid — while the mobile layout is unchanged
// (every desktop rule is lg:-gated).

export function ExploreFeed({
  initialTopic,
  initialLevel,
}: {
  initialTopic?: string;
  initialLevel?: string;
}) {
  const [tab, setTab] = useState<"discover" | "vocab">("discover");
  // "foryou" = the coherence-anchored blend (default); "topic" = an explicit
  // search or chip tap on a single subject.
  const [mode, setMode] = useState<"foryou" | "topic">("foryou");
  const [topic, setTopic] = useState(initialTopic || activeTopic);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState(normalizeLevel(initialLevel));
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
    const load = mode === "foryou" ? getForYouFeedAction(level) : getFeedAction(topic, level);
    load.then((res) => {
      if (cancelled) return;
      setFeed("feed" in res ? res.feed : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, topic, level]);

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
    const load = mode === "foryou" ? getForYouFeedAction(level, opts) : getFeedAction(topic, level, opts);
    load.then((res) => {
      const next = "feed" in res ? res.feed : [];
      if (next.length > 0) setFeed(next);
      else setRefreshNote("No newer stories right now — check back later.");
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

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Learn</p>
        <h1 className="font-display text-xl sm:text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
          Read what you love
        </h1>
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
              placeholder="Search any topic — electric cars, climate, K-pop…"
              aria-label="Search a topic"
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
          <button
            type="submit"
            className="flex-none rounded-full bg-[#5D7052] px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#4A5A41] active:scale-[0.98]"
          >
            Search
          </button>
        </form>
      </div>

      {nudgeOpen && (
        <div className="flex items-start justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-3 shadow-soft">
          <p className="text-sm text-[#45403A]">
            <span className="font-bold text-[#2C2C24]">Welcome.</span> Set your English level and pick a
            topic to tailor your feed — or just start reading what we picked for you.
          </p>
          <button
            type="button"
            onClick={dismissNudge}
            aria-label="Dismiss"
            className="flex-none rounded-full p-1 text-[#A6A192] transition-colors hover:text-[#45403A]"
          >
            <X size={16} weight="bold" aria-hidden />
          </button>
        </div>
      )}

      {/* MOBILE controls (lg:hidden): level select + refresh, then the horizontal
          topic chips. On desktop these move into the rail + the feed toolbar. */}
      <div className="flex items-center gap-2 lg:hidden">
        <LevelSelect level={level} onChange={changeLevel} />
        <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
        <div
          className={cn(
            "-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 pb-1 transition-opacity",
            loading && "pointer-events-none opacity-60",
          )}
        >
          <Chip label="For you" active={mode === "foryou"} onClick={openForYou} />
          {topics.map((t) => (
            <Chip key={t} label={t} active={mode === "topic" && topic === t} onClick={() => openTopic(t)} />
          ))}
        </div>
      </div>

      <div className="flex gap-5 border-b border-[#E6DCCD]">
        <TabBtn label="Discover" active={tab === "discover"} onClick={() => setTab("discover")} />
        <TabBtn label="Vocabulary" active={tab === "vocab"} onClick={() => setTab("vocab")} />
        {/* Theory is its own route (a grammar reference), not an in-page panel. */}
        <Link
          href="/learn/theory"
          className="relative -mb-px border-b-2 border-transparent pb-2.5 text-sm font-bold text-[#A6A192] transition-colors hover:text-[#45403A]"
        >
          Theory
        </Link>
      </div>

      {tab === "vocab" ? (
        <VocabularyTab />
      ) : (
        // Desktop: category rail + main feed column. Mobile: single column (every
        // grid class below is lg:-gated, so the phone stack is unchanged).
        <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:items-start lg:gap-8">
          <CategoryRail mode={mode} topic={topic} onForYou={openForYou} onTopic={openTopic} />

          <div className="space-y-4 lg:min-w-0">
            {/* DESKTOP toolbar: feed label on the left, level + refresh on the
                right (always present so the controls stay reachable). */}
            <div className="hidden items-center justify-between gap-3 lg:flex">
              <p className="text-sm font-semibold text-[#78786C]">
                {!loading && feed.length > 0 && <FeedInfo mode={mode} topic={topic} level={feed[0].level} />}
                {refreshNote && <span className="text-[#A6A192]"> · {refreshNote}</span>}
              </p>
              <div className="flex flex-none items-center gap-2">
                <LevelSelect level={level} onChange={changeLevel} />
                <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
              </div>
            </div>

            {/* MOBILE feed label (desktop uses the toolbar above). */}
            {!loading && feed.length > 0 && (
              <p className="reveal text-sm font-semibold text-[#78786C] lg:hidden">
                <FeedInfo mode={mode} topic={topic} level={feed[0].level} />
                {refreshNote && <span className="text-[#A6A192]"> · {refreshNote}</span>}
              </p>
            )}

            {loading ? (
              <FeedSkeleton />
            ) : feed.length === 0 ? (
              <EmptyTopic
                topic={mode === "foryou" ? "your topics" : topic}
                onBrowse={() => openTopic("Space")}
              />
            ) : (
              <div className="-mx-4 sm:mx-0">
                <div className="space-y-3 px-3 sm:space-y-4 sm:px-0 lg:grid lg:grid-cols-2 lg:gap-5 lg:space-y-0 lg:px-0 xl:grid-cols-3">
                  {feed.map((item, i) => (
                    // Discover-style rhythm: featured (large) cards punctuate the
                    // mobile feed (the lead + every 4th), but only when the story
                    // has a photo (~half the keyless feed is photoless → a giant
                    // gradient hero reads broken, so those stay standard). On the
                    // desktop grid the enlargement normalizes to a uniform tile.
                    <NewsCard key={item.id} item={item} hero={i % 4 === 0 && Boolean(item.image)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// The feed label text ("For you" / "Latest on …"), shared by the mobile line and
// the desktop toolbar.
function FeedInfo({ mode, topic, level }: { mode: "foryou" | "topic"; topic: string; level: string }) {
  if (mode === "foryou") return <span className="text-[#2C2C24]">For you</span>;
  return (
    <>
      Latest on <span className="text-[#2C2C24]">“{topic}”</span>
      <span className="text-[#A6A192]"> · {level} level</span>
    </>
  );
}

function LevelSelect({ level, onChange }: { level: string; onChange: (l: string) => void }) {
  return (
    <select
      value={level}
      onChange={(e) => onChange(e.target.value)}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052]"
      aria-label="English level"
      title="Your English level — stories are rewritten to match"
    >
      {LEVELS.map((l) => (
        <option key={l} value={l}>
          {l}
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
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label="Refresh — get fresher stories"
      title="Get fresher stories"
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-2.5 text-[#5D7052] transition-colors hover:border-[#5D7052]/50 disabled:opacity-50"
    >
      <ArrowClockwise size={18} weight="bold" className={cn(spinning && "animate-spin")} aria-hidden />
    </button>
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

// The desktop-only left category rail (Bing-News style). Sticky so it stays put
// while the grid scrolls. A searched topic that isn't one of the fixed chips is
// shown as a transient active row at the top.
function CategoryRail({
  mode,
  topic,
  onForYou,
  onTopic,
}: {
  mode: "foryou" | "topic";
  topic: string;
  onForYou: () => void;
  onTopic: (t: string) => void;
}) {
  const custom = mode === "topic" && !topics.includes(topic) ? topic : null;
  return (
    <nav aria-label="Topics" className="hidden lg:block">
      <div className="sticky top-24 space-y-1">
        <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wide text-[#A6A192]">Topics</p>
        <RailItem icon={Sparkle} label="For you" active={mode === "foryou"} onClick={onForYou} />
        {custom && <RailItem icon={MagnifyingGlass} label={custom} active onClick={() => onTopic(custom)} />}
        {topics.map((t) => (
          <RailItem
            key={t}
            icon={TOPIC_ICON[t] ?? Newspaper}
            label={t}
            active={mode === "topic" && topic === t}
            onClick={() => onTopic(t)}
          />
        ))}
      </div>
    </nav>
  );
}

function RailItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof Planet;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
        active ? "bg-[#5D7052] text-white" : "text-[#45403A] hover:bg-[#5D7052]/10",
      )}
    >
      <Icon
        size={18}
        weight={active ? "fill" : "regular"}
        className={cn("flex-none", active ? "text-white" : "text-[#5D7052]")}
        aria-hidden
      />
      <span className="truncate">{label}</span>
    </button>
  );
}

function FeedSkeleton() {
  return (
    <div className="-mx-4 sm:mx-0">
      <div className="space-y-3 px-3 sm:space-y-4 sm:px-0 lg:grid lg:grid-cols-2 lg:gap-5 lg:space-y-0 lg:px-0 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "overflow-hidden rounded-[1.25rem] border-0 bg-[#FEFEFA] shadow-soft sm:border sm:border-[#DED8CF]",
              // Only the first 4 skeletons show on the mobile stack; all 6 fill
              // the desktop grid (2–3 columns).
              i >= 4 && "hidden lg:block",
            )}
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
