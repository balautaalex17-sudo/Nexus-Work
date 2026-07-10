"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Lightbulb, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/landing/Reveal";
import { Highlighter } from "@/components/landing/Highlighter";
import { demoOpenAction, demoSearchAction } from "@/actions/landingDemo";
import {
  DEMO_ARTICLES,
  GENERIC_TALK,
  PRESET_LEVEL,
  resolveLocale,
  type LiveArticleContent,
  type LiveDemoArticle,
  type ShowcaseStory,
} from "./demoData";
import { DemoFeed, type SearchState } from "./DemoFeed";
import { DemoReader, type OpenWord, type ReaderView } from "./DemoReader";
import { DemoVocab, type SavedWord } from "./DemoVocab";
import { DemoTalk } from "./DemoTalk";
import { DemoTeaser } from "./DemoTeaser";
import { Mascot, type PoseKey } from "./Mascot";

// "Learn Showcase" — a hands-on dashboard demo of the real Learn concept
// (news-feed language acquisition), running on REAL content: the feed preloads
// from the shared leveled_articles bank (server prop), the search box searches
// real news, and tap-to-gloss uses the bank's shared gloss cache — all through
// guarded public actions on the cheapest model. When the bank is thin or an
// action is unavailable, everything degrades to the 3 preset stories, so the
// demo never breaks. Nothing is automated: a "live demo" badge invites the
// visitor to drive, a numbered step strip shows the loop with the current step
// highlighted, and a caption explains the idea behind the current step. A
// kangaroo mascot docked on the frame swaps pose reactively.

type Tab = "feed" | "reader" | "vocabulary" | "talk";
type StepKey = "open" | "tap" | "save" | "review";

const TABS: Tab[] = ["feed", "reader", "vocabulary", "talk"];

const SAVE_FLASH_MS = 1600; // how long the "pack" pose holds after a save

function presetStories(): ShowcaseStory[] {
  return DEMO_ARTICLES.map((a) => ({
    id: a.id,
    live: false,
    topicKey: a.topicKey,
    image: a.image,
    headline: a.headline,
    source: "",
    minutes: 1,
    level: PRESET_LEVEL,
  }));
}

function liveToStory(a: LiveDemoArticle): ShowcaseStory {
  return {
    id: a.id,
    live: true,
    topicLabel: a.topicLabel,
    image: a.image,
    headline: a.headline,
    source: a.source,
    minutes: a.minutes,
    level: a.level,
  };
}

