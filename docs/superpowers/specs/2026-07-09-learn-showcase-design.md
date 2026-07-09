# Learn Showcase — interactive landing dashboard (design)

Date: 2026-07-09 · Branch: `feat/item-bank` · Status: approved by Alex (dashboard-tour scope, self-demo-then-hand-over, reactive kangaroo)

## Purpose

Replace the landing's "value loop" `FeatureStrip` (the 4-step kangaroo trail) with an
**interactive dashboard** that explains the innovative Learn concept — news-feed language
acquisition — by letting the visitor *use* a mini preset version of it: browse a demo feed,
tap any word for a translation, save it, see it land in Vocabulary, and watch a recast.

## Placement

- Same slot: the `<Section maxWidth="2xl" spacing="sm" id="how-it-works" className="scroll-mt-24">`
  band in [src/app/page.tsx](../../../src/app/page.tsx) (currently line ~204).
- **The `id="how-it-works"` anchor MUST stay on this section** — the hero's "See how it works"
  link scrolls to it.
- `FeatureStrip.tsx` is deleted; its globals.css classes (`loop-*`, `trail-*`, `hero-stage/trail/mascot/pose*`,
  `feature-mascot/sprite*`, keyframes `loop-sway(-flip)`, `loop-petal-fall`, `feature-sprite`,
  `feature-breathe`, `feature-sway`, `hero-pose-in`) and the `landing.loop.*` + `landing.features.*`
  i18n keys (×4 locales) are removed. Grep-verified: only FeatureStrip uses them.
  Mascot/`trail-*.webp` assets stay in `public/mascot/` (harmless; `hero-*.webp` are reused here).

## Architecture

New self-contained family — **no imports from `src/lib/teaching/*`**, zero server calls, zero AI.
The landing stays decoupled from the product; visuals mirror the real Learn UI by styling, not import.

```
src/components/landing/learn-demo/
  LearnShowcase.tsx   client frame: tabs, shared state, ghost conductor, kangaroo, nudge
  demoData.ts         preset articles + per-locale glosses (typed, import-free)
  DemoFeed.tsx        topic chips + article cards (house style: image top, headline panel below)
  DemoReader.tsx      fully-tappable mini article + gloss bubble + words-saved chip
  DemoVocab.tsx       chips of the words the visitor actually saved (live state)
  DemoTalk.tsx        canned exchange + recast diff (you said → natural way)
```

### The frame

Cream `#FEFEFA` "app window" panel, `#DED8CF` border, `rounded-[1.5rem]`, `shadow-soft`.
Top chrome = the Learn section-tab pills (visual match to `LearnSectionTabs`):
**Feed · Reader · Vocabulary · Talk** (i18n labels). Active tab styled like the real one.
Tabs are in-page `useState` — instant.

### Shared state (in `LearnShowcase`)

`tab`, `articleId`, `openWord` (id + word), `saved: string[]` (ordered), `ghost` phase,
derived `pose`. Saving in Reader is *the same state* Vocabulary renders — the cross-tab
reactivity is what makes it a dashboard, not a slideshow.

### Vignettes

- **Feed** — 3 topic chips (Space / Science / Planet Earth) → one preset card each, using
  existing photos `public/learn/news/{mars,aurora,earth}.webp`. Card = image top + headline
  on its own panel below (house rule: never text-over-photo) + level pill "B1" + source-style
  byline "Demo". Tapping a card → Reader tab with that article.
- **Reader** — headline + ~35-word leveled English body per article. **Every word is a
  `<button>`** with the faint dotted tap cue (`border-b border-dotted`). Tap → gloss bubble
  (copies `WordBubble` styling: `rounded-2xl border-[#DED8CF] bg-[#FEFEFA] shadow-float`,
  word bold `font-display`, gloss semibold `#5D7052`, Save with `BookmarkSimple`→`Check`).
  Bubble flips above when the word is low. Save ticks a "{n} words saved" chip in the frame
  header. Counter starts at 0 and only counts real actions (honesty rule).
- **Vocabulary** — the saved words as cream chips with a "Learning" status tag + the gloss
  in the visitor's locale. Empty state copy points back to the Reader ("Tap a word in the
  Reader to save it"). No fabricated totals.
- **Talk** — a canned 2-bubble exchange about the active article (partner asks, "you" reply
  with one small mistake), then the recast diff mirroring `RecastDiff` visuals: "You said"
  card with the wrong span in `#A85448` strikethrough → arrow → "The natural way" moss card
  (`border-[#5D7052]/30 bg-[#5D7052]/8`) + one short kind note.

