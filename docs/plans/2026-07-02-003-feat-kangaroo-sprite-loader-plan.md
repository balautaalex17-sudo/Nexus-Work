---
title: "feat: Higgsfield kangaroo sprite loader"
date: 2026-07-02
type: feat
artifact_contract: ce-unified-plan/v1
artifact_readiness: implementation-ready
execution: code
product_contract_source: ce-plan-bootstrap
depth: standard
branch: feat/committed-study-plan
---

# feat: Higgsfield kangaroo sprite loader

## Summary

Replace the loading screen's hand-drawn SVG kangaroo with a **Higgsfield-generated raster kangaroo** that hops in place with real, articulated leg motion. The character matches the user's new reference (cute front-facing chibi: big rounded ears, blush cheeks, tiny arms, thick curved tail). The hop is a **multi-frame sprite animation** driven by CSS `steps()`, not a bobbing static image. The existing hand-drawn SVG is kept as the graceful fallback (image-load failure, reduced motion, or a failed generation), so last turn's work becomes the safety net rather than being thrown away.

Scope: the asset generation + the shared [KangarooLoader](../src/components/ui/KangarooLoader.tsx) component. Because the component's public API is preserved, the four already-wired loading screens need no changes.

**Product Contract preservation:** N/A — direct planning (`ce-plan-bootstrap`), no upstream brainstorm.

---

## Problem Frame

Last turn shipped a hand-drawn SVG kangaroo that hops in place ([KangarooLoader.tsx](../src/components/ui/KangarooLoader.tsx), commit 5141f92). The user then shared a cleaner reference image and asked to **generate one like it via the Higgsfield MCP** and **"make it look as if it is moving"**, using it as the loading character.

The design decisions (confirmed via clarifying questions this session):

- **Motion** — hops **in place** (no lateral travel across the card).
- **Technique** — **multi-frame sprite** with articulated legs (not a single bobbing PNG). This is the choice that makes it "look as if it is moving" — the legs actually cycle through a hop.
- **Pose** — **match the reference's front-facing cute sit** as the character identity.

Reconciliation note (see KTD5): the user picked "hops in place, facing left" for motion but "match the exact front sit" for pose. These are combined as **front-facing + hop-in-place**; the "facing left" is honored only as an optional subtle lean baked into the frame art, never as travel.

The engineering challenge unique to this approach: **image models drift the character between separate generations**, so a naive "generate 4 hop frames" would yield 4 different-looking kangaroos. The plan solves this by generating the entire cycle in a **single generation** (a sprite sheet), which is internally consistent by construction.

---

## Requirements

- **R1** — A transparent, front-facing kangaroo matching the reference's style, generated via the Higgsfield MCP.
- **R2** — The kangaroo hops in place with visibly articulated (multi-frame) leg motion, looping seamlessly.
- **R3** — Used as the loading character across all four loading surfaces (practice, mock, writing review, learn reader), replacing the SVG as the primary visual.
- **R4** — Graceful degradation: on image-load failure, missing asset, or reduced-motion, fall back to a static frame or the existing hand-drawn SVG — never a broken/blank loader.
- **R5** — No regression to the progress bar or the component's public API; the four loading screens keep working unchanged.
- **R6** — Reduced-motion respected (one `@media (prefers-reduced-motion: reduce)` rule, per the app convention).

---

## Key Technical Decisions

- **KTD1 — Generate the whole hop cycle as ONE sprite sheet, not N separate frames.** A single `generate_image` call produces a horizontal film-strip of the same kangaroo in sequential hop poses. Because every frame comes from one image, cross-frame character consistency is guaranteed by construction — this directly retires the #1 risk of image-model sprites (character drift). Fallback ladder if the sheet is unusable: (A) generate one base kangaroo, then reference-condition each frame on it; (B) single transparent PNG + CSS vertical bob; (C) the existing hand-drawn SVG. See U1.
- **KTD2 — Keep the existing hand-drawn SVG as the fallback.** Rather than deleting last turn's [KangarooLoader.tsx](../src/components/ui/KangarooLoader.tsx) SVG, retain it as the degradation target (asset 404 / `onError` / generation failed). Reuses proven work and preserves graceful degradation (matches the documented `<img onError>` mascot pattern used by `PartnerAvatar`/`NewsCard`).
- **KTD3 — Animate via CSS `background-position` + `steps(N)` on a transparent sprite strip.** The canonical zero-JS sprite technique: a fixed frame-size box, `background-size: (N*100%) 100%`, `animation: roo-cycle <dur> steps(N) infinite`. No new dependency, trivially reduced-motion-gated (freeze on frame 1). Front-facing, hop-in-place (no `translateX`).
- **KTD4 — Preserve the KangarooLoader public API.** `expectedMs` / `size` / `showBar` / `className` stay identical so the four already-wired loading screens ([practice](<../src/app/(app)/practice/[exam]/[part]/loading.tsx>), [mock](<../src/app/(app)/mock/[sessionId]/loading.tsx>), [writing](<../src/app/(app)/dashboard/writing/loading.tsx>), [learn reader](<../src/app/(app)/learn/read/[id]/loading.tsx>)) need no edits. The progress bar is untouched.
- **KTD5 — Front-facing + hop-in-place; "facing left" is a lean, not travel.** Reconciles the two clarifying answers. No horizontal motion; the sense of "moving" comes entirely from the leg-articulated frame cycle.

