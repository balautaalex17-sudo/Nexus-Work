"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BookOpen, Lightbulb, Bookmark, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/landing/Reveal";
import {
  DEMO_ARTICLES,
  GHOST_ARTICLE_ID,
  GHOST_TARGET_WORD,
  resolveLocale,
  tokenize,
  type TopicKey,
} from "./demoData";
import { DemoFeed } from "./DemoFeed";
import { DemoReader, type OpenWord } from "./DemoReader";
import { DemoVocab } from "./DemoVocab";
import { DemoTalk } from "./DemoTalk";

// "Learn Showcase" — an interactive dashboard demo of the real Learn concept
// (news-feed language acquisition): a framed "app window" with 4 in-page
// tabs, preset data, zero server calls, zero AI. A ghost cursor self-demos
// the loop once on scroll-in, then hands control to the visitor (any
// pointerdown inside the frame cancels it instantly). A kangaroo mascot
// docked on the frame swaps pose reactively. Self-contained: no imports from
// src/lib/teaching/*, styling mirrors the real Learn UI without importing it.

type Tab = "feed" | "reader" | "vocabulary" | "talk";
type PoseKey = "read" | "think" | "pack" | "marked";

const TABS: Tab[] = ["feed", "reader", "vocabulary", "talk"];

const POSE_SPRITE: Record<PoseKey, { src: string; Icon: typeof BookOpen }> = {
  read: { src: "/mascot/hero-read.webp", Icon: BookOpen },
  think: { src: "/mascot/hero-think.webp", Icon: Lightbulb },
  pack: { src: "/mascot/hero-pack.webp", Icon: Bookmark },
  marked: { src: "/mascot/hero-marked.webp", Icon: Check },
};

const SPRITE_ASPECT = 0.7032; // frame cell w/h, from the consolidated hero sheet
const ARRIVE = 900; // cursor glide duration, matches the CSS transition below
const SAVE_FLASH_MS = 1600; // how long the "pack" pose holds after a save

// The ghost opens the bubble through the SAME state path a real tap uses, so
// its openWord.id must be the Reader's real token id — `h-<index>` over
// tokenize(headline), matching the headline occurrence the cursor glides to.
// A synthetic id would anchor no bubble.
const GHOST_WORD_ID = `h-${tokenize(
  (DEMO_ARTICLES.find((a) => a.id === GHOST_ARTICLE_ID) ?? DEMO_ARTICLES[0]).headline,
).findIndex((tok) => tok.word === GHOST_TARGET_WORD)}`;

interface CursorState {
  x: number;
  y: number;
  visible: boolean;
  tapping: boolean;
}