### Ghost self-demo (runs once, then hands over)

IntersectionObserver-gated. A small ghost cursor dot (JourneyPaperCard pattern: absolutely
positioned, `transition: left/top 0.9s var(--ease-out)`, tap = scale pulse) runs:

1. Feed: glide to the first card → tap → Reader opens (kangaroo: read pose)
2. Glide to a preset target word → tap → bubble opens (kangaroo: think)
3. Glide to Save → tap → counter ticks 1 (kangaroo: pack), bubble closes after a beat
4. Glide to the Vocabulary tab → tap → the saved word is there
5. Nudge fades in — "Try it yourself — tap any word" — cursor fades out, control handed

**Any pointerdown inside the frame cancels the ghost instantly** and hands over. Runs once
per page load (doesn't restart on re-scroll). Total ≈ 9s. Timings live in one const table.

### Kangaroo companion

One mascot docked at the frame's top-right, slightly overlapping the border (desktop);
centered above the frame, smaller, on mobile. Reuses the existing consolidated sprites
`public/mascot/hero-{read,think,pack,marked}.webp` (2 frames each, cell aspect 0.7032) with
the proven pattern: `overflow:hidden` viewport + `width:200%` img track + `steps(2)` loop +
gentle breathe; pose swaps are key-remounted with a blur fade-in. Pose map:
Feed/Reader → read · gloss open → think · save → pack · Vocabulary tab → pack · Talk → marked.
`onError` fallback: Phosphor icon in a circle (never a broken image).

### Copy + i18n

New `landing.learnDemo.*` namespace (×4 catalogs): eyebrow, heading (sells the concept —
"Learn English from news you actually want to read" register), lede, tab labels, topic chips,
wordsSaved, tryIt nudge, save/saved/learning labels, vocab empty state, talk labels
(youSaid / naturalWay / note), a11y strings. Orchestrator owns catalogs; RO translated
native-quality, ES/FR flagged for native pass.

**Demo article text + headlines stay English** (the app teaches English — content, not chrome).
**Glosses are data, not i18n**: `demoData.ts` maps every tappable word →
`{ en, ro, es, fr }` contextual translation (EN = simple English definition, matching real
L1=English behavior). Function words get genuine contextual translations, never bare
grammar-role labels (2026-07-02 lesson). Component picks the visitor's locale via `useLocale()`.

### Motion + CSS

- New small CSS block in globals.css (orchestrator-merged), `ld-` prefix: `ld-pose-in`
  (blur fade), `ld-sprite` keyframe (translateX steps track), ghost cursor pulse, nudge rise.
  All entries added to the existing reduced-motion neuter block (force-motion posture kept).
- Everything else is Tailwind utilities + existing tokens (`.reveal`, `.eyebrow`, `bubble-in`,
  `--ease-out`). No new deps. Transform/opacity only; no `will-change` sprees.

### Mobile

Single column; tab pills scroll horizontally if needed (`overflow-x-auto`); mascot above the
frame ~96px; cards full-width; bubble `w-[min(17rem,78vw)]` as in the real reader; ghost demo
runs on mobile too (it's a dot, not a cursor metaphor).

## Error handling

- Sprite/photo `onError` → icon fallback (sprites) / gradient panel (news images).
- No network, no async — no loading states needed.
- Ghost conductor timers cleaned up on unmount + on cancel; IO disconnects.

## Testing (no runner — repo convention)

- `npx tsc --noEmit` + `npm run build` green; `npm run i18n:check` parity green.
- Headless-CDP probe on localhost: ghost sequence advances tabs/counter; interaction cancels
  it; `document.getAnimations()` shows sprite + pose animations; mobile 390px screenshot
  (no horizontal overflow), desktop screenshot.
- Manual: RO locale glosses read naturally (Alex is the native check).

## Execution

Fable orchestrates; **one Sonnet agent** builds the component family (disjoint NEW files) and
returns EN i18n fragment + CSS fragment via scratchpad (single-writer: orchestrator owns
page.tsx, globals.css, messages/). Orchestrator wires, deletes FeatureStrip + dead keys,
translates, verifies, polishes (Fable inline where quality demands), commits and pushes
`feat/item-bank` only. Opus only if a Sonnet round genuinely fails.
