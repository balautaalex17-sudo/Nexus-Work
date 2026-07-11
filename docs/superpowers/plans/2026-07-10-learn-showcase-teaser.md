# Learn Showcase Compact Teaser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Collapse the landing page's "Learn Showcase" interactive demo into a small, static teaser card by default (one real headline + one pre-glossed word, static kangaroo), with a "Try the Learn demo" button that expands it in place into today's full 4-tab experience, plus a "Collapse demo" control to shrink it back.

**Architecture:** A new `Mascot.tsx` module is extracted from `LearnShowcase.tsx` so the mascot sprite can be shared between the full frame and the new compact card. A new `DemoTeaser.tsx` renders the compact card from preset-only data (zero network dependency). `LearnShowcase.tsx` gains an `expanded` boolean and renders both the teaser and the full frame as siblings, each wrapped in a `.ld-collapse` container that reuses the existing FAQ accordion's `grid-template-rows: 0fr -> 1fr` CSS technique so exactly one is visible at a time with a smooth height transition.

**Tech Stack:** Next.js 15 App Router, TypeScript, Tailwind, next-intl. No test runner in this repo — verification is `npx tsc --noEmit`, `npm run i18n:check`, and a manual dev-server check.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-10-learn-showcase-teaser-design.md`
- The compact teaser must render entirely from preset data in `demoData.ts` — it must never trigger `demoOpenAction`/`demoSearchAction` (those only run once expanded, inside the existing full-frame code paths, unchanged).
- No new dependencies, no modal/dialog primitive, no new route.
- Motion in this repo is force-enabled site-wide via `src/lib/motion.ts` `prefersReducedMotion()` (currently hardcoded `return false`) — new CSS transitions still belong in the existing (currently inert) reduced-motion block in `globals.css`, matching how every other animated class in this file is structured, so the OS preference is honored automatically if that flag is ever reversed.
- After adding i18n keys, run `npm run i18n:check` to confirm all 4 locale catalogs stay in parity.
- Verify with `npx tsc --noEmit` after each task that touches `.tsx` files.

---

### Task 1: Extract the Mascot component

**Files:**
- Create: `src/components/landing/learn-demo/Mascot.tsx`
- Modify: `src/components/landing/learn-demo/LearnShowcase.tsx`

**Interfaces:**
- Produces: `Mascot({ pose, animate, width }: { pose: PoseKey; animate: boolean; width: number })` and `type PoseKey = "read" | "think" | "pack" | "marked"`, both exported from `./Mascot`.
- Consumes: nothing new (pure refactor — same behavior, new location).

- [ ] **Step 1: Create `Mascot.tsx`**

```tsx
"use client";

