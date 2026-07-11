# Learn Showcase: compact teaser + expand-in-place

## Problem

The landing page's "Learn Showcase" section ([src/components/landing/learn-demo/LearnShowcase.tsx](../../../src/components/landing/learn-demo/LearnShowcase.tsx)) renders unconditionally as a large interactive block (tab bar, 4-step instruction strip, live-demo badge, ~500-700px content panel) the moment a visitor scrolls to it. This visual weight dominates a big chunk of the scroll and feels heavy, even though the demo itself is good.

## Design

Collapse the interactive frame into a small teaser by default; expand it in place on click. The section's existing outer eyebrow/heading/lede/live-demo-badge are unchanged (they're lightweight, not the problem) — only the interactive frame below them becomes collapsible.

### Compact state (default)

- A single bordered card, ~220px tall on desktop (vs. ~500-700px for the full frame today), stacked shorter on mobile.
- Content: one real article "postcard" (headline drawn from the existing preloaded bank data already passed into the section) with **one word's gloss bubble already open**, showing a real translation — demonstrates the core "tap a word" mechanic without requiring a click. A static kangaroo mascot (read pose, frame 0, no animation loop) leans on the card's corner, matching its existing full-frame placement.
- **Uses the preset demo data** ([demoData.ts](../../../src/components/landing/learn-demo/demoData.ts), which already ships ~103 hand-glossed words across all 4 locales), not the live article bank — this state must render reliably with zero AI/network dependency, since it's the first thing visitors see.
- A subhead line + a "Try the Learn demo" button (site's standard `begin-button` pill).
- One entrance beat only: when the card scrolls into view (existing `Reveal` mechanism), the gloss bubble pops in ~500ms after settling (scale + opacity, ~200ms), then stays still — no idle loop. Under `prefers-reduced-motion`, the bubble is present from first paint.

### Expand (on click)

- The card grows downward in place — its top edge does not move, so the click target stays stable.
- Sequence: teaser content fades + blurs out (~150ms) → container height transitions via the `grid-template-rows: 0fr → 1fr` technique already used by the FAQ accordion (~350ms, existing `--ease-out` token) → full demo content fades/rises in (~250ms). Total ≈ 450ms.
- If the tab bar would land below the fold after expanding, one conditional smooth-scroll brings the frame's top to ~16px under the sticky nav (reusing the existing 86px nav-clearance measurement pattern). Skipped if the frame is already fully visible.
- Once expanded, the frame is exactly today's `LearnShowcase` full experience — live bank data, real search, real gloss actions — unchanged.
- Under `prefers-reduced-motion`, the state swap is instant (no fade/height transition), landing directly on the expanded state.

### Collapse-back

- A small "Collapse demo ˄" text control appears at the top-right of the expanded frame.
- Clicking it reverses the transition (faster exit, ~280ms) and returns to the compact teaser card. Any in-progress demo state (active tab, saved words, search results) is discarded — re-expanding starts fresh from the compact teaser's default.
- Purely client-side React state, no persistence across page loads.

### Copy

- Eyebrow/heading/lede: unchanged (existing `t("learnDemo.eyebrow"/"heading"/"lede")`).
- New strings needed: teaser subhead ("Read. Tap a word. It's yours." — direction, not final copy), button label ("Try the Learn demo"), collapse control label ("Collapse demo").

## Scope

- Changes are confined to `LearnShowcase.tsx` (add collapsed/expanded state + the teaser markup) and its i18n catalogs (a handful of new keys across the 4 locales).
- No changes to `DemoFeed`, `DemoReader`, `DemoVocab`, `DemoTalk`, the server actions (`demoOpenAction`/`demoSearchAction`), or `demoData.ts` beyond reading existing preset data.
- No new routes, no modal/dialog primitive, no new dependencies.

## Verification

- `npx tsc --noEmit` passes.
- Visual check: compact card renders at roughly 1/3 the height of today's full frame; expand/collapse both animate smoothly and respect `prefers-reduced-motion` (verify via the project's existing CDP/DevTools emulation approach).
- Confirm the compact state never triggers a network/AI call (renders purely from preset data).
