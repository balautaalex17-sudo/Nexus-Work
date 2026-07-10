"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BookOpen, Lightbulb, Bookmark, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/landing/Reveal";
import { DEMO_ARTICLES, resolveLocale, type TopicKey } from "./demoData";
import { DemoFeed } from "./DemoFeed";
import { DemoReader, type OpenWord } from "./DemoReader";
import { DemoVocab } from "./DemoVocab";
import { DemoTalk } from "./DemoTalk";

// "Learn Showcase" — a hands-on dashboard demo of the real Learn concept
// (news-feed language acquisition): a framed "app window" with 4 in-page
// tabs, preset data, zero server calls, zero AI. Nothing is automated — a
// "live demo" badge invites the visitor to drive it themselves, a numbered
// step strip shows the loop (open → tap → save → review) with the current
// step highlighted, and a caption line explains the idea behind whatever the
// visitor is doing right now. A kangaroo mascot docked on the frame swaps
// pose reactively. Self-contained: no imports from src/lib/teaching/*,
// styling mirrors the real Learn UI without importing it.

type Tab = "feed" | "reader" | "vocabulary" | "talk";
type PoseKey = "read" | "think" | "pack" | "marked";
type StepKey = "open" | "tap" | "save" | "review";

const TABS: Tab[] = ["feed", "reader", "vocabulary", "talk"];

const POSE_SPRITE: Record<PoseKey, { src: string; Icon: typeof BookOpen }> = {
  read: { src: "/mascot/hero-read.webp", Icon: BookOpen },
  think: { src: "/mascot/hero-think.webp", Icon: Lightbulb },
  pack: { src: "/mascot/hero-pack.webp", Icon: Bookmark },
  marked: { src: "/mascot/hero-marked.webp", Icon: Check },
};

const SPRITE_ASPECT = 0.7032; // frame cell w/h, from the consolidated hero sheet
const SAVE_FLASH_MS = 1600; // how long the "pack" pose holds after a save

