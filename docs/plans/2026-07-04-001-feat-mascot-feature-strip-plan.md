---
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
execution: code
product_contract_source: ce-plan-bootstrap
type: feat
title: "feat: Animated kangaroo-mascot feature strip on the landing page"
date: 2026-07-04
---

# feat: Animated kangaroo-mascot feature strip on the landing page

## Summary

Replace the landing page's flat Phosphor-icon feature row ([src/components/landing/FeatureStrip.tsx](src/components/landing/FeatureStrip.tsx)) with the hand-drawn kangaroo-mascot version Alex mocked up: four distinct mascot poses — **clipboard-writer** (Generated in seconds), **hopper** (Marked instantly), **thinker** (Explained clearly), **backpack** (Mistakes remembered) — each gently idle-animated and cascading in on scroll. Same warm-paper card, same ink-line character as the loader sprite, same four i18n labels/subs (no new copy).

Two decisions were locked with the user before planning:
- **Asset source:** the user drops the four poses (or a single wide strip) as image files; we cut them out, normalize, and wire them. **Zero Higgsfield credits** — the same path used for the loader sprite and the logo.
- **Motion:** subtle idle bob/breathe per mascot + the existing staggered entrance reveal. Tasteful restraint, no pose-specific choreography.

This is a visual-only change to one landing component plus a small CSS motion addition. No server actions, data, auth, i18n keys, or Supabase involved.

---

## Problem Frame

The current feature strip is a generic four-icon row (`PenNib / Check / Lightbulb / Bookmark` in tinted squares). It communicates the value loop but reads like any templated feature grid — it carries none of the brand's hand-drawn kangaroo character that now lives in the loader, logo, and Learn mascots. The user's mockup replaces each icon with a purpose-matched kangaroo illustration, which makes the strip a brand moment instead of stock chrome.

The blocker to just doing it: the app only has the **single hop-cycle loader sprite** (`public/mascot/kangaroo-hop-cap3.webp`, one 4-frame pose set). The mockup needs **four different poses** that don't exist yet. The user will supply the art; this plan is the pipeline to cut it out, wire it into the component, and animate it within the app's force-motion regime.

---

## Requirements

- **R1** — Render four mascot cards in place of the icon row, one pose per feature, reusing the existing `landing.features.{generated,marked,explained,remembered}.{label,sub}` i18n keys verbatim (no new keys, no `i18n:check` delta).
- **R2** — Source the four pose images from user-dropped art (individual poses or one wide strip), cut out to transparent, normalized, exported as new webp files under `public/mascot/`. No Higgsfield generation.
- **R3** — Each mascot has a subtle transform-only idle animation (gentle bob/breathe), staggered per card so they breathe out of sync; the row keeps the existing scroll-triggered staggered entrance reveal.
- **R4** — Motion obeys the app's force-motion regime: idle animation plays regardless of the OS reduced-motion setting, but is registered in the never-true reduced-motion suppression block so a future preference-restore covers it. Motion is transform/opacity only, with `will-change` used sparingly.
- **R5** — A missing/failed mascot image degrades gracefully to a visible fallback (the existing Phosphor icon), never a broken-image glyph — same `<img onError>` robustness pattern as the loader and Learn mascots.
- **R6** — Desktop byte-identical intent is not required (this is a deliberate redesign), but the strip must stay responsive: 2-up on phones, 4-up on desktop, no layout shift (CLS) from the larger images, no horizontal overflow.
- **R7** — No change to middleware, the service worker, CSP, or headers. Assets live under `public/mascot/`, which is already SW-bypassed and middleware-matcher-excluded from the loader work.

---

## Key Technical Decisions

