# Learn Showcase — implementation plan

Spec: [2026-07-09-learn-showcase-design.md](../specs/2026-07-09-learn-showcase-design.md)
Branch: `feat/item-bank`. Orchestrator = Fable; builder = one Sonnet agent.

## Task 1 — Sonnet agent: build the component family (NEW files only)

Owns: `src/components/landing/learn-demo/{LearnShowcase,DemoFeed,DemoReader,DemoVocab,DemoTalk}.tsx`
+ `demoData.ts`. Writes two fragments to the session scratchpad (NOT to shared files):
`learn-demo-css.txt` (the `ld-*` CSS block + reduced-motion selector list) and
`learn-demo-i18n-en.json` (the `learnDemo` EN namespace object).

Contract highlights (full brief in the agent prompt):
- No imports from `src/lib/teaching/*`, no server actions, no new deps.
- i18n via `useTranslations("landing")` + `useLocale()`; every user-visible string a key.
- Sprites: `hero-{read,think,pack,marked}.webp`, 2 frames, aspect 0.7032, steps(2) track,
  key-remounted blur pose swap, icon fallback on error.
- Ghost conductor: timer chain, IO-gated, once per load, any pointerdown cancels.
- Verify: `npx tsc --noEmit` filtered to own files (page wiring happens later, so the
  components must compile standalone; no page import yet).

## Task 2 — Orchestrator: wiring + removal (shared files)

1. `page.tsx`: swap `FeatureStrip` import/JSX for `LearnShowcase`; keep the Section band +
   `id="how-it-works"` + `scroll-mt-24`.
2. Delete `src/components/landing/FeatureStrip.tsx`.
3. `globals.css`: delete the old block (`loop-*`, `trail-*`, `hero-stage/trail/mascot/pose*`,
   `feature-mascot/sprite*` + their keyframes + reduced-motion entries); merge the agent's
   `ld-*` block + add its selectors to the neuter block.
4. Merge `learnDemo` EN keys into `messages/en/landing.json`; remove `loop` + `features`
   namespaces from all 4 catalogs; translate `learnDemo` into RO (native register), ES, FR.

## Task 3 — Verify + polish (Fable inline)

- `npm run i18n:check` · `npx tsc --noEmit` · `npm run build` (dev server stopped first if up).
- Headless-CDP probe: desktop + 390px screenshots, ghost sequence advances, animations run,
  no horizontal overflow. Fix visual issues inline (Fable).
- Commit + push `feat/item-bank`; wait for READY; report preview URL + test creds.

## Risks

- Gloss coverage: every word in 3×~35-word articles ×4 locales — agent authors; orchestrator
  spot-checks RO and that EVERY tokenized word has a gloss (a miss shows "—").
- Ghost targeting: cursor needs element positions → refs + `getBoundingClientRect` at
  glide time (layout-safe), not hardcoded pixels.
- Bubble clipping: the frame must not `overflow:hidden` at bubble level, or low words'
  flipped bubbles clip — clip only the sprite viewport.
