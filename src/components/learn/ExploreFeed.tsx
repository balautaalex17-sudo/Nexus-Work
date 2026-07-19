"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { cn } from "@/lib/utils";
import { emitTourEvent } from "@/components/tours/tourBus";
import { useTours } from "@/components/tours/TourProvider";
import { StartTour } from "@/components/tours/StartTour";
import type { TourKey } from "@/components/tours/tourTypes";
import { activeTopic, topics } from "@/lib/teaching/stub";
import type { FeedArticle, FeedBundle, SavedArticle } from "@/lib/teaching/feedTypes";
import {
  getFeedBundleAction,
  getForYouBundleAction,
  requestFeedGenerationAction,
  setLearnLanguageAction,
  setLearnLevelAction,
  toggleSavedArticleAction,
} from "@/actions/teaching";
import { LEARN_LANGUAGES, normalizeLearnLang } from "@/lib/teaching/language";
import { measurePerf } from "@/lib/perf/store";
import type { TheoryListItem, TheoryTopicId } from "@/lib/teaching/theory/types";
import { VocabularyTab } from "./VocabularyTab";
import { TheoryBody } from "./TheoryBody";
import { LearnSectionTabs, type SectionItem } from "./LearnSectionTabs";
import { HeroCard } from "./portal/HeroCard";
import { CompactStoryRow, ListRow, StoryCard } from "./portal/StoryTiles";
import { MostReadCard, SavedCard, TrendingCard } from "./portal/Sidebar";
import { StayInformedCard } from "./portal/StayInformedCard";
import { CategoryColumns, SubtopicBand } from "./portal/Bands";
import { SectionHeader } from "./portal/SectionHeader";
import { ARTICLE_PROFILE_REVISION_KEY } from "@/lib/teaching/clientProfileRevision";
import {
  createClientRequestCoordinator,
  createFeedGenerationRequestTracker,
  EMPTY_FEED_RETRY_DELAYS_MS,
  emptyFeedRetryDelay,
  isEmptyFeedTakingLonger,
  shouldRequestFeedGeneration,
} from "@/lib/teaching/clientRequestCoordinator";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
const DEFAULT_LEVEL = "B1";
const NUDGE_KEY = "learn-nudge-dismissed";
const LATEST_STEP = 5; // rows revealed per "Load more"

// ExploreFeed remounts from scratch every time the /learn route is navigated
// to (leaving the tab unmounts it, so its useState resets) — without this, the
// full-page PortalSkeleton showed on every single tab switch back into Learn,
// even seconds after leaving. A module-level cache (survives remounts, not
// just re-renders) serves the last bundle for a given mode/topic/level/language
// instantly, then revalidates quietly in the background once it's stale.
// TTL mirrors next.config.js `staleTimes.dynamic` so "fresh enough" means the
// same thing across route navigation and this in-page feed fetch.
const BUNDLE_CACHE_TTL_MS = 30_000;
const bundleCache = new Map<string, { bundle: FeedBundle; savedAt: number }>();
let latestSavedSnapshot: SavedArticle[] | null = null;
type BundleActionResult = { bundle: FeedBundle } | { error: string };
type EmptyFeedStatus = "idle" | "preparing" | "slow" | "error";
const bundleRequests = createClientRequestCoordinator<BundleActionResult>();
const feedGenerationRequests = createFeedGenerationRequestTracker();
function bundleCacheKey(
  mode: "foryou" | "topic",
  topic: string,
  level: string,
  language: string,
  revision: string,
) {
  return `${mode}|${mode === "foryou" ? "" : topic}|${level}|${language}|${revision}`;
}

function requestBundle(
  key: string,
  mode: "foryou" | "topic",
  topic: string,
  level: string,
  language: string,
): Promise<BundleActionResult> {
  return bundleRequests.request(key, () =>
    (mode === "foryou"
      ? getForYouBundleAction(level, language)
      : getFeedBundleAction(topic, level, language)
    ).then((result) => {
      // Cache a successful response even when the component that started it
      // has switched away. A return to this cell is then immediate.
      if ("bundle" in result) {
        const bundle = latestSavedSnapshot
          ? { ...result.bundle, saved: latestSavedSnapshot }
          : result.bundle;
        bundleCache.set(key, { bundle, savedAt: Date.now() });
        return { bundle };
      }
      return result;
    }),
  );
}

function normalizeLevel(v: string | undefined): string {
  return v && (LEVELS as readonly string[]).includes(v) ? v : DEFAULT_LEVEL;
}

function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