import { useState } from "react";
import { BookOpen, Lightbulb, Bookmark, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The Learn Showcase's reactive kangaroo mascot — a 4-pose sprite strip
// (read/think/pack/marked), shared by the full interactive demo frame and
// the compact teaser card so both use the exact same visual.

export type PoseKey = "read" | "think" | "pack" | "marked";

const POSE_SPRITE: Record<PoseKey, { src: string; Icon: typeof BookOpen }> = {
  read: { src: "/mascot/hero-read.webp", Icon: BookOpen },
  think: { src: "/mascot/hero-think.webp", Icon: Lightbulb },
  pack: { src: "/mascot/hero-pack.webp", Icon: Bookmark },
  marked: { src: "/mascot/hero-marked.webp", Icon: Check },
};

const SPRITE_ASPECT = 0.7032; // frame cell w/h, from the consolidated hero sheet

export function Mascot({ pose, animate, width }: { pose: PoseKey; animate: boolean; width: number }) {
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
```

- [ ] **Step 2: Remove the extracted code from `LearnShowcase.tsx`**

Three separate edits in `src/components/landing/learn-demo/LearnShowcase.tsx`:

**Edit 2a — imports.** Replace:

```tsx
import { BookOpen, Lightbulb, Bookmark, Check } from "@phosphor-icons/react/dist/ssr";
```

with:

```tsx
import { Lightbulb, Check } from "@phosphor-icons/react/dist/ssr";
```

and add a new import line right after `import { DemoTalk } from "./DemoTalk";`:

```tsx
import { Mascot, type PoseKey } from "./Mascot";
```

**Edit 2b — the type/const block.** Replace:

```tsx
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
```

with:

```tsx
type Tab = "feed" | "reader" | "vocabulary" | "talk";
type StepKey = "open" | "tap" | "save" | "review";

const TABS: Tab[] = ["feed", "reader", "vocabulary", "talk"];

const SAVE_FLASH_MS = 1600; // how long the "pack" pose holds after a save
```

**Edit 2c — remove the trailing `Mascot` function.** Delete this entire block from the end of the file (it currently follows the closing `}` of the `LearnShowcase` function):

```tsx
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
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors. (`useState` stays used elsewhere in `LearnShowcase.tsx`; `BookOpen`/`Bookmark` are no longer imported there since nothing else uses them.)

- [ ] **Step 4: Commit**

```bash
git add src/components/landing/learn-demo/Mascot.tsx src/components/landing/learn-demo/LearnShowcase.tsx
git commit -m "refactor(landing): extract Learn Showcase mascot into its own module

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 2: Add i18n keys for the teaser

**Files:**
- Modify: `messages/en/landing.json`
- Modify: `messages/ro/landing.json`
- Modify: `messages/es/landing.json`
- Modify: `messages/fr/landing.json`

**Interfaces:**
- Produces: three new keys inside each locale's `learnDemo` object — `teaserSubhead`, `teaserButton`, `collapseButton` — consumed by `DemoTeaser.tsx` (Task 4) and `LearnShowcase.tsx` (Task 5) via `t("learnDemo.teaserSubhead")` etc.

- [ ] **Step 1: Add the keys**

In each locale file, open the `"learnDemo"` object (same key structure across all 4 files — English is at `messages/en/landing.json:39`) and add these three keys anywhere inside it (JSON key order doesn't matter):

`messages/en/landing.json`:
```json
"teaserSubhead": "A real slice of the app — live articles, tap-to-translate, your own words saved.",
"teaserButton": "Try the Learn demo",
"collapseButton": "Collapse demo",
```

`messages/ro/landing.json`:
```json
"teaserSubhead": "O bucată reală din aplicație — articole live, traducere cu un tap, cuvintele tale salvate.",
"teaserButton": "Încearcă demo-ul Learn",
"collapseButton": "Restrânge demo-ul",
```

`messages/es/landing.json`:
```json
"teaserSubhead": "Un fragmento real de la app — artículos en vivo, traducción con un toque, tus propias palabras guardadas.",
"teaserButton": "Prueba la demo de Learn",
"collapseButton": "Contraer demo",
```

`messages/fr/landing.json`:
```json
"teaserSubhead": "Un vrai morceau de l'appli — articles en direct, traduction en un clic, tes propres mots enregistrés.",
"teaserButton": "Essayer la démo Learn",
"collapseButton": "Réduire la démo",
```

- [ ] **Step 2: Verify parity**

Run: `npm run i18n:check`
Expected: passes with no missing/extra keys reported for any locale.

- [ ] **Step 3: Commit**

```bash
git add messages/en/landing.json messages/ro/landing.json messages/es/landing.json messages/fr/landing.json
git commit -m "feat(landing): add i18n keys for the Learn Showcase teaser

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 3: Add the collapse/expand CSS

**Files:**
- Modify: `src/app/globals.css`

**Interfaces:**
- Produces: CSS classes `.ld-collapse` and `.ld-collapse.open`, consumed by `LearnShowcase.tsx` (Task 5).

- [ ] **Step 1: Add the `.ld-collapse` rules**

Find this existing block (immediately after the FAQ accordion's chevron styles):

```css
.faq-chevron.open {
  transform: rotate(180deg);
}
```

Replace it with:

```css
.faq-chevron.open {
  transform: rotate(180deg);
}

/* Learn Showcase collapse/expand — same 0fr -> 1fr technique as .faq-answer,
   applied to two siblings (teaser card / full frame) so exactly one is
   "open" at a time; the wrapper's own top edge never moves since both
   siblings start from the same position. */
.ld-collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.35s var(--ease-out);
}
.ld-collapse.open {
  grid-template-rows: 1fr;
}
.ld-collapse > div {
  overflow: hidden;
  opacity: 0;
  transition: opacity 0.25s var(--ease-out);
}
.ld-collapse.open > div {
  opacity: 1;
  transition-delay: 0.15s;
}
```

- [ ] **Step 2: Add the reduced-motion override**

Find this existing block (inside the `prefers-reduced-motion` media query, currently inert per the Global Constraints note above):

```css
  .faq-answer {
    transition: none;
  }
```

Replace it with:

```css
  .faq-answer {
    transition: none;
  }
  .ld-collapse,
  .ld-collapse > div {
    transition: none;
  }
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit` (unaffected, but confirms the task didn't break anything else)
Visually confirm no syntax errors by starting the dev server (`npm run dev`) and checking the terminal/log for CSS parse errors.

- [ ] **Step 4: Commit**

```bash
git add src/app/globals.css
git commit -m "feat(landing): add collapse/expand CSS for the Learn Showcase teaser

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 4: Create the compact teaser component

**Files:**
- Create: `src/components/landing/learn-demo/DemoTeaser.tsx`

**Interfaces:**
- Consumes: `DEMO_ARTICLES`, `GLOSSES`, `resolveLocale`, `tokenize` from `./demoData` (all already exported, unchanged); `Mascot` from `./Mascot` (Task 1); `Button` from `@/components/ui/Button` (existing, unchanged).
- Produces: `DemoTeaser({ onExpand }: { onExpand: () => void })`, consumed by `LearnShowcase.tsx` (Task 5).

- [ ] **Step 1: Create `DemoTeaser.tsx`**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { DEMO_ARTICLES, GLOSSES, resolveLocale, tokenize } from "./demoData";
import { Mascot } from "./Mascot";

// The Learn Showcase's collapsed default state: a small, static preview that
// demonstrates the core "tap a word" mechanic (one gloss bubble, already
// open) without shipping the full interactive frame or touching the network.
// Renders from the preset demo data only — must always work, first paint,
// zero AI/network dependency (this is the very first thing visitors see).

const TEASER_ARTICLE = DEMO_ARTICLES[0]; // Mars headline — "ancient" is glossed
const TEASER_WORD = "ancient";
const BUBBLE_DELAY_MS = 500;

export function DemoTeaser({ onExpand }: { onExpand: () => void }) {
  const t = useTranslations("landing");
  const locale = resolveLocale(useLocale());
  const [bubbleShown, setBubbleShown] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || bubbleShown) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          timer = setTimeout(() => setBubbleShown(true), BUBBLE_DELAY_MS);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [bubbleShown]);

  const tokens = tokenize(TEASER_ARTICLE.headline);
  const gloss = GLOSSES[TEASER_WORD]?.[locale] ?? GLOSSES[TEASER_WORD]?.en ?? "";

  return (
    <div ref={ref} className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 shadow-soft sm:p-6">
      <div className="grid items-center gap-5 md:grid-cols-2">
        <div>
          <p className="text-[15px] font-medium leading-relaxed text-[#45403A]">{t("learnDemo.teaserSubhead")}</p>
          <div className="mt-4">
            <Button type="button" onClick={onExpand}>
              {t("learnDemo.teaserButton")}
            </Button>
          </div>
        </div>

        <div className="relative">
          <div className="relative overflow-hidden rounded-2xl border border-[#EFE9DE] bg-[#FBFAF4] p-4">
            <p className="m-0 font-display text-base font-bold leading-snug text-[#2C2C24]">
              {tokens.map((tok, i) => {
                if (!tok.word) return <span key={i}>{tok.text}</span>;
                const isTarget = tok.word === TEASER_WORD;
                return (
                  <span key={i} className="relative inline-block">
                    <span
                      className={cn(
                        "rounded px-0.5",
                        isTarget && "border-b border-dotted border-[rgba(120,120,108,0.65)] bg-[#5D7052]/12",
                      )}
                    >
                      {tok.text}
                    </span>
                    {isTarget && bubbleShown && (
                      <span className="bubble-in absolute left-1/2 top-full z-20 mt-1.5 w-[min(15rem,72vw)] -translate-x-1/2 rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 text-left font-sans text-sm font-normal normal-case leading-snug tracking-normal shadow-float">
                        <span className="block font-display text-base font-bold text-[#2C2C24]">{TEASER_WORD}</span>
                        <span className="mt-0.5 block font-semibold text-[#5D7052]">{gloss}</span>
                      </span>
                    )}
                  </span>
                );
              })}
            </p>
          </div>
          <div className="pointer-events-none absolute -bottom-4 -right-3 z-10">
            <Mascot pose="read" animate={false} width={64} />
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: fails at this point only if Task 2 (i18n keys) hasn't landed yet — `t("learnDemo.teaserSubhead")` etc. are runtime lookups, not type errors, so `tsc` itself should pass. If Task 2 already landed, no errors either way.

- [ ] **Step 3: Commit**

```bash
git add src/components/landing/learn-demo/DemoTeaser.tsx
git commit -m "feat(landing): add the Learn Showcase compact teaser card

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 5: Wire expand/collapse into `LearnShowcase.tsx`

**Files:**
- Modify: `src/components/landing/learn-demo/LearnShowcase.tsx`

**Interfaces:**
- Consumes: `DemoTeaser` (Task 4), `.ld-collapse` CSS (Task 3), `t("learnDemo.collapseButton")` (Task 2), `Mascot`/`PoseKey` (Task 1).
- Produces: no new exports — `LearnShowcase`'s own public signature (`{ initialLive }`) is unchanged.

This task assumes Task 1's edits are already applied (imports/consts already reduced, `Mascot`/`PoseKey` already imported from `./Mascot`).

- [ ] **Step 1: Add `useMemo` and the `DemoTeaser` import**

Replace:

```tsx
import { useCallback, useEffect, useRef, useState } from "react";
```

with:

```tsx
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
```

Replace:

```tsx
import { DemoTalk } from "./DemoTalk";
import { Mascot, type PoseKey } from "./Mascot";
```

with:

```tsx
import { DemoTalk } from "./DemoTalk";
import { DemoTeaser } from "./DemoTeaser";
import { Mascot, type PoseKey } from "./Mascot";
```

- [ ] **Step 2: Memoize the initial stories and add `expanded` state**

Replace:

```tsx
  const [stories, setStories] = useState<ShowcaseStory[]>(() => {
    const live = (initialLive ?? []).map(liveToStory);
    return live.length >= 3 ? live : presetStories();
  });
  const [activeId, setActiveId] = useState<string>(() => stories[0].id);
```

with:

```tsx
  const initialStories = useMemo<ShowcaseStory[]>(() => {
    const live = (initialLive ?? []).map(liveToStory);
    return live.length >= 3 ? live : presetStories();
  }, [initialLive]);

  const [stories, setStories] = useState<ShowcaseStory[]>(initialStories);
  const [activeId, setActiveId] = useState<string>(initialStories[0].id);
  const [expanded, setExpanded] = useState(false);
```

- [ ] **Step 3: Add `handleExpand`/`handleCollapse`**

Replace:

```tsx
  const selectTopic = useCallback((id: string) => {
    setActiveId(id);
    setOpenWord(null);
  }, []);
```

with:

```tsx
  const handleExpand = useCallback(() => {
    // Re-expanding always starts fresh, regardless of how the demo was left
    // before a previous collapse (per spec: state is discarded on collapse).
    if (saveFlashTimerRef.current) clearTimeout(saveFlashTimerRef.current);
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
```

- [ ] **Step 4: Add the post-expand scroll adjustment**

Replace:

```tsx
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
```

with:

```tsx
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.15,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // After expanding, pull the frame up so the tab bar isn't stranded below
  // the fold — only when the frame's top is meaningfully below the nav (a
  // simple heuristic, not a pixel-perfect nav measurement). Timed to run
  // just after the .ld-collapse height transition (350ms) finishes.
  useEffect(() => {
    if (!expanded) return;
    const NAV_CLEARANCE = 96;
    const timer = setTimeout(() => {
      const el = frameRef.current;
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
```

- [ ] **Step 5: Restructure the JSX return**

Replace the entire `return (...)` block (from `return (` through the final `);` that closes the `LearnShowcase` function body) with:

```tsx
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
        {/* Full Section width — the demo is the star of this band once expanded. */}
        <div className="relative mx-auto">
          {/* Compact teaser — the default state, until the visitor opts in. */}
          <div className={cn("ld-collapse", !expanded && "open")}>
            <div>
              <DemoTeaser onExpand={handleExpand} />
            </div>
          </div>

          {/* Full interactive frame — visible once expanded. */}
          <div className={cn("ld-collapse", expanded && "open")}>
            <div>
              {/* Mobile: mascot sits above the frame, centered, in normal flow. */}
              <div className="mb-3 flex justify-center md:hidden">
                <Mascot pose={pose} animate={inView} width={72} />
              </div>

              <div ref={frameRef} className="relative rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
                {/* Desktop: mascot overlaps the frame's top-right border. */}
                <div className="pointer-events-none absolute -top-10 right-6 z-10 hidden md:block">
                  <Mascot pose={pose} animate={inView} width={104} />
                </div>

                <button
                  type="button"
                  onClick={handleCollapse}
                  className="absolute right-4 top-3 z-20 text-xs font-bold text-[#8A857A] transition-colors hover:text-[#5D7052]"
                >
                  {t("learnDemo.collapseButton")} ˄
                </button>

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
      </Reveal>
    </div>
  );
}
```

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add src/components/landing/learn-demo/LearnShowcase.tsx
git commit -m "feat(landing): wire expand/collapse state into LearnShowcase

Co-Authored-By: Claude <noreply@anthropic.com>"
```

---

### Task 6: Verification pass

**Files:** none (verification only)

- [ ] **Step 1: Build**

Run: `npm run build`
Expected: succeeds (this also runs the production type-check per this repo's convention).

- [ ] **Step 2: Manual dev-server check**

Run: `npm run dev` (log to `./active/dev-server.log` / `./active/dev-server.err.log`)

Load `/` and confirm, in order:
1. The Learn Showcase section renders as a small teaser card (~1/3 the height of the old full frame) with one headline, one word carrying a dotted underline, and — after a brief pause once scrolled into view — a gloss bubble popping open on that word, plus a static kangaroo and a "Try the Learn demo" button.
2. No network request fires for `demoOpenAction`/`demoSearchAction` while in this collapsed state (check the Network tab — only the initial page load's server-rendered data should be present).
3. Clicking "Try the Learn demo" expands the card in place (no page jump, no navigation) into the full 4-tab experience, with the frame's top roughly where the teaser's top was.
4. A "Collapse demo" control appears at the top-right of the expanded frame; clicking it shrinks back to the compact teaser.
5. Interact with the full demo (switch tabs, save a word), then collapse and re-expand: confirm the demo has reset to its default state (tab = Feed, 0 words saved) rather than resuming where it was left.
6. Repeat steps 3-5 at a narrow (mobile) viewport width.

- [ ] **Step 3: No commit needed**

This task is verification-only; if any check fails, fix the relevant task's code and re-run this task's steps before considering the plan complete.