- **KTD1 — Assets live under `public/mascot/` with brand-new filenames.** That folder is already excluded from the middleware auth matcher and bypassed by the PWA service worker (from the loader/logo work), so no header, CSP, or SW change is needed (R7). New filenames (e.g. `feature-write.webp`) dodge any stale SW cache — the documented rule for shipping replacement/new mascot art.
- **KTD2 — The component is an `<img>` per mascot, not a CSS-sprite or SVG.** The four poses are distinct static illustrations (not a frame sheet like the loader), so a plain `<img loading="lazy" width/height>` with an `onError` fallback is the right primitive: reserves layout height (no CLS), lazy since the strip is below the fold, and `onError` can only be reported by a real `<img>` (a `background-image` can't). This mirrors `PartnerAvatar` / `NewsCard` / the loader probe.
- **KTD3 — Idle motion is a single transform-only CSS keyframe with per-card CSS-variable timing.** One `@keyframes` (gentle `translateY` + tiny `scale`), applied to each mascot with inline `--float-dur` / `--float-delay` so the four breathe out of phase — the same technique as the dashboard `BlobField` drift and the hero orbs. No JS, no library. Amplitude stays small (a few px) to honor the app's anti-over-animation ethos.
- **KTD4 — Reuse the existing `.feature-item` entrance + IntersectionObserver.** The scroll-triggered staggered reveal already exists and already suppresses correctly in the reduced-motion map. The rebuild keeps it and only swaps the card's inner content (icon badge → mascot image), so the entrance behavior is unchanged and only the new idle class needs adding to the suppression block (R4).
- **KTD5 — Fallback is the current Phosphor icon, kept in the component.** On `onError`, render the existing `PenNib/Check/Lightbulb/Bookmark` badge for that card. Zero new asset, zero risk, and the component already imports them — so the strip is never worse than today even if an asset is missing or still being cut (R5). This also lets U2 be built and merged before U1's final art lands.
- **KTD6 — Decorative images are `alt=""` / `aria-hidden`.** The label + sub already carry the meaning; the mascot is decoration. No alt-text i18n, so zero `i18n:check` impact (R1).

---

## Implementation Units

### U1. Prepare the four mascot cutouts

**Goal:** Turn the user's dropped art into four normalized, transparent, card-ready webp files.

**Requirements:** R2, R7.

**Dependencies:** Blocked on the user dropping the art (individual pose PNGs, or one wide strip like the mockup) into `public/` or `active/`. Announce which files were found before processing.

**Files:**
- `active/gen-feature-mascots.mjs` (new, one-off `sharp` script; gitignored scratch)
- `public/mascot/feature-write.webp`, `public/mascot/feature-hop.webp`, `public/mascot/feature-think.webp`, `public/mascot/feature-pack.webp` (new)

**Approach:**
- **Two input shapes, one script.** If the art arrives as four separate files, cut each individually. If it arrives as one wide strip (the mockup shape), split it first by an **alpha/ink column-coverage profile** (find the empty columns between mascots, merging sub-5px noise runs) — the exact technique used to slice the loader hop-sheet, since hand-drawn strips are not evenly spaced.
- **Cutout** = a corner/edge-seeded flood fill keyed on true paper (`min(r,g,b) > ~236`, above the cream body ~220-230), which is connectivity-bounded by the ink outline so it can't leak through soft/open hand-drawn lines into the body. If the source has a colored/keying background, key on that instead. Verify on a **hot-pink test background first** (max-contrast leak detector), then on the **actual panel cream** (`#F0EBE5`-ish) — the documented rule: a cutout only reads clean against the real card color, not transparent.
- **Normalize:** trim each cutout to its content bbox, then re-composite onto a uniform cell so the four sit at a consistent visual size and baseline in the row. Export transparent webp.
- Re-derive the rendered aspect ratio from the final files (do not assume) for the component's `width/height`.

**Patterns to follow:** the loader sprite pipeline (alpha column-profile slicing, connectivity-bounded flood fill, verify-on-real-bg) documented in the project `CLAUDE.md`; `active/gen-roo-sprite.mjs` / `active/gen-icons.mjs` as `sharp` script precedents.

**Execution note:** This is asset production — verify each cutout visually on the actual panel cream via a headless screenshot before wiring, not against transparency. No unit test.

**Test scenarios:** Test expectation: none — asset-production unit, verified by visual inspection of the exported files on the card background.

**Verification:** Four transparent webp files exist under `public/mascot/`; each renders clean (no fringe, no background box, no leak into the body) when composited on `#F0EBE5`; the four are visually size-consistent.

---

### U2. Rebuild `FeatureStrip` as the mascot row

**Goal:** Replace the icon badge with the mascot image and match the mockup layout, keeping the existing reveal and i18n.

**Requirements:** R1, R5, R6, R7.

**Dependencies:** U1 (for the final art; can be developed in parallel against the KTD5 icon fallback, with U1's files slotting in).

**Files:**
- `src/components/landing/FeatureStrip.tsx` (modify)

**Approach:**
- Extend the `FEATURES` array to carry each pose's image path alongside the existing `key` + `Icon` (the icon stays as the `onError` fallback per KTD5).
- Swap the tinted icon `<span>` for the mascot: a fixed-aspect wrapper containing `<img src={pose} alt="" aria-hidden loading="lazy" width={W} height={H} onError={…}>`; on error, render the existing `<Icon>` badge for that card. Track per-card error state (a small `Set`/record in component state, or per-item child component).
- Match the mockup's layout: mascot on top, then the bold `font-display` label, then the muted sub — center-aligned within each card (the mockup is centered; today's is left-aligned). Keep the panel (`rounded`, `border-[#E6DCCD]`, `bg-[#F0EBE5]/50`) and the responsive grid (`grid-cols-2 … lg:grid-cols-4`); size the mascot larger than the old 40px badge (~96-120px desktop, smaller on phones) with `max-w-full`.
- Keep the IntersectionObserver + `.feature-item` + inline `transitionDelay` stagger exactly as-is (KTD4).
- Add the idle-motion class (e.g. `feature-mascot`) to the image wrapper with inline `--float-dur` / `--float-delay` per card (consumed by U3's keyframe).

**Patterns to follow:** the current [FeatureStrip.tsx](src/components/landing/FeatureStrip.tsx) structure; `onError` fallback pattern in the loader ([src/components/ui/KangarooLoader.tsx](src/components/ui/KangarooLoader.tsx)) and Learn `PartnerAvatar` / `NewsCard`; keep the `// eslint-disable-next-line @next/next/no-img-element` comment convention.

**Test scenarios:**
- Renders four cards, each showing the correct `features.<key>.label` and `.sub` from the `landing` catalog.
- Each card's mascot `<img>` points at its pose file with `alt=""` / `aria-hidden`.
- When an image fails to load, that card falls back to its Phosphor icon (no broken-image glyph). *(Manual: point one `src` at a bad path and confirm the icon shows.)*
- Scroll-into-view adds `.in` and the row cascades (existing behavior preserved).
- No new `t()` keys introduced (`npm run i18n:check` delta = 0).

**Verification:** `npx tsc --noEmit` + `npm run build` green; headless screenshot at 1280px and 390px shows four mascots in the panel, 4-up on desktop / 2-up on mobile, no overflow, no CLS jump on load; forcing a bad `src` shows the icon fallback.

---

### U3. Idle motion + reduced-motion regime wiring

**Goal:** Give each mascot a subtle, out-of-sync idle bob/breathe, consistent with the loader's calm restraint and the force-motion regime.

**Requirements:** R3, R4.

**Dependencies:** U2 (the `feature-mascot` class + CSS-variable hooks).

**Files:**
- `src/app/globals.css` (modify)

**Approach:**
- Add one transform-only `@keyframes feature-float` (gentle `translateY` of a few px, optionally a tiny `scale` breathe), applied to `.feature-mascot` with `animation-duration: var(--float-dur)` and `animation-delay: var(--float-delay)` so the four breathe out of phase (KTD3). Amplitude small; `will-change: transform` only if a paint issue is observed (do not blanket-apply — the documented `will-change`-budget rule).
- Register `.feature-mascot` in the never-true `@media (prefers-reduced-motion: reduce) and (min-width: 100000px)` suppression block (`animation: none`) alongside `.feature-item` / `.hero-orb`, so a future reduced-motion restore covers the idle bob (R4). The idle plays now because that block is intentionally never-matching.
- Leave the `.feature-item` entrance rules untouched (they already compose with a nested idle animation — parent reveal on the card, idle on the inner mascot, no conflict since they animate different elements).

**Patterns to follow:** `@keyframes blob-drift` / hero-orb `orb-float` (per-element CSS-var timing, transform-only, listed in the suppression block); the `.roo-bob` idle-hop as the tone reference for amplitude/easing.

**Test scenarios:** Test expectation: none — pure CSS motion, verified visually.

**Verification:** A freeze-frame montage (headless Chrome, `animation-play-state: paused` + negative `animation-delay` at several `t` values) shows the four mascots at different phases of a gentle bob (out of sync), with no jitter where the entrance reveal and idle overlap; the motion reads calm, not busy; `npm run build` green.

---

## Scope Boundaries

**In scope:** the four mascot cutouts, the `FeatureStrip` rebuild, the idle + entrance motion, the icon fallback, verification at desktop/mobile.

**Out of scope / non-goals:**
- Pose-specific choreography (hopper actually hopping, writer scribbling) — the user chose subtle idle over per-pose motion.
- Higgsfield generation of the poses — the user is supplying the art.
- Any change to the four labels/subs or their translations.
- Changes to other landing sections, the hero, or the Learn/dashboard mascots.

### Deferred to Follow-Up Work
- Upgrading to pose-specific motion later (the `feature-mascot` seam + per-card CSS vars leave room for it without a component rewrite).
- A wide-screen (>1440px) larger-mascot treatment if the row feels sparse.

---

## Risks & Mitigations

- **Cutout fringe/leak on the warm panel.** Hand-drawn cream body vs paper white are close; a global color threshold would eat the body. Mitigation: connectivity-bounded flood fill + verify on hot-pink then the real `#F0EBE5` cream (KTD1/U1) before wiring.
- **Layout shift / weight from larger images.** Mitigation: webp, explicit `width/height` (reserve the box → no CLS), `loading="lazy"` (below the fold), size-consistent cells from U1.
- **Over-animation.** Mitigation: tiny amplitude, transform-only, minimal `will-change`, single shared keyframe — matches the loader's restraint (R3/KTD3).
- **Input shape unknown (4 files vs 1 strip).** Mitigation: U1's script handles both (per-file cutout or alpha-column-profile slice); resolved at execution once the art is dropped.

---

## Verification Contract

- `npx tsc --noEmit` green.
- `npm run build` green (Windows: retry once on the known end-of-build `ENOENT rename 500.html` FS race — not a code error).
- `npm run i18n:check` delta = 0 (no new keys).
- Headless screenshot of the public landing (`/` is public — no auth needed) at 1280px and 390px: four mascots in the panel, correct copy, 4-up desktop / 2-up mobile, no overflow, no CLS.
- Freeze-frame montage confirms the out-of-sync idle bob and clean composition with the entrance reveal.
- Manual: a deliberately bad `src` falls back to the Phosphor icon.

## Definition of Done

R1–R7 satisfied; U1–U3 landed; the Verification Contract passes; the strip on the deployed preview shows the four animated kangaroo mascots matching the mockup, degrading to icons if an asset is missing. Push to the working branch for the Vercel preview per the repo's standing post-change deploy rule.