export function LearnShowcase({ initialLive }: { initialLive?: LiveDemoArticle[] | null }) {
  const t = useTranslations("landing");
  const locale = resolveLocale(useLocale());

  const initialStories = useMemo<ShowcaseStory[]>(() => {
    const live = (initialLive ?? []).map(liveToStory);
    return live.length >= 3 ? live : presetStories();
  }, [initialLive]);

  const [stories, setStories] = useState<ShowcaseStory[]>(initialStories);
  const [activeId, setActiveId] = useState<string>(initialStories[0].id);
  const [expanded, setExpanded] = useState(false);
  const [openWord, setOpenWord] = useState<OpenWord | null>(null);
  const [saved, setSaved] = useState<SavedWord[]>([]);
  const [saveFlash, setSaveFlash] = useState(false);
  const [inView, setInView] = useState(false);
  const [searchState, setSearchState] = useState<SearchState>("idle");
  // Live reader content, one entry per opened bank article (level+gloss cached
  // on the shared row server-side; cached here per session client-side).
  const [contentById, setContentById] = useState<Record<string, LiveArticleContent>>({});
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());
  // Step-strip progress — which parts of the loop the visitor has already done.
  const [openedStory, setOpenedStory] = useState(false);
  const [glossedOnce, setGlossedOnce] = useState(false);
  const [visitedVocab, setVisitedVocab] = useState(false);

  const [tab, setTab] = useState<Tab>("feed");
  const frameRef = useRef<HTMLDivElement>(null);
  // The persistent teaser+frame wrapper — the scroll-after-expand target, so
  // the teaser header stays in view (not scrolled off) once the demo opens.
  const shellRef = useRef<HTMLDivElement>(null);
  const saveFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadingIdsRef = useRef<Set<string>>(new Set());
  // Bumped on every expand so an in-flight fetch from a prior session can't
  // write stale content into a freshly-reset one (see loadLive/handleExpand).
  const sessionRef = useRef(0);

  const story = stories.find((s) => s.id === activeId) ?? stories[0];
  const preset = story.live ? undefined : DEMO_ARTICLES.find((a) => a.id === story.id);

  const readerView: ReaderView | null = preset
    ? {
        headline: preset.headline,
        paragraphs: [preset.body],
        keyPoints: preset.keyPoints,
        glosses: undefined,
        image: preset.image,
        sourceLabel: t("learnDemo.demoByline"),
        minutes: 1,
        level: PRESET_LEVEL,
      }
    : contentById[story.id]
      ? {
          headline: contentById[story.id].headline,
          paragraphs: contentById[story.id].paragraphs,
          keyPoints: contentById[story.id].keyPoints,
          glosses: contentById[story.id].glosses,
          image: contentById[story.id].image,
          sourceLabel: story.source,
          minutes: contentById[story.id].minutes,
          level: contentById[story.id].level,
        }
      : null;
  const readerFailed = story.live && failedIds.has(story.id);

  const pose: PoseKey = saveFlash
    ? "pack"
    : tab === "talk"
      ? "marked"
      : tab === "vocabulary"
        ? "pack"
        : tab === "reader" && openWord
          ? "think"
          : "read";

  // The caption explains the current step/idea, derived from the same state
  // the visitor drives — it always matches what is on screen.
  const captionKey = saveFlash
    ? "saved"
    : tab === "talk"
      ? "talk"
      : tab === "vocabulary"
        ? "vocabulary"
        : tab === "reader"
          ? openWord
            ? "gloss"
            : "reader"
          : "feed";

  const saveWord = useCallback((word: string, gloss: string) => {
    setSaved((prev) => (prev.some((s) => s.word === word) ? prev : [...prev, { word, gloss }]));
    setSaveFlash(true);
    if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    saveFlashTimerRef.current = setTimeout(() => setSaveFlash(false), SAVE_FLASH_MS);
  }, []);

  const openWordAt = useCallback((id: string, word: string, flip: boolean) => {
    setGlossedOnce(true);
    setOpenWord((prev) => (prev?.id === id ? null : { id, word, flip }));
  }, []);

  /** Fetch a live article's leveled body + glosses (once per article). A
   *  fetch started before a collapse can still resolve after a later
   *  re-expand resets the demo's state — the session token guards against
   *  that stale result overwriting the fresh session. */
  const loadLive = useCallback(
    (id: string) => {
      if (loadingIdsRef.current.has(id)) return;
      loadingIdsRef.current.add(id);
      const session = sessionRef.current;
      setFailedIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      demoOpenAction(id, locale)
        .then((content) => {
          if (session !== sessionRef.current) return;
          if (content) setContentById((prev) => ({ ...prev, [id]: content }));
          else setFailedIds((prev) => new Set(prev).add(id));
        })
        .catch(() => {
          if (session !== sessionRef.current) return;
          setFailedIds((prev) => new Set(prev).add(id));
        })
        .finally(() => loadingIdsRef.current.delete(id));
    },
    [locale],
  );

  const handleExpand = useCallback(() => {
    // Re-expanding always starts fresh, regardless of how the demo was left
    // before a previous collapse (per spec: state is discarded on collapse).
    if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    sessionRef.current += 1;
    loadingIdsRef.current.clear();
    setStories(initialStories);
    setActiveId(initialStories[0].id);
    setOpenWord(null);
    setSaved([]);
    setSaveFlash(false);
    setSearchState("idle");
    setContentById({});
    setFailedIds(new Set());
    setOpenedStory(false);
    setGlossedOnce(false);
    setVisitedVocab(false);
    setTab("feed");
    setExpanded(true);
  }, [initialStories]);

  const handleCollapse = useCallback(() => setExpanded(false), []);

  const selectTopic = useCallback((id: string) => {
    setActiveId(id);
    setOpenWord(null);
  }, []);

  const openArticle = useCallback(
    (id: string) => {
      setActiveId(id);
      setOpenWord(null);
      setTab("reader");
      const target = stories.find((s) => s.id === id);
      if (target?.live && !contentById[id]) loadLive(id);
    },
    [stories, contentById, loadLive],
  );

  const retryOpen = useCallback(() => {
    if (story.live) loadLive(story.id);
  }, [story, loadLive]);

  const runSearch = useCallback(
    (query: string) => {
      setSearchState("searching");
      // Search the same bank partition the demo is showing (level from the
      // current stories; the preset fallback searches at the preset level).
      demoSearchAction(query, stories[0]?.level ?? PRESET_LEVEL)
        .then((res) => {
          if (!res.ok) return setSearchState("failed");
          if (res.items.length === 0) return setSearchState("empty");
          const mapped = res.items.map(liveToStory);
          setStories(mapped);
          setActiveId(mapped.find((s) => s.image)?.id ?? mapped[0].id);
          setOpenWord(null);
          setSearchState("idle");
        })
        .catch(() => setSearchState("failed"));
    },
    [stories],
  );

  // Track which loop steps the visitor has reached; a stale open bubble from a
  // previous tab never leaks into pose/rendering.
  useEffect(() => {
    if (tab === "reader") setOpenedStory(true);
    else setOpenWord(null);
    if (tab === "vocabulary") setVisitedVocab(true);
  }, [tab]);

  // The four-step instruction strip: active = where the visitor is right now,
  // done = the action has genuinely happened (honest progress, like the counter).
  const steps: { key: StepKey; done: boolean; active: boolean }[] = [
    { key: "open", done: openedStory, active: tab === "feed" },
    { key: "tap", done: glossedOnce, active: tab === "reader" && !openWord },
    { key: "save", done: saved.length > 0, active: tab === "reader" && Boolean(openWord) },
    { key: "review", done: visitedVocab && saved.length > 0, active: tab === "vocabulary" },
  ];

  // The mascot's sprite/breathe loops only run while the frame is on screen.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.15,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // After expanding, pull the teaser+frame shell up so the tab bar isn't
  // stranded below the fold — the persistent teaser header stays in view at
  // the top. Only fires when the shell's top is meaningfully below the nav (a
  // simple heuristic, not a pixel-perfect nav measurement). Timed to run just
  // after the .ld-collapse height transition (350ms) finishes.
  useEffect(() => {
    if (!expanded) return;
    const NAV_CLEARANCE = 96;
    const timer = setTimeout(() => {
      const el = shellRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top > NAV_CLEARANCE + 40) {
        window.scrollTo({ top: window.scrollY + rect.top - NAV_CLEARANCE, behavior: "smooth" });
      }
    }, 380);
    return () => clearTimeout(timer);
  }, [expanded]);

  useEffect(
    () => () => {
      if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    },
    [],
  );

  return (
    <div>
      <Reveal className="relative mx-auto mb-8 w-fit max-w-2xl px-3 text-center md:mb-10">
        <p className="eyebrow">{t("learnDemo.eyebrow")}</p>
        <h2 className="mt-2 font-display text-[26px] font-bold leading-[1.14] tracking-tight text-[#2C2C24] md:text-[36px]">
          {t.rich("learnDemo.heading", {
            hl: (chunks) => <Highlighter>{chunks}</Highlighter>,
          })}
        </h2>
        <p className="lede mx-auto mt-3 text-[15px] md:text-base">{t("learnDemo.lede")}</p>
        {/* Says out loud that this is a live demo the visitor should drive. */}
        <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#5D7052]/25 bg-[#5D7052]/10 px-4 py-1.5 text-[13px] font-bold text-[#5D7052]">
          <span className="relative flex h-2 w-2" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5D7052] opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5D7052]" />
          </span>
          {t("learnDemo.demoBadge")}
        </span>
      </Reveal>

      <Reveal delay={0.12}>
        {/* Full Section width — the demo is the star of this band once expanded. */}
        <div ref={shellRef} className="relative mx-auto">
          {/* Persistent header: the teaser card stays put whether the demo is
              open or closed and doubles as the expand/collapse toggle — its
              chevron points down when closed and rotates up when open (the
              "pull the demo back up" control). */}
          <DemoTeaser expanded={expanded} onToggle={expanded ? handleCollapse : handleExpand} />

          {/* The relative wrapper anchors the desktop mascot to the frame's
              top-right corner but OUTSIDE the ld-collapse below — that collapse
              wrapper's overflow:hidden (needed for the height animation) would
              otherwise clip the mascot back over the content instead of letting
              it hang off the outer edge, to the side. */}
          <div className="relative">
          {/* Desktop: the mascot perches on the frame's OUTER top-right corner,
              hanging off the right edge to the side (only while expanded so it
              never floats over the collapsed teaser). */}
          {expanded && (
            <div className="pointer-events-none absolute -right-6 top-0 z-20 hidden md:block">
              <Mascot pose={pose} animate={inView} width={78} />
            </div>
          )}
          {/* Full interactive frame — expands below the persistent teaser; `inert`
              while collapsed so its controls drop out of the tab order and the
              a11y tree while the CSS collapse animates it to zero height. */}
          <div className={cn("ld-collapse", expanded && "open")} inert={!expanded}>
            {/* pt gap only shows when expanded (it collapses to 0 with the row). */}
            <div className="pt-6 md:pt-8">
              {/* Mobile: mascot sits above the frame, centered, in normal flow. */}
              <div className="mb-3 flex justify-center md:hidden">
                <Mascot pose={pose} animate={inView} width={72} />
              </div>

              <div ref={frameRef} className="relative rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
                <div className="flex flex-col gap-3 border-b border-[#EFE9DE] p-3 sm:p-4 md:pr-24">
                  {/* Segmented control cloned from LearnSectionTabs (the real Learn nav). */}
                  <div
                    role="tablist"
                    aria-label={t("learnDemo.tabsAriaLabel")}
                    className="flex w-fit max-w-full items-center gap-1 overflow-x-auto no-scrollbar max-lg:snap-x rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-1 shadow-soft"
                  >
                    {TABS.map((key) => {
                      const active = tab === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setTab(key)}
                          className={cn(
                            "whitespace-nowrap rounded-full px-4 py-1.5 max-lg:!py-2.5 max-lg:flex-none text-sm font-semibold transition-colors",
                            active ? "bg-[#5D7052] text-white" : "text-[#45403A] hover:text-[#2C2C24]",
                          )}
                        >
                          {t(`learnDemo.tabs.${key}`)}
                        </button>
                      );
                    })}
                  </div>
                  {/* Collapse now lives in the persistent teaser header above
                      (its chevron rotates up), so the frame header only carries
                      the words-saved counter. */}
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="whitespace-nowrap rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052]">
                      {t("learnDemo.wordsSaved", { count: saved.length })}
                    </span>
                  </div>
                </div>

                {/* Instructions: the numbered loop with the current step lit, plus a
                    caption explaining the idea behind the step the visitor is on. */}
                <div className="border-b border-[#EFE9DE] bg-[#FBFAF4] px-4 py-3.5 sm:px-6">
                  <ol className="ld-steps m-0 flex list-none flex-wrap items-center gap-x-1 gap-y-2 p-0">
                    {steps.map((s, i) => (
                      <li key={s.key} className="flex items-center">
                        <span className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] font-extrabold transition-colors duration-300",
                              s.active
                                ? "ld-step-dot-active bg-[#5D7052] text-white"
                                : s.done
                                  ? "bg-[#5D7052]/15 text-[#5D7052]"
                                  : "border border-[#DED8CF] bg-[#FEFEFA] text-[#A6A192]",
                            )}
                          >
                            {s.done && !s.active ? <Check size={11} weight="bold" aria-hidden /> : i + 1}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-bold transition-colors duration-300",
                              s.active ? "text-[#2C2C24]" : s.done ? "text-[#5D7052]" : "text-[#8A857A]",
                            )}
                          >
                            {t(`learnDemo.steps.${s.key}`)}
                          </span>
                        </span>
                        {i < steps.length - 1 && (
                          <span
                            aria-hidden
                            className={cn(
                              "ld-step-rule mx-2.5 hidden h-px w-6 flex-none sm:block",
                              s.done ? "bg-[#5D7052]/45" : "bg-[#DED8CF]",
                            )}
                          />
                        )}
                      </li>
                    ))}
                  </ol>
                  <div className="ld-caption-card mt-2.5 flex items-start gap-2.5 rounded-xl border border-[#EFE9DE] bg-[#FEFEFA]/70 px-3 py-2.5">
                    <Lightbulb size={16} weight="fill" color="#C18C5D" aria-hidden className="mt-0.5 flex-none" />
                    <p key={captionKey} className="ld-pose-in m-0 text-[13px] font-medium leading-snug text-[#65645C] sm:text-sm">
                      {t(`learnDemo.captions.${captionKey}`)}
                    </p>
                  </div>
                </div>

                <div className="ld-stage relative p-4 sm:p-6 md:p-8">
                  {tab === "feed" && (
                    <DemoFeed
                      stories={stories}
                      activeId={story.id}
                      searchState={searchState}
                      onSelectTopic={selectTopic}
                      onOpenArticle={openArticle}
                      onSearch={runSearch}
                    />
                  )}
                  {tab === "reader" && (
                    <DemoReader
                      view={readerView}
                      failed={readerFailed}
                      locale={locale}
                      openWord={openWord}
                      savedWords={saved.map((s) => s.word)}
                      onOpenWord={openWordAt}
                      onSave={saveWord}
                      onRetry={retryOpen}
                    />
                  )}
                  {tab === "vocabulary" && (
                    <div className="mx-auto max-w-3xl">
                      <DemoVocab saved={saved} />
                    </div>
                  )}
                  {tab === "talk" && (
                    <div className="mx-auto max-w-2xl">
                      <DemoTalk key={story.id} talk={preset?.talk ?? GENERIC_TALK} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