export function LearnShowcase() {
  const t = useTranslations("landing");
  const locale = resolveLocale(useLocale());

  const [tab, setTab] = useState<Tab>("feed");
  const [articleId, setArticleId] = useState<TopicKey>(GHOST_ARTICLE_ID);
  const [openWord, setOpenWord] = useState<OpenWord | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [saveFlash, setSaveFlash] = useState(false);
  const [cursor, setCursor] = useState<CursorState>({ x: 0, y: 0, visible: false, tapping: false });
  const [nudgeVisible, setNudgeVisible] = useState(false);
  const [inView, setInView] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const hasStartedRef = useRef(false);
  const interactedRef = useRef(false); // read inside the IO callback, which must never see a stale closure
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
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

  // The narration strip explains the current step/idea. Derived from the same
  // state the ghost drives, so auto-play and free exploration share captions.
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

  const clearGhostTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const saveWord = useCallback((word: string) => {
    setSaved((prev) => (prev.includes(word) ? prev : [...prev, word]));
    setSaveFlash(true);
    if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    saveFlashTimerRef.current = setTimeout(() => setSaveFlash(false), SAVE_FLASH_MS);
  }, []);

  const openWordAt = useCallback((id: string, word: string, flip: boolean) => {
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

  // A stale open bubble from a previous tab never leaks into pose/rendering.
  useEffect(() => {
    if (tab !== "reader") setOpenWord(null);
  }, [tab]);

  const cancelGhost = useCallback(() => {
    if (interactedRef.current) return;
    interactedRef.current = true;
    clearGhostTimers();
    setCursor((c) => ({ ...c, visible: false }));
    setNudgeVisible(false); // the visitor is already trying it — the invitation is done
  }, [clearGhostTimers]);

  const rectFor = useCallback((selector: string) => {
    const frame = frameRef.current;
    const el = frame?.querySelector<HTMLElement>(selector);
    if (!frame || !el) return null;
    const f = frame.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2 };
  }, []);

  const runGhostScript = useCallback(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let t0 = 0;
    const step = (delayMs: number, fn: () => void) => {
      t0 += delayMs;
      timers.push(setTimeout(fn, t0));
    };
    const glideTo = (selector: string) => {
      const r = rectFor(selector);
      if (r) setCursor((c) => ({ ...c, x: r.x, y: r.y }));
    };
    const tapPulse = (after: () => void) => {
      setCursor((c) => ({ ...c, tapping: true }));
      timers.push(
        setTimeout(() => {
          setCursor((c) => ({ ...c, tapping: false }));
          after();
        }, 220),
      );
    };

    setCursor({ x: 28, y: 12, visible: false, tapping: false });

    // Deliberately unhurried (~16.5s total): each beat leaves time to read the
    // narration strip before the cursor moves on.
    step(400, () => setCursor((c) => ({ ...c, visible: true }))); // cursor fades in near the doorway
    step(1200, () => glideTo('[data-ld-target="feed-card"]')); // let the feed + caption breathe, then head for the hero
    step(ARRIVE + 500, () => tapPulse(() => setTab("reader"))); // arrive, hover a beat, tap -> Reader opens
    step(1800, () => glideTo(`[data-ld-word="${GHOST_TARGET_WORD}"]`)); // time to read the reader caption, then aim at the word
    step(ARRIVE + 400, () => tapPulse(() => setOpenWord({ id: GHOST_WORD_ID, word: GHOST_TARGET_WORD, flip: false })));
    step(2600, () => glideTo('[data-ld-target="save-button"]')); // linger on the translation, then glide to Save
    step(ARRIVE + 300, () => tapPulse(() => saveWord(GHOST_TARGET_WORD))); // tap Save -> counter ticks
    step(1600, () => setOpenWord(null)); // watch the counter + kangaroo, then the bubble closes
    step(900, () => glideTo('[data-ld-target="tab-vocabulary"]')); // glide to the Vocabulary tab
    step(ARRIVE + 300, () => tapPulse(() => setTab("vocabulary"))); // tap -> the saved word is there
    step(2400, () => setNudgeVisible(true)); // dwell on the vocabulary idea, then the nudge fades in
    step(600, () => setCursor((c) => ({ ...c, visible: false }))); // cursor fades out, control handed over

    timersRef.current = timers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rectFor, saveWord]);

  // Ghost self-demo: starts once, the first time the frame scrolls into view.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const isIn = Boolean(entry?.isIntersecting);
        setInView(isIn);
        if (isIn && !hasStartedRef.current && !interactedRef.current) {
          hasStartedRef.current = true;
          runGhostScript();
        }
      },
      { threshold: 0.35, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      clearGhostTimers();
      if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
    },
    [clearGhostTimers],
  );

  return (
    <div>
      <Reveal className="relative mx-auto mb-8 w-fit max-w-2xl px-3 text-center md:mb-10">
        <p className="eyebrow">{t("learnDemo.eyebrow")}</p>
        <h2 className="mt-2 font-display text-[26px] font-bold leading-[1.14] tracking-tight text-[#2C2C24] md:text-[36px]">
          {t("learnDemo.heading")}
        </h2>
        <p className="lede mx-auto mt-3 text-[15px] md:text-base">{t("learnDemo.lede")}</p>
      </Reveal>

      <Reveal delay={0.12}>
        <div className="relative mx-auto max-w-5xl">
          {/* Mobile: mascot sits above the frame, centered, in normal flow. */}
          <div className="mb-3 flex justify-center md:hidden">
            <Mascot pose={pose} animate={inView} width={64} />
          </div>

          <div
            ref={frameRef}
            onPointerDownCapture={cancelGhost}
            className="relative rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft"
          >
            {/* Desktop: mascot overlaps the frame's top-right border. */}
            <div className="pointer-events-none absolute -top-9 right-6 z-10 hidden md:block">
              <Mascot pose={pose} animate={inView} width={92} />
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
                      data-ld-target={key === "vocabulary" ? "tab-vocabulary" : undefined}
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
              {/* md:mr-28 clears the mascot docked at the frame's top-right (right-6 + 92px wide). */}
              <span className="whitespace-nowrap rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052] md:mr-28">
                {t("learnDemo.wordsSaved", { count: saved.length })}
              </span>
            </div>

            {/* Narration — explains the current step and the idea behind it. */}
            <div className="flex items-start gap-2.5 border-b border-[#EFE9DE] bg-[#FBFAF4] px-4 py-2.5 sm:px-6 md:pr-36">
              <Lightbulb size={16} weight="fill" color="#C18C5D" aria-hidden className="mt-0.5 flex-none" />
              <p key={captionKey} className="ld-pose-in m-0 text-[13px] font-medium leading-snug text-[#65645C] sm:text-sm">
                {t(`learnDemo.captions.${captionKey}`)}
              </p>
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

            {nudgeVisible && (
              <div className="ld-nudge pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-xs font-bold text-[#5D7052] shadow-soft">
                {t("learnDemo.tryIt")}
              </div>
            )}

            <GhostCursor cursor={cursor} />
          </div>
        </div>
      </Reveal>
    </div>
  );
}

function GhostCursor({ cursor }: { cursor: CursorState }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 z-30"
      style={
        {
          transform: `translate(${cursor.x - 7}px, ${cursor.y - 7}px)`,
          opacity: cursor.visible ? 1 : 0,
          transition: "transform 0.9s var(--ease-out), opacity 0.4s var(--ease-out)",
        } as CSSProperties
      }
    >
      {/* Tap scale lives on the dot with its own FAST transition — sharing the
          wrapper's 0.9s glide transition would make the tap read mushy. */}
      <span
        className="relative block h-3.5 w-3.5 rounded-full border-2 border-white bg-[#2C2C24] shadow-[0_2px_6px_rgba(44,44,36,0.35)]"
        style={{
          transform: cursor.tapping ? "scale(0.75)" : "scale(1)",
          transition: "transform 0.15s var(--ease-out)",
        }}
      >
        {cursor.tapping && <span className="ld-cursor-pulse pointer-events-none absolute -inset-1.5 rounded-full bg-[#5D7052]/45" />}
      </span>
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