// The explore surface as a NEWS PORTAL (reference-mockup redesign): a For You
// landing (hero band + quick-scan rail, top recommendations, a latest-news list,
// and a sidebar of Most read / Saved / Stay informed / Trending, plus an
// explore-by-category band) and a topic view ("Everything about {topic}") with
// the same chrome. One bundle action per mode returns everything in one round
// trip. Mobile stacks the sections single-column (all multi-column rules are
// sm:/lg:-gated). The search/chips/level/content-language/refresh bar is
// Discover-only — Vocabulary and Theory have their own controls (or none).

export function ExploreFeed({
  initialTopic,
  initialLevel,
  initialLevels,
  initialTab,
  initialMode,
  initialLanguage,
  theoryItems,
  theoryTopics,
}: {
  initialTopic?: string;
  initialLevel?: string;
  /** Saved CEFR level for each target language. */
  initialLevels?: Record<string, string>;
  /** Deep-link to a specific section (/learn?tab=vocab, /learn?tab=theory). */
  initialTab?: "discover" | "vocab" | "theory";
  /** "topic" opens the topic portal directly (/learn?topic=X deep link). */
  initialMode?: "foryou" | "topic";
  /** The CONTENT language the feed is in (en/es/fr). */
  initialLanguage?: string;
  theoryItems: TheoryListItem[];
  theoryTopics: TheoryTopicId[];
}) {
  const t = useTranslations("learn");
  const [tab, setTab] = useState<"discover" | "vocab" | "theory">(initialTab ?? "discover");
  const [mode, setMode] = useState<"foryou" | "topic">(initialMode ?? "foryou");
  const [topic, setTopic] = useState(initialTopic || activeTopic);
  const [query, setQuery] = useState("");
  const startingLanguage = normalizeLearnLang(initialLanguage);
  const [language, setLanguage] = useState(startingLanguage);
  const languageRef = useRef(startingLanguage);
  const [levels, setLevels] = useState<Record<string, string>>(() => ({
    ...(initialLevels ?? {}),
    [startingLanguage]: normalizeLevel(initialLevel),
  }));
  const [level, setLevel] = useState(normalizeLevel(initialLevel));
  const [profileRevision, setProfileRevision] = useState("0");
  const [bundle, setBundle] = useState<FeedBundle | null>(null);
  const [saved, setSaved] = useState<SavedArticle[]>([]);
  const [visibleLatest, setVisibleLatest] = useState(LATEST_STEP);
  const [loading, setLoading] = useState(true);
  const [nudgeOpen, setNudgeOpen] = useState(false);
  const { activeTour } = useTours();
  const [refreshing, setRefreshing] = useState(false);
  const [cooling, setCooling] = useState(false);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);
  const [emptyRetryRevision, setEmptyRetryRevision] = useState(0);
  const [emptyFeedStatus, setEmptyFeedStatus] = useState<EmptyFeedStatus>("idle");
  const requestVersionRef = useRef(0);
  const coolingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emptyRetryKeyRef = useRef("");
  const emptyRetryAttemptRef = useRef(0);
  const emptyRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set inside openTopic() — every USER-INITIATED topic fetch (search submit,
  // a chip/tag/tile click) — so the tour-walkthrough "learn:feedLoaded" event
  // fires on any of those success paths. Initial mount and background
  // refreshes never call openTopic, so they never set it. Read+cleared at the
  // top of the next effect run.
  const searchIntentRef = useRef(false);

  useEffect(() => {
    try {
      setProfileRevision(sessionStorage.getItem(ARTICLE_PROFILE_REVISION_KEY) ?? "0");
    } catch {
      /* sessionStorage unavailable */
    }
  }, []);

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
    const key = bundleCacheKey(mode, topic, level, language, profileRevision);
    if (emptyRetryKeyRef.current !== key) {
      if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
      emptyRetryTimerRef.current = null;
      emptyRetryKeyRef.current = key;
      emptyRetryAttemptRef.current = 0;
      setEmptyFeedStatus("idle");
    }
    const requestVersion = ++requestVersionRef.current;
    const cached = bundleCache.get(key);
    // Captured once per effect run so a later unrelated re-run (level/language
    // change) never inherits a stale "this was a search" flag.
    const isSearchResolve = searchIntentRef.current;
    searchIntentRef.current = false;

    if (cached) {
      // Instant re-render from the last fetch — no skeleton flash on a tab
      // switch back into Learn (or a topic seen earlier this session).
      setBundle(cached.bundle);
      setSaved(cached.bundle.saved);
      setVisibleLatest(LATEST_STEP);
      setLoading(false);
      setRefreshNote(null);
      if (cached.bundle.feed.length > 0) feedGenerationRequests.clear(key);
      if (cached.bundle.feed.length > 0 && Date.now() - cached.savedAt < BUNDLE_CACHE_TTL_MS) {
        if (isSearchResolve) emitTourEvent("learn:feedLoaded");
        return;
      }
      if (cached.bundle.feed.length === 0) setEmptyFeedStatus("preparing");
      // Stale — keep showing it while quietly revalidating in the background.
    } else {
      setLoading(true);
      setRefreshNote(null);
    }
    setRefreshing(false);

    let cancelled = false;
    const load = measurePerf(mode === "foryou" ? "feed for-you" : `feed ${topic}`, "news", () =>
      requestBundle(key, mode, topic, level, language),
    );
    load
      .then((res) => {
        if (cancelled || requestVersion !== requestVersionRef.current) return;
        if ("bundle" in res) {
          setBundle(res.bundle);
          setSaved(res.bundle.saved);
          setVisibleLatest(LATEST_STEP);
          if (isSearchResolve) emitTourEvent("learn:feedLoaded");
          const retryDelay =
            res.bundle.feed.length === 0
              ? emptyFeedRetryDelay(emptyRetryAttemptRef.current)
              : null;
          if (retryDelay !== null) {
            if (
              shouldRequestFeedGeneration(emptyRetryAttemptRef.current) &&
              feedGenerationRequests.start(key)
            ) {
              void requestFeedGenerationAction({
                mode,
                topic: mode === "topic" ? topic : null,
                level,
                language,
              })
                .then((generationResult) => {
                  if ("error" in generationResult) feedGenerationRequests.clear(key);
                  if (cancelled || requestVersion !== requestVersionRef.current) return;
                  if (!("error" in generationResult)) return;
                  if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
                  emptyRetryTimerRef.current = null;
                  setEmptyFeedStatus("error");
                })
                .catch(() => {
                  feedGenerationRequests.clear(key);
                  if (cancelled || requestVersion !== requestVersionRef.current) return;
                  if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
                  emptyRetryTimerRef.current = null;
                  setEmptyFeedStatus("error");
                });
            }
            setEmptyFeedStatus(
              isEmptyFeedTakingLonger(emptyRetryAttemptRef.current) ? "slow" : "preparing",
            );
            emptyRetryAttemptRef.current = Math.min(
              emptyRetryAttemptRef.current + 1,
              EMPTY_FEED_RETRY_DELAYS_MS.length,
            );
            if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
            emptyRetryTimerRef.current = setTimeout(() => {
              emptyRetryTimerRef.current = null;
              setEmptyRetryRevision((revision) => revision + 1);
            }, retryDelay);
          } else {
            if (res.bundle.feed.length > 0) {
              emptyRetryAttemptRef.current = 0;
              feedGenerationRequests.clear(key);
            }
            setEmptyFeedStatus(res.bundle.feed.length > 0 ? "idle" : "error");
          }
        } else if (!cached) {
          setBundle(null);
          setVisibleLatest(LATEST_STEP);
          setEmptyFeedStatus("error");
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled || requestVersion !== requestVersionRef.current) return;
        if (!cached) setBundle(null);
        setEmptyFeedStatus("error");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, topic, level, language, profileRevision, emptyRetryRevision]);

  useEffect(
    () => () => {
      if (coolingTimerRef.current) clearTimeout(coolingTimerRef.current);
      if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
    },
    [],
  );

  // Keep the cached bundle's saved list in sync with optimistic toggles, so a
  // quick switch reflects the current save state instead of the snapshot each
  // prefetched level/language happened to receive.
  useEffect(() => {
    if (!bundle) return;
    latestSavedSnapshot = saved;
    for (const entry of bundleCache.values()) {
      entry.bundle = { ...entry.bundle, saved };
    }
  }, [saved, bundle]);

  // Force a fresher set, excluding what's already shown so the feed visibly
  // varies. Keeps current cards on screen; degrades softly when nothing is newer.
  const refresh = () => {
    if (refreshing || cooling) return;
    const requestVersion = ++requestVersionRef.current;
    const key = bundleCacheKey(mode, topic, level, language, profileRevision);
    setRefreshing(true);
    setRefreshNote(null);
    setCooling(true);
    if (coolingTimerRef.current) clearTimeout(coolingTimerRef.current);
    coolingTimerRef.current = setTimeout(() => setCooling(false), 3000);
    const excludeIds = (bundle?.feed ?? []).map((f) => f.id).slice(0, 20);
    const opts = { force: true, excludeIds };
    const load = measurePerf(mode === "foryou" ? "refresh for-you" : `refresh ${topic}`, "news", () =>
      mode === "foryou"
        ? getForYouBundleAction(level, language, opts)
        : getFeedBundleAction(topic, level, language, opts),
    );
    load.then((res) => {
      if (requestVersion !== requestVersionRef.current) return;
      if ("bundle" in res && res.bundle.feed.length > 0) {
        setBundle(res.bundle);
        setSaved(res.bundle.saved);
        setVisibleLatest(LATEST_STEP);
        bundleCache.set(key, {
          bundle: res.bundle,
          savedAt: Date.now(),
        });
      } else {
        setRefreshNote(t("feed.noNewerStories"));
      }
      setRefreshing(false);
    });
  };

  const openForYou = () => {
    setQuery("");
    setMode("foryou");
  };
  const retryEmpty = () => {
    const key = bundleCacheKey(mode, topic, level, language, profileRevision);
    bundleCache.delete(key);
    feedGenerationRequests.clear(key);
    emptyRetryAttemptRef.current = 0;
    if (emptyRetryTimerRef.current) clearTimeout(emptyRetryTimerRef.current);
    emptyRetryTimerRef.current = null;
    setEmptyFeedStatus("preparing");
    setEmptyRetryRevision((revision) => revision + 1);
  };
  const openTopic = (next: string) => {
    // openTopic is the single choke point for every USER-INITIATED topic
    // fetch — search submit, a suggested topic chip, a trending tag, a
    // subtopic/category tile, the empty-state "browse" button — so marking
    // the tour-walkthrough intent here (rather than only in `submit`) makes
    // every one of those success paths advance the "learnFeed" tour's search
    // step, not just a typed search. Initial mount and background refreshes
    // never call openTopic, so they can't set this flag.
    searchIntentRef.current = true;
    if (mode === "topic" && next === topic && (!bundle || bundle.feed.length === 0)) {
      retryEmpty();
      return;
    }
    setTopic(next);
    setQuery("");
    setMode("topic");
    if (mode !== "topic" || next !== topic) window.scrollTo({ top: 0 });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) openTopic(q);
  };
  const prefetchBundle = (nextLevel: string, nextLanguage: string) => {
    const key = bundleCacheKey(mode, topic, nextLevel, nextLanguage, profileRevision);
    if (bundleCache.has(key) || bundleRequests.has(key)) return;
    void requestBundle(key, mode, topic, nextLevel, nextLanguage).catch(() => {
      // Prefetch is opportunistic. The normal switch path retries visibly.
    });
  };
  const prefetchAdjacentLevels = () => {
    const currentIndex = LEVELS.indexOf(level as (typeof LEVELS)[number]);
    for (const index of [currentIndex - 1, currentIndex + 1]) {
      const next = LEVELS[index];
      if (next) prefetchBundle(next, language);
    }
  };
  const prefetchLanguages = () => {
    for (const candidate of LEARN_LANGUAGES) {
      if (candidate.code === language) continue;
      prefetchBundle(normalizeLevel(levels[candidate.code]), candidate.code);
    }
  };
  const changeLevel = (lvl: string) => {
    const next = normalizeLevel(lvl);
    prefetchBundle(next, language);
    setLevel(next);
    setLevels((current) => ({ ...current, [language]: next }));
    void setLearnLevelAction(next, language);
  };
  const changeLanguage = (code: string) => {
    const nextLanguage = normalizeLearnLang(code);
    const rememberedLevel = normalizeLevel(levels[nextLanguage]);
    prefetchBundle(rememberedLevel, nextLanguage);
    languageRef.current = nextLanguage;
    setLanguage(nextLanguage);
    setLevel(rememberedLevel);
    void setLearnLanguageAction(nextLanguage).then((result) => {
      if ("error" in result) return;
      const savedLevel = normalizeLevel(result.level);
      setLevels((current) => ({ ...current, [nextLanguage]: savedLevel }));
      if (languageRef.current === nextLanguage) setLevel(savedLevel);
    });
  };

  // Optimistic bookmark toggle; the snapshot rides preferences.learn (cap 50).
  const savedIds = useMemo(() => new Set(saved.map((a) => a.id)), [saved]);
  const toggleSave = (item: FeedArticle) => {
    const snapshotTopic = item.sourceTopic ?? (mode === "topic" ? topic : "");
    const wasSaved = savedIds.has(item.id);
    setSaved((prev) =>
      wasSaved
        ? prev.filter((a) => a.id !== item.id)
        : [
            {
              id: item.id,
              title: item.title,
              source: item.source,
              image: item.image ?? null,
              topic: snapshotTopic,
              savedAt: new Date().toISOString(),
            },
            ...prev,
          ].slice(0, 50),
    );
    void toggleSavedArticleAction({
      id: item.id,
      title: item.title,
      source: item.source,
      image: item.image ?? null,
      topic: snapshotTopic,
    }).then((res) => {
      if ("error" in res) {
        // Revert the optimistic flip on failure.
        setSaved((prev) =>
          wasSaved
            ? [
                {
                  id: item.id,
                  title: item.title,
                  source: item.source,
                  image: item.image ?? null,
                  topic: snapshotTopic,
                  savedAt: new Date().toISOString(),
                },
                ...prev,
              ].slice(0, 50)
            : prev.filter((a) => a.id !== item.id),
        );
      }
    });
  };

  const sectionItems: SectionItem[] = [
    { key: "discover", label: t("feed.tabDiscover"), onClick: () => setTab("discover") },
    { key: "vocab", label: t("feed.tabVocabulary"), onClick: () => setTab("vocab") },
    { key: "theory", label: t("feed.tabTheory"), onClick: () => setTab("theory") },
  ];

  // Each tab gets its OWN walkthrough so "?" explains the tab you're actually
  // on. learnFeed anchors to Discover-only elements (search bar + feed); the
  // vocab/theory tours anchor to their own tab's controls. Registering by the
  // active tab means the wrong-tab anchors are never in the DOM to skip over.
  const tours: TourKey[] =
    tab === "vocab" ? ["vocab"] : tab === "theory" ? ["theory"] : ["learnFeed"];

  return (
    <div className="space-y-5">
      <StartTour tours={tours} />
      <div>
        <p className="eyebrow">{tab !== "theory" && mode === "topic" ? topic : t("feed.eyebrow")}</p>
        <h1 className="font-display text-xl sm:text-[var(--text-2xl)] font-bold leading-tight text-[#2C2C24]">
          {tab !== "theory" && mode === "topic"
            ? t("portal.everythingAbout", { topic: cap(topic) })
            : t("feed.heading")}
        </h1>
      </div>

      <div data-tour="learn-tabs">
        <LearnSectionTabs active={tab} items={sectionItems} />
      </div>

      {tab === "discover" && (
        <>
          {/* Normal in-flow content — scrolls away with the page, never sticky. */}
          <div>
            <form onSubmit={submit} data-tour="learn-search" className="flex gap-2">
              <div className="relative flex-1">
                <HugeiconsIcon icon={Search01Icon}
                  size={20} strokeWidth={2}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6E6A5B]"
                  aria-hidden
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("feed.searchPlaceholder")}
                  aria-label={t("feed.searchAriaLabel")}
                  className="w-full rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-3.5 pl-12 pr-10 text-[#2C2C24] outline-none transition-shadow placeholder:text-[#6E6A5B] focus:border-[#5D7052] focus:shadow-[0_0_0_3px_rgba(93,112,82,0.12)]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label={t("feed.clearSearch")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E6A5B] transition-colors hover:text-[#45403A]"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} aria-hidden />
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

          {nudgeOpen && !activeTour && (
            <div className="flex items-start justify-between gap-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] px-4 py-3 shadow-soft">
              <p className="text-sm text-[#45403A]">
                {t.rich("feed.nudge", {
                  b: (chunks) => <span className="font-bold text-[#2C2C24]">{chunks}</span>,
                  lang: t(`feed.langName.${language}`),
                })}
              </p>
              <button
                type="button"
                onClick={dismissNudge}
                aria-label={t("feed.dismiss")}
                className="flex-none rounded-full p-1 text-[#6E6A5B] transition-colors hover:text-[#45403A] max-lg:flex max-lg:h-10 max-lg:w-10 max-lg:items-center max-lg:justify-center"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2} aria-hidden />
              </button>
            </div>
          )}

          {/* MOBILE controls: language/level/refresh on their own row, then a
              FULL-WIDTH chip row below — squeezing chips onto the same line as
              three fixed-width controls left them a ~135px scroll window with
              labels cut off mid-word. Then the DESKTOP bar — same handlers. */}
          <div className="flex flex-col gap-2 lg:hidden">
            <div className="flex items-center gap-2">
              <LanguageSelect language={language} onChange={changeLanguage} onPrefetch={prefetchLanguages} />
              <LevelSelect
                level={level}
                language={language}
                onChange={changeLevel}
                onPrefetch={prefetchAdjacentLevels}
              />
              <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
            </div>
            <TopicChips
              loading={loading}
              mode={mode}
              topic={topic}
              onForYou={openForYou}
              onTopic={openTopic}
            />
          </div>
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
              <LanguageSelect language={language} onChange={changeLanguage} onPrefetch={prefetchLanguages} />
              <LevelSelect
                level={level}
                language={language}
                onChange={changeLevel}
                onPrefetch={prefetchAdjacentLevels}
              />
              <RefreshButton onClick={refresh} disabled={refreshing || cooling} spinning={refreshing} />
            </div>
          </div>
          {refreshNote && <p className="text-xs font-semibold text-[#6E6A5B]">{refreshNote}</p>}
        </>
      )}

      {tab === "vocab" ? (
        <VocabularyTab language={language} onLanguageChange={changeLanguage} />
      ) : tab === "theory" ? (
        <TheoryBody
          items={theoryItems}
          topics={theoryTopics}
          lang={normalizeLearnLang(initialLanguage)}
          language={language}
          onLanguageChange={changeLanguage}
        />
      ) : (
        // Always present while tab==="discover" (loading/empty/populated) so the
        // walkthrough-tour anchor never TARGET_NOT_FOUNDs mid-flow.
        <div data-tour="learn-feed">
          {loading ? (
            <PortalSkeleton />
          ) : !bundle || bundle.feed.length === 0 ? (
            emptyFeedStatus === "error" ? (
              <FeedLoadError onRetry={retryEmpty} />
            ) : (
              <PreparingTopic
                topic={mode === "foryou" ? t("feed.yourTopics") : topic}
                slow={emptyFeedStatus === "slow"}
                onRetry={retryEmpty}
              />
            )
          ) : mode === "foryou" ? (
            <ForYouPortal
              bundle={bundle}
              savedList={saved}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onTopic={openTopic}
              visibleLatest={visibleLatest}
              onMoreLatest={() => setVisibleLatest((v) => v + LATEST_STEP)}
              onRefresh={refresh}
              refreshDisabled={refreshing || cooling}
            />
          ) : (
            <TopicPortal
              topic={topic}
              bundle={bundle}
              savedIds={savedIds}
              onToggleSave={toggleSave}
              onTopic={openTopic}
              visibleLatest={visibleLatest}
              onMoreLatest={() => setVisibleLatest((v) => v + LATEST_STEP)}
              onRefresh={refresh}
              refreshDisabled={refreshing || cooling}
            />
          )}
        </div>
      )}
    </div>
  );
}