export function LearnShowcase() {
  const t = useTranslations("landing");
  const locale = resolveLocale(useLocale());

  const [tab, setTab] = useState<Tab>("feed");
  const [articleId, setArticleId] = useState<TopicKey>(DEMO_ARTICLES[0].id);
  const [openWord, setOpenWord] = useState<OpenWord | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [saveFlash, setSaveFlash] = useState(false);
  const [inView, setInView] = useState(false);
  // Step-strip progress — which parts of the loop the visitor has already done.
  const [openedStory, setOpenedStory] = useState(false);
  const [glossedOnce, setGlossedOnce] = useState(false);
  const [visitedVocab, setVisitedVocab] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const saveFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const article = DEMO_ARTICLES.find((a) => a.id === articleId) ?? DEMO_ARTICLES[0];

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

  const saveWord = useCallback((word: string) => {
    setSaved((prev) => (prev.includes(word) ? prev : [...prev, word]));
    setSaveFlash(true);
    if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    saveFlashTimerRef.current = setTimeout(() => setSaveFlash(false), SAVE_FLASH_MS);
  }, []);

  const openWordAt = useCallback((id: string, word: string, flip: boolean) => {
    setGlossedOnce(true);
    setOpenWord((prev) => (prev?.id === id ? null : { id, word, flip }));
  }, []);

  const selectTopic = useCallback((id: TopicKey) => {
    setArticleId(id);
    setOpenWord(null);
  }, []);

  const openArticle = useCallback((id: TopicKey) => {
    setArticleId(id);
    setOpenWord(null);
    setTab("reader");
  }, []);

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
          {t("learnDemo.heading")}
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
        {/* Full Section width (max-w-7xl) — the demo is the star of this band. */}
        <div className="relative mx-auto">
          {/* Mobile: mascot sits above the frame, centered, in normal flow. */}
          <div className="mb-3 flex justify-center md:hidden">
            <Mascot pose={pose} animate={inView} width={72} />
          </div>

          <div ref={frameRef} className="relative rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
            {/* Desktop: mascot overlaps the frame's top-right border. */}
            <div className="pointer-events-none absolute -top-10 right-6 z-10 hidden md:block">
              <Mascot pose={pose} animate={inView} width={104} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE9DE] p-3 sm:p-4">
              {/* Segmented control cloned from LearnSectionTabs (the real Learn nav). */}
              <div
                role="tablist"
                aria-label={t("learnDemo.tabsAriaLabel")}
                className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-1 shadow-soft"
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
                        "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                        active ? "bg-[#5D7052] text-white" : "text-[#45403A] hover:text-[#2C2C24]",
                      )}
                    >
                      {t(`learnDemo.tabs.${key}`)}
                    </button>
                  );
                })}
              </div>
              {/* md:mr-32 clears the mascot docked at the frame's top-right (right-6 + 104px wide). */}
              <span className="whitespace-nowrap rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052] md:mr-32">
                {t("learnDemo.wordsSaved", { count: saved.length })}
              </span>
            </div>

            {/* Instructions: the numbered loop with the current step lit, plus a
                caption explaining the idea behind the step the visitor is on. */}
            <div className="border-b border-[#EFE9DE] bg-[#FBFAF4] px-4 py-3 sm:px-6 md:pr-40">
              <ol className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-1.5 p-0">
                {steps.map((s, i) => (
                  <li key={s.key} className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] font-extrabold",
                        s.active
                          ? "bg-[#5D7052] text-white"
                          : s.done
                            ? "bg-[#5D7052]/15 text-[#5D7052]"
                            : "border border-[#DED8CF] bg-[#FEFEFA] text-[#A6A192]",
                      )}
                    >
                      {s.done && !s.active ? <Check size={11} weight="bold" aria-hidden /> : i + 1}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-bold",
                        s.active ? "text-[#2C2C24]" : s.done ? "text-[#5D7052]" : "text-[#8A857A]",
                      )}
                    >
                      {t(`learnDemo.steps.${s.key}`)}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex items-start gap-2.5">
                <Lightbulb size={16} weight="fill" color="#C18C5D" aria-hidden className="mt-0.5 flex-none" />
                <p key={captionKey} className="ld-pose-in m-0 text-[13px] font-medium leading-snug text-[#65645C] sm:text-sm">
                  {t(`learnDemo.captions.${captionKey}`)}
                </p>
              </div>
            </div>

            <div className="relative p-4 sm:p-6 md:p-8">
              {tab === "feed" && (
                <DemoFeed
                  articles={DEMO_ARTICLES}
                  activeId={articleId}
                  onSelectTopic={selectTopic}
                  onOpenArticle={openArticle}
                />
              )}
              {tab === "reader" && (
                <DemoReader
                  article={article}
                  locale={locale}
                  openWord={openWord}
                  saved={saved}
                  onOpenWord={openWordAt}
                  onSave={saveWord}
                />
              )}
              {tab === "vocabulary" && (
                <div className="mx-auto max-w-3xl">
                  <DemoVocab saved={saved} locale={locale} />
                </div>
              )}
              {tab === "talk" && (
                <div className="mx-auto max-w-2xl">
                  <DemoTalk key={articleId} article={article} />
                </div>
              )}
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}

function Mascot({ pose, animate, width }: { pose: PoseKey; animate: boolean; width: number }) {
  const [ok, setOk] = useState(true);
  const cfg = POSE_SPRITE[pose];

  if (!ok) {
    const Icon = cfg.Icon;
    return (
      <div
        aria-hidden
        className="flex items-center justify-center rounded-full border border-[#DED8CF] bg-[#F5F1E6]"
        style={{ width, height: width }}
      >
        <Icon size={Math.round(width * 0.44)} weight="regular" color="#5D7052" />
      </div>
    );
  }

  return (
    <div key={pose} aria-hidden className="ld-pose-in" style={{ width, aspectRatio: SPRITE_ASPECT }}>
      <div className={cn("h-full w-full overflow-hidden", animate && "ld-breathe")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: steps() clip needs a raw <img>, onError swaps the icon fallback */}
        <img
          src={cfg.src}
          alt=""
          onError={() => setOk(false)}
          className={cn("block h-full", animate && "ld-sprite-anim")}
          style={{ width: "200%", maxWidth: "none" }}
        />
      </div>
    </div>
  );
}