---

## High-Level Technical Design

Frame-cycle mechanism (sprite sheet → CSS `steps()`):

```
sprite sheet (one Higgsfield generation, transparent):
+--------+--------+--------+--------+--------+--------+
| frame0 | frame1 | frame2 | frame3 | frame4 | frame5 |
| rest   | crouch | launch | apex   | descend| land   |
+--------+--------+--------+--------+--------+--------+
   |
   v
.roo-sprite  (box = one frame; background = whole strip)
  background-size: 600% 100%   (N=6 frames)
  animation: roo-cycle 0.9s steps(6) infinite
  @keyframes roo-cycle { to { background-position-x: -100% } }
  @media (prefers-reduced-motion: reduce) { animation: none }  -> frozen on frame0

render tree in KangarooLoader:
  <div .roo-loader>
    <div .roo-sprite>          <- primary (sprite animation)
    <svg  .roo-stage hidden>   <- fallback (existing hand-drawn kangaroo)
    <hidden <img> load probe>  <- on error: hide .roo-sprite, show .roo-stage
    <div .roo-bar> ...         <- unchanged progress bar
```

The exact fallback-detection seam (load-probe `<img>` vs. always-render-SVG-underneath) is an execution-time choice — see U2.

---

## Implementation Units

### U1. Generate the kangaroo hop sprite sheet (Higgsfield) and place the asset

**Goal:** Produce a transparent, character-consistent, multi-frame hop cycle of the reference kangaroo as a horizontal sprite strip, optimized and committed to `public/`.

**Requirements:** R1, R2, R4 (fallback ladder).

**Dependencies:** none.

**Files:**
- `public/mascot/kangaroo-hop.webp` (new — the transparent sprite strip; `.png` if webp alpha proves lossy)
- `active/gen-kangaroo.mjs` (new, gitignored scratch — only if slicing/padding/optimization with `sharp` is needed, mirroring the documented `active/gen-icons.mjs` pattern)