// --- Portal layouts -------------------------------------------------------

interface PortalCommon {
  bundle: FeedBundle;
  savedIds: Set<string>;
  onToggleSave: (item: FeedArticle) => void;
  onTopic: (t: string) => void;
  visibleLatest: number;
  onMoreLatest: () => void;
  onRefresh: () => void;
  refreshDisabled: boolean;
}

function splitFeed(feed: FeedArticle[], mode: "foryou" | "topic") {
  const heroIdx = feed.findIndex((f) => Boolean(f.image));
  const hero = heroIdx >= 0 ? feed[heroIdx] : null;
  const rest = hero ? feed.filter((_, i) => i !== heroIdx) : feed;
  // A photoless feed gets no hero band — a giant gradient hero reads broken.
  if (!hero) return { hero: null, rail: [] as FeedArticle[], top: rest.slice(0, 3), latest: rest.slice(3) };
  if (mode === "foryou") return { hero, rail: rest.slice(0, 3), top: rest.slice(3, 6), latest: rest.slice(6) };
  return { hero, rail: [] as FeedArticle[], top: rest.slice(0, 3), latest: rest.slice(3) };
}

function ForYouPortal({
  bundle,
  savedList,
  savedIds,
  onToggleSave,
  onTopic,
  visibleLatest,
  onMoreLatest,
  onRefresh,
  refreshDisabled,
}: PortalCommon & { savedList: SavedArticle[] }) {
  const t = useTranslations("learn");
  const { hero, rail, top, latest } = splitFeed(bundle.feed, "foryou");

  return (
    <div className="space-y-7">
      {hero && (
        // Explicit grid-cols-1: a bare auto track floors at the rows' nowrap-meta
        // min-content and can overflow the container at large Android font scales;
        // grid-cols-N compiles to minmax(0,1fr) which caps it.
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
          <div className="lg:col-span-2">
            <HeroCard item={hero} fill saved={savedIds.has(hero.id)} onToggleSave={onToggleSave} />
          </div>
          {rail.length > 0 && (
            <div className="flex flex-col gap-3">
              {rail.map((item) => (
                <CompactStoryRow key={item.id} item={item} />
              ))}
              <a
                href="#latest-news"
                className="inline-flex items-center gap-1 self-end pr-1 text-sm font-bold text-[#5D7052] transition-colors hover:text-[#4A5A41] max-lg:py-3 max-lg:-my-3"
              >
                {t("portal.seeMore")} <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} aria-hidden />
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-7">
          {top.length > 0 && (
            <section>
              <SectionHeader title={t("portal.topRecommendations")} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {top.map((item) => (
                  <StoryCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
          <LatestSection
            title={t("portal.latestNews")}
            items={latest}
            visible={visibleLatest}
            onMore={onMoreLatest}
            onRefresh={onRefresh}
            refreshDisabled={refreshDisabled}
            savedIds={savedIds}
            onToggleSave={onToggleSave}
          />
        </div>
        <aside className="space-y-4">
          <MostReadCard items={bundle.mostRead} />
          <SavedCard items={savedList} />
          <StayInformedCard />
          <TrendingCard tags={bundle.trending} onTag={onTopic} />
        </aside>
      </div>

      <CategoryColumns groups={bundle.categories} onTopic={onTopic} />
    </div>
  );
}

function TopicPortal({
  topic,
  bundle,
  savedIds,
  onToggleSave,
  onTopic,
  visibleLatest,
  onMoreLatest,
  onRefresh,
  refreshDisabled,
}: PortalCommon & { topic: string }) {
  const t = useTranslations("learn");
  const { hero, top, latest } = splitFeed(bundle.feed, "topic");

  return (
    <div className="space-y-7">
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-7">
          {hero && <HeroCard item={hero} saved={savedIds.has(hero.id)} onToggleSave={onToggleSave} />}
          {top.length > 0 && (
            <section>
              <SectionHeader title={t("portal.topTopicStories", { topic: cap(topic) })} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {top.map((item) => (
                  <StoryCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          )}
          <LatestSection
            title={t("portal.latestFrom", { topic: cap(topic) })}
            items={latest}
            visible={visibleLatest}
            onMore={onMoreLatest}
            onRefresh={onRefresh}
            refreshDisabled={refreshDisabled}
            savedIds={savedIds}
            onToggleSave={onToggleSave}
          />
        </div>
        <aside className="space-y-4">
          <MostReadCard items={bundle.mostRead} />
          <StayInformedCard />
          <TrendingCard tags={bundle.trending} onTag={onTopic} />
        </aside>
      </div>

      {bundle.subtopics && (
        <SubtopicBand topic={topic} subtopics={bundle.subtopics} feed={bundle.feed} onTopic={onTopic} />
      )}
    </div>
  );
}

// The "Latest news" list: one bordered container, hairline-divided rows, and a
// footer button that first REVEALS the remaining ranked items (no second fetch)
// and, once exhausted, becomes the refresh (fetch a fresher set).
function LatestSection({
  title,
  items,
  visible,
  onMore,
  onRefresh,
  refreshDisabled,
  savedIds,
  onToggleSave,
}: {
  title: string;
  items: FeedArticle[];
  visible: number;
  onMore: () => void;
  onRefresh: () => void;
  refreshDisabled: boolean;
  savedIds: Set<string>;
  onToggleSave: (item: FeedArticle) => void;
}) {
  const t = useTranslations("learn");
  if (items.length === 0) return null;
  const shown = items.slice(0, visible);
  const remaining = items.length - shown.length;

  return (
    <section id="latest-news" className="scroll-mt-24">
      <SectionHeader title={title} />
      <div className="overflow-hidden rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
        <div className="divide-y divide-[#EDE8E1]">
          {shown.map((item) => (
            <ListRow key={item.id} item={item} saved={savedIds.has(item.id)} onToggleSave={onToggleSave} />
          ))}
        </div>
        <div className="border-t border-[#EDE8E1] p-3 text-center">
          <button
            type="button"
            onClick={remaining > 0 ? onMore : onRefresh}
            disabled={remaining > 0 ? false : refreshDisabled}
            className="inline-flex items-center gap-2 rounded-full border border-[#DED8CF] bg-[#FBFAF4] px-5 py-2.5 text-sm font-bold text-[#45403A] transition-colors hover:border-[#5D7052]/50 hover:text-[#5D7052] active:scale-[0.98] disabled:opacity-50"
          >
            <HugeiconsIcon icon={Refresh01Icon} size={15} strokeWidth={2} aria-hidden />
            {remaining > 0 ? t("portal.loadMore") : t("feed.refreshTitle")}
          </button>
        </div>
      </div>
    </section>
  );
}

// --- Controls (unchanged behavior, light chrome) ---------------------------

function LevelSelect({
  level,
  language,
  onChange,
  onPrefetch,
}: {
  level: string;
  language: string;
  onChange: (l: string) => void;
  onPrefetch: () => void;
}) {
  const t = useTranslations("learn");
  const lang = t(`feed.langName.${language}`);
  return (
    <select
      value={level}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onPrefetch}
      onPointerDown={onPrefetch}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052] max-lg:py-3"
      aria-label={t("feed.levelAriaLabel", { lang })}
      title={t("feed.levelTitle", { lang })}
    >
      {LEVELS.map((l) => (
        <option key={l} value={l}>
          {l}
        </option>
      ))}
    </select>
  );
}

export function LanguageSelect({
  language,
  onChange,
  onPrefetch,
}: {
  language: string;
  onChange: (c: string) => void;
  onPrefetch?: () => void;
}) {
  const t = useTranslations("learn");
  return (
    <select
      value={language}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onPrefetch}
      onPointerDown={onPrefetch}
      className="flex-none rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none transition-colors focus:border-[#5D7052] max-lg:py-3"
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
      className="flex min-h-11 min-w-11 flex-none items-center justify-center rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-2.5 text-[#5D7052] transition-colors hover:border-[#5D7052]/50 disabled:opacity-50"
    >
      <HugeiconsIcon icon={Refresh01Icon} size={18} strokeWidth={2} className={cn(spinning && "animate-spin")} aria-hidden />
    </button>
  );
}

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
        "no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 transition-opacity max-lg:snap-x",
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
        "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors max-lg:py-2.5 max-lg:snap-start",
        active
          ? "border-[#5D7052] bg-[#5D7052] text-white"
          : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/50",
      )}
    >
      {label}
    </button>
  );
}

// --- Loading / empty (light chrome, portal-shaped) --------------------------

function PortalSkeleton() {
  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <div className="aspect-[16/10] animate-pulse rounded-[1.5rem] bg-[#EDE8E1] sm:aspect-[16/9] lg:col-span-2 lg:aspect-auto lg:min-h-[380px]" />
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-[104px] animate-pulse rounded-[1.25rem] bg-[#F0EBE2] lg:flex-1",
                i >= 2 && "max-lg:hidden",
              )}
            />
          ))}
        </div>
      </div>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <div className="h-6 w-56 animate-pulse rounded bg-[#EDE8E1]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-[1.25rem] bg-[#FEFEFA] shadow-soft">
                <div className="aspect-[16/10] w-full animate-pulse bg-[#EDE8E1]" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-[#EDE8E1]" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[#EDE8E1]" />
                </div>
              </div>
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[1.5rem] bg-[#F0EBE2]" />
        </div>
        <div className="hidden space-y-4 lg:block">
          <div className="h-72 animate-pulse rounded-[1.5rem] bg-[#F0EBE2]" />
          <div className="h-40 animate-pulse rounded-[1.5rem] bg-[#F0EBE2]" />
        </div>
      </div>
    </div>
  );
}

function PreparingTopic({
  topic,
  slow,
  onRetry,
}: {
  topic: string;
  slow: boolean;
  onRetry: () => void;
}) {
  const t = useTranslations("learn");
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex min-w-0 items-start gap-3"
          role="status"
          aria-live="polite"
          aria-atomic="false"
        >
          <span className="story-search-effect" aria-hidden="true">
            <HugeiconsIcon
              icon={Search01Icon}
              size={20}
              strokeWidth={2}
              className="story-search-icon"
            />
          </span>
          <div className="min-w-0">
            <p className="break-words font-display text-lg font-bold text-[#2C2C24] sm:text-xl">
              {t("feed.preparingTitle", { topic })}
            </p>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[#65645C]">
              {t(slow ? "feed.preparingSlowBody" : "feed.preparingBody")}
            </p>
          </div>
        </div>
        {slow && (
          <button type="button" onClick={onRetry} className="submit-btn min-h-11 shrink-0">
            {t("feed.retryStories")}
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className={cn(
              "overflow-hidden rounded-[1.25rem] border border-[#E6E0D7] bg-[#FEFEFA]",
              index === 2 && "sm:hidden lg:block",
            )}
          >
            <div className="aspect-[16/9] bg-[#EDE8E1] motion-safe:animate-pulse" />
            <div className="space-y-2 p-4">
              <div className="h-3.5 w-4/5 rounded bg-[#E6E0D7] motion-safe:animate-pulse" />
              <div className="h-3.5 w-3/5 rounded bg-[#EEE9E2] motion-safe:animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedLoadError({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("learn");
  return (
    <div
      className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-5 py-10 text-center shadow-soft sm:px-8"
      role="alert"
    >
      <p className="font-display text-xl font-bold text-[#2C2C24]">{t("feed.loadErrorTitle")}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#65645C]">
        {t("feed.loadErrorBody")}
      </p>
      <button type="button" onClick={onRetry} className="submit-btn mt-5 min-h-11">
        {t("feed.retryStories")}
      </button>
    </div>
  );
}
