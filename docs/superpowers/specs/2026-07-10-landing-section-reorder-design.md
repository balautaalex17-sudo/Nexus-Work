# Landing page section reorder

## Problem

The landing page ([src/app/page.tsx](../../../src/app/page.tsx)) has three separate interactive demos (Live Mark in the hero, Learn Showcase, Speaking Showcase) scattered between breadth/freshness/differentiator sections with no clear narrative arc. Specifically, the hero's "See how it works" button (`#how-it-works` anchor) currently jumps to the **Learn Showcase** — a secondary Teaching Mode demo — while the section that explains the actual exam-practice loop ("Your journey, one paper") sits further down the page, unreached by that CTA.

## Design

Resequence the existing sections (content/copy/components unchanged) into a single arc: **Hook → What → How → Depth → Why → Proof → Objections → Close**.

New order (was → now):

1. Hero — unchanged
2. Built for real exams (breadth) — unchanged
3. Your journey, one paper (was #5) — **now carries `id="how-it-works"`**, moved off the Learn Showcase section
4. Speaking showcase (was #6)
5. Learn Showcase (was #3) — the "there's more than pass/fail" reveal, now positioned right before the differentiator
6. Differentiator one-liner (was #7)
7. Fresh every time / marquee (was #4)
8. Scope stats — unchanged
9. FAQ — unchanged
10. Close CTA — unchanged

## Scope

- Pure reorder of existing `<Section>` blocks in `src/app/page.tsx`.
- Move `id="how-it-works"` and `scroll-mt-24` from the Learn Showcase `<Section>` to the Journey Showcase `<Section>`.
- No copy changes, no new/removed sections, no component changes.
- No i18n changes (no new keys).

## Verification

- `npx tsc --noEmit` passes.
- Visual check: hero "See how it works" scrolls to the Journey section.
- Section order on the rendered page matches the list above.
