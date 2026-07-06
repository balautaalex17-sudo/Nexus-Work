# Plan — Rough hand-drawn "Hopping Trail" (sequential conductor + sketchbook look)

Date: 2026-07-06 · Branch: test/classroom-demo (port to feat/committed-study-plan after approval)
Scope: only the landing feature strip ([FeatureStrip.tsx](../../src/components/landing/FeatureStrip.tsx)) + its assets.

Alex's direction (new reference image):
1. **Base the animation on the ORIGINAL conductor** (one mascot awake at a time, in order) — NOT the all-at-once version I just built — and **improve it**.
2. **Animations play one after the other** (sequential, looping).
3. **Rougher background** like the reference: sketchbook cream paper, mossy painted corners, scattered pencil botanicals + bird-tracks + grass tufts, a wobbly hand-drawn border, a green brush-highlight under the heading.
4. **Rougher hand-drawn kangaroos** — light cream pencil-sketch style (like the reference / Alex's original ink art), not the polished caramel cartoons.

The original conductor still exists at `b7d9dc0` and is saved to `active/orig-featurestrip.tsx` — this plan bases the sequencing on it verbatim and layers improvements + the new look.

---

## 1. Animation — the original sequential conductor, improved

**Kept from the original** ([orig-featurestrip.tsx](../../active/orig-featurestrip.tsx)):
- ONE master timeline, ONE mascot awake at a time: beat 0→1→2→3→"again" wink→quiet rest→loop.
- A **travel-dot** glides the feet line from mascot to mascot (the visible thread).
- The trail **draws once** on entrance (mask + `pathLength` dashoffset 1→0), then holds.
- Hover / tap wakes a card directly; the conductor **pauses off-screen**.
- Each mascot plays an **integer number of sprite cycles** so it always parks on frame 0.

**Improvements (the "improve those" ask):**
| # | Improvement | Why |
|---|-------------|-----|
| 1 | **Spotlight the awake mascot** — the 3 resting ones sit at ~0.5 opacity + slightly desaturated; the awake one is full-color and animating. | Makes "one at a time" unmistakable and calm. |
| 2 | **Travel-dot gets a soft comet-glow + a tiny hop arc** as it moves between stations, ease-in-out. | The thread feels alive, not a sliding pixel. |
| 3 | **Active number ring pops** — tint + gentle scale when its card wakes, settling as it sleeps. | Reinforces the current step. |
| 4 | **Very subtle trail dash-drift** after the draw (slow). | The path breathes without ambient churn. |
| 5 | **"again" curl draws + winks** at beat 4, then everything goes still for the rest beat. | Stillness reads as intentional. |
| 6 | **Gentle botanical/grass sway** on the rough-bg sprigs (slow, low amplitude); bird-tracks static. | Ties the sketchbook ambiance in without noise. |
| 7 | **Heading brush-highlight draws in** on entrance (green scribble under the key words). | Matches the reference's hand-marked heading. |

All transform/opacity, GPU-budgeted (the conductor means only ONE sprite animates at a time — cheap), registered in the (force-enabled) reduced-motion block.

---

## 2. Rough hand-drawn kangaroo sprites (regenerate via gpt-image-2)

Replace the caramel cartoons with **light-cream pencil-sketch** kangaroos matching the reference. One small sprite sheet per station (horizontal strip, cut by the existing pipeline). Shared style block + per-station pose/frames:

**Style (every prompt):** *rough hand-drawn pencil-and-ink sketch of a kangaroo, LIGHT CREAM / off-white body with a loose sketchy charcoal-pencil outline, soft graphite shading, natural kangaroo proportions, small black graduation cap, warm storybook pencil-sketch style, on a plain solid off-white #FAF7F0 background, no grid lines / numbers / text / cast shadows / ground line, even spacing.*

| Station | Pose (matches reference) | Frames |
|---|---|---|
| 1 · Generated | sitting on tail, **reading a small tablet/slate**, calm — subtle look-down/up/page | 4 |
| 2 · Marked | a **full mid-air leap** (crouch → push → airborne stretched → apex tuck → land) | 6 |
| 3 · Explained | sitting, **one paw to the chin thinking**, ears/tail flick, small "aha" | 4 |
| 4 · Remembered | **walking with a small backpack** (contact → pass → contact walk cycle) | 5 |

Risk: the rough sketch style is **harder to keep consistent across frames** than the clean cartoon (looser line = more drift). Mitigation: generate one station, judge consistency; if it drifts, drop to 3-4 bolder-differentiated frames + lean more on the CSS motion arc. Pipeline reused verbatim ([gen-trail-sprites.mjs](../../active/gen-trail-sprites.mjs), baseline-aligned, pink/cream preview check).

---

## 3. Rough sketchbook background

Two layers:
- **A generated texture PLATE** (gpt-image-2) used as the card's `background-image` (cover): *rough sketchbook cream paper with subtle grain; the four corners washed with rough, irregular mossy sage-green paint edges (torn look); scattered delicate pencil botanical sprigs, a few tiny bird-track marks, small grass tufts along the bottom; muted sage + warm cream; NO text, NO animals, NO central border — leave the large central area open and clean.* Ambient texture tolerates cover-scaling.
- **An authored wobbly rounded-rect BORDER** as an inline SVG overlay (a slightly irregular hand-drawn stroke, sage ink) that scales to the card so it always frames the content — a baked border can't reflow, so this stays SVG.

Botanicals/grass/bird-tracks come baked in the plate (cheap, authentic). A couple of **foreground** sprigs stay as small inline SVGs so they can sway (improvement #6).

## 4. Heading brush-highlight
The heading is `loop.title` (already `De la o întrebare nouă la o amintire durabilă.` in RO). Add a rough **green brush-highlight + underline scribble** behind the last clause as an inline SVG (hand-drawn look), drawing in on entrance — matches the reference.

## 5. Component / CSS
- Rewrite [FeatureStrip.tsx](../../src/components/landing/FeatureStrip.tsx) basing the conductor + trail + travel-dot on `orig-featurestrip.tsx`, swapping in the new rough sprites, the plate background, the wobbly SVG border, the spotlight/improvement logic, and the heading highlight. Keep the current `loop.*` + `features.*` i18n (no new keys → parity stays 1511). Keep the `<img>`+`onError`→Phosphor fallback and the self-contained IntersectionObserver.
- globals.css: replace my always-on `.trail-*` block with the conductor-driven classes (sprite `steps()` + gross-motion arc applied ONLY while a card is `playing`, spotlight dim, travel-dot glow, number pop, trail draw+drift, heading-highlight draw, sway). Register in the reduced-motion block.

## 6. Assets to generate (on approval)
1 background plate + 4 rough kangaroo strips (5 gpt-image-2 calls). New filenames (`trail-rough-*.webp`, `trail-bg.webp`) so the PWA SW misses stale cache.

## 7. Verify
Freeze-frame harness (steps math) → dev-server CDP screenshot desktop + mobile (spotlight, trail draw, one-at-a-time, no overflow, mobile 2×2) → tsc → i18n parity. Commit + push preview.

## 8. Branch
Build on **test/classroom-demo** first (active). After you approve the look on the preview, port to **feat/committed-study-plan** (same worktree method as before). Both then carry the rough sequential version.

## Open question for Alex
The rough background: I'm planning to **generate a texture plate** (fastest way to the authentic rough look) + author the wobbly border in SVG. If you'd rather I hand-build the whole background in SVG/CSS (crisper at all sizes, but less genuinely "rough"), say so — the plate is my recommendation.