**Approach:**
- **Primary (KTD1):** one `generate_image` call on `nano_banana_pro` prompting a **horizontal sprite sheet / film strip of the SAME cute kangaroo in ~4-6 sequential hop poses** (rest → crouch → launch → apex → descend → land), front-facing, evenly spaced on a plain flat background, in the reference's line-art chibi style (big rounded ears, blush cheeks, tiny arms, thick curved tail, consistent character and scale across cells). Then `remove_background` for transparency. Poll `job_status(sync:true)`; download `minUrl` (optimized webp) — use `rawUrl` (PNG) if clean alpha needs it. Record the final frame count **N** and per-frame pixel dimensions (fed into U2's CSS).
- **Fallback A** (if cells are non-uniform / not cleanly separable): generate one base front-sit kangaroo, then generate each hop frame conditioned on that base as a reference/character element for consistency; assemble the strip in `active/gen-kangaroo.mjs` (`sharp`). Costs a few more credits (~6-8).
- **Fallback B** (if consistency still can't be achieved): degrade to a single transparent PNG (U2 renders it static with a light CSS bob), or rely on the existing SVG. No hard failure.
- Cap the strip's dimensions so total weight stays in the documented ~60-200KB range; a 6-frame strip should downscale to a modest per-frame box (loaders render ~116-150px).

**Execution note:** This unit retires the plan's main feasibility risk (cross-frame character consistency + clean alpha). **Validate by eyeballing the downloaded strip before starting U2** — uniform cells, same kangaroo, clean edges. If primary and Fallback A both fail, take Fallback B and record which path shipped.

**Patterns to follow:** the documented Higgsfield flow in [.claude/CLAUDE.md](../.claude/CLAUDE.md) (`nano_banana_pro` ~2 credits/image, `job_status(sync:true)`, download `minUrl` webp, `remove_background`, the 4-concurrent-job cap, `active/gen-icons.mjs` `sharp` post-processing, `<img onError>` fallback ethos).

**Test scenarios:** Test expectation: none — asset generation, validated by visual inspection of the transparent strip (uniform frames, consistent character, clean alpha, acceptable file weight).

**Verification:** the strip file exists in `public/mascot/`, opens with transparency, and shows N evenly-spaced consistent hop frames.

---

### U2. Sprite-animate KangarooLoader; keep the SVG as fallback

**Goal:** Render the sprite strip as a front-facing, hop-in-place animation via CSS `steps()`, with the existing inline SVG as the graceful fallback, preserving the progress bar and the component's public API.

**Requirements:** R2, R3, R4, R5, R6.

**Dependencies:** U1 (needs the asset + its frame count N and per-frame aspect ratio).

**Files:**
- `src/components/ui/KangarooLoader.tsx` (modify — add the `.roo-sprite` render path + fallback seam; keep the existing `<svg>` as fallback; unchanged props + progress bar)
- `src/app/globals.css` (modify — add `.roo-sprite` + `@keyframes roo-cycle`; extend the existing `@media (prefers-reduced-motion: reduce)` block to freeze the sprite on frame 0)

**Approach:**
- Add a `.roo-sprite` element sized to one frame (from `size` × the U1 per-frame aspect ratio): `background-image: url(/mascot/kangaroo-hop.webp)`, `background-size: calc(N * 100%) 100%`, `animation: roo-cycle <dur> steps(N) infinite`; `@keyframes roo-cycle { to { background-position-x: -100% } }` (with N a constant/prop matching the asset). Hop **in place** — no `translateX`.
- **Fallback seam (KTD2):** keep the existing hand-drawn `<svg>` in the component as the degradation target. Detect asset availability via a lightweight hidden `<img>` load-probe (`onError` → hide `.roo-sprite`, show the SVG) or by always rendering the SVG beneath and hiding it on successful sprite load — pick the simpler robust seam at execution time. On a genuine 404/decode error the loader shows the SVG, never a blank box.
- **Reduced motion (R6):** in the existing single `@media (prefers-reduced-motion: reduce)` block, set the sprite `animation: none` so it freezes on frame 0 (a clean static kangaroo); the SVG fallback path is already static.
- **API + progress bar (R5):** `expectedMs` / `size` / `showBar` / `className` unchanged; the `.roo-bar` / `.roo-bar-fill` classes and `roo-fill` keyframe are untouched, so the four loading screens need zero edits.
- Front-facing per KTD5; any leftward "lean" lives in the frame art, not in CSS transforms.

**Patterns to follow:** the existing `.roo-*` CSS section and the one-`@media (prefers-reduced-motion)` motion-kill convention in [globals.css](../src/app/globals.css); the `<img onError>` mascot-fallback pattern (`PartnerAvatar`, `NewsCard`); the documented "set `defaultPlaybackRate`/keyframe over transition for repeatable state" motion discipline is not needed here (pure `steps()`).

**Test scenarios:** No test runner is configured in this repo, so coverage is build + visual. Test expectation: none (visual/build). Verification cases to check by eye:
- Happy path: the sprite cycles through all N frames smoothly and loops seamlessly (front-facing, in place).
- Reduced motion: with `prefers-reduced-motion: reduce` emulated, the kangaroo is a static single frame (no cycling).
- Fallback: with the asset URL forced to 404 (rename/devtools-block), the loader renders the hand-drawn SVG instead of a blank box.
- No regression: the progress bar still fills on its `expectedMs` pacing; all four loading screens render with no prop changes.

**Verification:** `npx tsc --noEmit` and `npm run build` green; visual check of the animation + reduced-motion + forced-404 fallback in the browser.

---

### U3. Verify across the four surfaces, build, deploy preview

**Goal:** Confirm the sprite loader looks right on all four loading screens at their sizes, then push and open the Vercel preview per the project's standing deploy ritual.

**Requirements:** R3, R5.

**Dependencies:** U2.

**Files:** none expected (verification only; minor per-surface `size`/spacing tweaks in the four `loading.tsx` files only if a surface looks off).

**Approach:**
- `npm run build` locally (protects Vercel build minutes).
- Restart `npm run dev` (logging to `./active/dev-server.log` + `.err.log`) and eyeball each loader: [practice](<../src/app/(app)/practice/[exam]/[part]/loading.tsx>) (Card context, largest), [mock](<../src/app/(app)/mock/[sessionId]/loading.tsx>) (small, `size=116`), [writing review](<../src/app/(app)/dashboard/writing/loading.tsx>) (Card context), [learn reader](<../src/app/(app)/learn/read/[id]/loading.tsx>) (`size=116`, nested in the hero card).
- Commit + push the working branch (`feat/committed-study-plan`); poll Vercel to `READY`; open the preview; report the URL with the test credentials (`test@nexuswork.app` / `NexusDemo2026!`).

**Execution note:** This is the standing post-change deploy ritual from the project [CLAUDE.md](../.claude/CLAUDE.md) — commit + push preview after every change; never push to production.

**Test scenarios:** Test expectation: none — verification/deploy.

**Verification:** all four loaders render the hopping kangaroo correctly sized/centered; Vercel deploy reaches `READY`; preview opens.

---

## Scope Boundaries

**In scope:** one Higgsfield sprite-sheet generation; sprite animation in `KangarooLoader`; SVG fallback retention; reduced-motion; deploy verification.

### Deferred to Follow-Up Work
- Promoting the kangaroo to a broader **app mascot** (404 page, empty states, streak/reward surfaces) with additional pose variants.
- Lateral **travel** motion (hop-across-the-card) — explicitly out per the "hop in place" decision; revisit only if the in-place cycle feels static.
- Multiple animation states (idle vs. celebrate) or a per-surface pose.

### Not doing
- No `translateX` travel, no drifting-scenery scene, no Higgsfield **video** loop (rejected: no transparency, heavy, hard to loop).
- No change to the progress bar behavior or the KangarooLoader public API.
- No changes to the four `loading.tsx` files beyond optional size/spacing nudges.

---

## Risks & Dependencies

- **R-risk1 — Image model can't produce a clean, uniform, transparent sprite sheet** (cell misalignment, character drift between cells, ragged alpha). *Mitigation:* single-generation sheet (KTD1) + a hard validate-before-wiring gate (U1 execution note) + the A→B→C fallback ladder. This is the primary execution risk and U1 exists to retire it first.
- **R-risk2 — Hop feel / frame timing needs tuning** (steps count vs. perceived smoothness; too fast reads jittery, too slow reads laggy). *Mitigation:* N and the cycle duration are single constants — tune against the real asset. RUNTIME-UNVERIFIED until the preview.
- **R-risk3 — File weight** if a high-res `rawUrl` PNG strip is used. *Mitigation:* prefer `minUrl` webp, downscale to a modest per-frame box, keep total in the documented ~60-200KB band.
- **R-risk4 — Higgsfield credits / concurrency.** Low: one generation ≈ 2 credits against the documented ~80-credit plan; the 4-concurrent-job cap is irrelevant for a single generation. Fallback A adds a few credits.
- **Dependency:** Higgsfield MCP available and authenticated (it is, per this session's tool list); the reference image's style/pose as the art brief.

---

## Sources & Research

- Existing loader (last turn, commit 5141f92): [KangarooLoader.tsx](../src/components/ui/KangarooLoader.tsx), the `.roo-*` section of [globals.css](../src/app/globals.css), and the four wired loading screens. Fresh context — no separate repo-research pass run.
- Higgsfield usage learnings in [.claude/CLAUDE.md](../.claude/CLAUDE.md): `nano_banana_pro` ≈ 2 credits/image, `job_status(sync:true)`, download `minUrl` webp (~60-165KB) vs `rawUrl` PNG, `remove_background` for transparency, the 4-concurrent-job cap, the `active/gen-icons.mjs` `sharp` post-processing pattern, and the `<img onError>` gradient/SVG fallback ethos.
- Reduced-motion + deploy conventions: the project [CLAUDE.md](../.claude/CLAUDE.md) (one `@media (prefers-reduced-motion)` motion-kill; commit+push preview after every change, never production).

No external research was warranted — local grounding is strong (the component was written this session and the Higgsfield/CSS-sprite techniques are documented).

---

## Definition of Done

- A transparent, front-facing kangaroo hop sprite ships in `public/mascot/` and animates in place via CSS `steps()` across all four loading screens.
- Reduced-motion freezes it on a single frame; a failed/missing asset falls back to the existing hand-drawn SVG; the progress bar and loading-screen APIs are unchanged.
- `npm run build` green, pushed to `feat/committed-study-plan`, Vercel preview `READY` and opened with test credentials.
