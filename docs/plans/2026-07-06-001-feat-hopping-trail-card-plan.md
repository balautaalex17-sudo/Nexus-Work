# Plan — The Hopping-Trail card (landing feature strip → rich parchment loop)

Date: 2026-07-06 · Branch: test/classroom-demo · Scope: **only** the landing feature strip
([FeatureStrip.tsx](../../src/components/landing/FeatureStrip.tsx)). Do NOT touch the exam
badges, the "fresh" pills, or the steps/demo section.

Decisions locked with Alex (AskUserQuestion):
- **Motion model:** 4 stations, each kangaroo hops **in place**; the trail + botanicals animate around them.
- **Frames:** **12 drawn frames** per kangaroo (buttery), one sprite sheet each, `steps(12)` in CSS.
- **Assets:** Alex generates the sprite sheets in ChatGPT (his own subscription; zero Higgsfield credits). I cut them out + wire.

---

## 1. What the card becomes (anatomy of the reference)

One wide aged-parchment card that replaces the flat grid:

```
   BUCLA DE EXERSARE                (eyebrow, clay, uppercase)
   De la o întrebare nouă…          (serif heading)
 ┌──────────────────────────────────────────────────────────────┐
 │ 🌿                                                        🌿   │  botanical corners
 │      (1)          (2)          (3)          (4)                │  numbered rings
 │      🦘           🦘           🦘           🦘        again ↻  │  kangaroos hop in place
 │   ·····∿·······∿·······∿·······∿·······∿·······∿·······∿·⟳    │  one dotted green trail
 │   Generat…    Corectat…    Explicat…   Greșeli…               │  label + sub
 └──────────────────────────────────────────────────────────────┘
```

Layers, back→front:
1. **Parchment surface** — warm `#F3EEE6` fill, `rounded-[1.75rem]`, `1px #E6DCCD` border, soft inner shadow + a faint top vignette (aged-paper feel). Optional low-opacity noise via an inline data-URI (no external asset → CSP-safe).
2. **Botanical layer** — hand-authored sketchy SVG sprigs in the two top corners + a few scattered small leaves near the trail. Inline SVG, `currentColor` sage. (Alex can also gen these; see §3.C.)
3. **Trail** — ONE full-width dotted SVG path with gentle crests between stations, sage green, ending in a small circular "again ↻" glyph on the right. Reuses my trail lessons: single path, `pathLength`, `preserveAspectRatio="none"`, anchored at the feet line.
4. **4 stations** — each = numbered ring (thin SVG circle + serif numeral) · sprite viewport (the hopping kangaroo) · contact shadow · label · sub.

Responsive: desktop = 4 columns with the horizontal trail behind. **Mobile = 2×2**, trail drops to a short per-station stitch (same degrade rule the current strip + my earlier trail work use — a full-width horizontal trail can't survive a 2-col wrap).

---

## 2. Background animations (Alex asked for "a lot" — tasteful, GPU-budgeted)

All transform/opacity only. GPU rules from my lessons: **never `will-change` more than a handful of elements; no `backdrop-blur` on anything that moves; cap drifting particles ≤ 5.** Registered in the app's (force-enabled) reduced-motion block for correctness.

| # | Animation | Element | Notes |
|---|-----------|---------|-------|
| 1 | **In-place hop** (the star) | `.feature-sprite-track` `<img>` | `steps(12)` translateX 0→-100%; per-station out-of-phase `--dur`/`--delay`. This is the only sprite motion. |
| 2 | **Contact shadow** squash+fade | separate `<span>` OUTSIDE the sprite viewport | tracks the hop's rise (my grounding-polish lesson): scale/opacity down at apex. Same dur+delay as the sprite. |
| 3 | **Trail flow** | dashed path (or a masked highlight) | slow left→right dash drift; very subtle, reads as "current." |
| 4 | **Rolling active-station** | the 4 numbered rings | a conductor sweeps 1→2→3→4→"again" on the loop cadence, briefly brightening each ring — gives the *loop feeling* without a traveling kangaroo. JS `setTimeout` chain gated by the IntersectionObserver (like the loader conductor). |
| 5 | **Botanical sway** | corner sprigs + scattered leaves | gentle rotate about the stem base, out of phase. |
| 6 | **Drifting petals/spores** | ≤ 5 tiny elements | slow diagonal drift + fade across the card; low opacity. |
| 7 | **"again ↻" glyph** | the loop marker | slow continuous rotation. |
| 8 | **Card entrance** | keep existing `.feature-item` cascade reveal | unchanged. |

If it starts to feel busy or drops frames on Alex's (GPU-impaired) machine, cut 6 first, then 3 — 1/2/4 are the load-bearing ones.

---

## 3. What Alex generates in ChatGPT (the immediate action)

### A. The 4 kangaroo sprite sheets (one per station, 12 frames each)

**One shared template — paste it 4×, swapping the two `[[…]]` fills.** Generate each as a **4-columns × 3-rows grid** (12 frames) in ONE image so the character can't drift between separate generations (my #1 sprite-consistency lesson: whole cycle in one image). Request the **largest square (1024×1024)**.

> Draw a **sprite sheet** of a single cute cartoon **kangaroo wearing a small graduation cap**, hand-drawn **sketchy ink outline** with soft caramel-tan fur, in a warm children's-book style. Show **12 frames of ONE smooth [[ACTION]] animation cycle that loops seamlessly** (frame 12 flows back into frame 1). Arrange the 12 frames in a neat **4-columns × 3-rows grid**, read left-to-right then top-to-bottom. **Critical:** it is the **exact same character in every frame** — same cap, same fur color, same proportions, same line weight — only the body pose changes between frames. Front-facing, upright, centered in each cell, roughly the same size in every cell. Plain solid **off-white (#FAF7F0) background**, even lighting. **No grid lines, no borders between cells, no numbers, no text, no cast shadows, no ground line.** Even, generous spacing between frames so no two frames touch.

The 4 fills for `[[ACTION]]`:

| Station | i18n key | `[[ACTION]]` fill |
|---------|----------|-------------------|
| 1 · Generated | `generated` | **sitting upright reading a small tablet, gently bobbing/breathing and turning a page** (calm idle, small motion) |
| 2 · Marked | `marked` | **a joyful hop in place — crouch, push off, tuck legs at the top, land, settle** (the big bouncy cycle) |
| 3 · Explained | `explained` | **sitting and thinking, one paw raised, a tiny lightbulb blink, ears and tail flicking** (thoughtful idle) |
| 4 · Remembered | `remembered` | **hopping in place while wearing a small backpack that bobs with each hop** (steady hop, pack sways) |

**If a 12-frame grid drifts** (character changes across cells — the known risk at 12): fall back to **two horizontal strips of 6 frames each** — generate strip 1, then in the same chat say *"same character, same style — now the other 6 in-between frames of the cycle as one horizontal row of 6"* (upload strip 1 as reference). I combine the two rows into the 12-frame sheet in the pipeline.

**Tips that make cutout clean:** flat off-white bg (done above), cap + backpack drawn INTO each frame (not added later), no ground shadow (my cutout punches holes through feet-connected shadows).

### B. (optional) A hand-drawn "again ↻" loop glyph
Only if the SVG version doesn't match the ink style. Prompt: *"a small hand-drawn sketchy ink circular-arrow loop icon, sage green, on plain off-white, no text."*

### C. (optional) Botanical sprigs
Default is inline SVG I author. If Alex wants the exact reference look: *"a few delicate hand-drawn sketchy ink botanical sprigs — thin stems with small leaves — sage green on plain off-white, scattered, no text, transparent-friendly flat background."*

---

## 4. Sprite pipeline (I do this — reuse + extend the existing script)

Extend [active/gen-feature-sprites.mjs](../../active/gen-feature-sprites.mjs) (already does the hard parts):
- ensureAlpha → **ink-dilation** (close hairline gaps) → **connectivity-bounded border flood fill** (clear bg) → **connected-component labeling** (keep components ≥ FLOOR, drop specks).
- **New: grid split.** Currently sorts components by centroid-x (single row). For a 4×3 grid: sort the 12 kept components by centroid-**y**, split into **3 groups of 4**, sort each group by x → frame order row-major. Warn if ≠ 12 found.
- Common vertical band per row + uniform cell + downscale to `TARGET_H`. Output ONE 12-cell horizontal strip webp per kangaroo. Emit `{ aspect: cellW/cellH }` for the CSS.
- **Preview on pink AND cream** (existing) — check every frame for holes in the feet before wiring.

Output filenames: **new** (`feature-write-12.webp` etc.) so any stale PWA SW cache misses them. `/mascot/` is already SW-bypassed + middleware-excluded.

## 5. Component + CSS (I do this)

**[FeatureStrip.tsx](../../src/components/landing/FeatureStrip.tsx) rebuild:**
- Parchment card wrapper + botanical SVG layer + the trail SVG + the 4 stations.
- Each station: numbered ring, **`.feature-sprite` viewport** (`overflow:hidden`, `aspect-ratio` = the emitted cell aspect) wrapping an **`<img>` `.feature-sprite-track`** (`width:1200%`, `max-width:none` to beat Tailwind's `img{max-width:100%}`, `animation: kg-hop <dur> steps(12) <delay> infinite`), the contact-shadow `<span>`, label, sub. **Keep `<img>` + `onError` → Phosphor fallback** (a CSS background can't report a load error).
- The rolling active-station conductor (IntersectionObserver-gated `setTimeout` chain).
- Eyebrow + heading above the card.

**globals.css:** new keyframes `kg-hop`, `roo-shadow`, `trail-flow`, `station-pulse`, `botanic-sway`, `petal-drift`, `again-spin`; register them in the existing reduced-motion block. Remove the now-unused `feature-float` if nothing else uses it.

**i18n (all 4 locales, same commit — parity guard):** add `landing.loop.eyebrow`, `landing.loop.title`, `landing.loop.again`. Reuse existing `landing.features.*` labels/subs. Romanian values from the reference ("Bucla de exersare" / "De la o întrebare nouă la o amintire durabilă." / "din nou"). Numerals 1-4 are literals (no i18n).

## 6. Verify (my standard visual loop)
1. **Freeze-frame HTML harness** in `active/` — render each 12-cell strip frozen at `translateX(-k/12·100%)` for k=0..11; headless-Chrome screenshot; confirm the `steps(12)` math lands one frame per step and the character is consistent. Do this BEFORE wiring.
2. **CDP screenshot** the live card at desktop (1280) + mobile (390) — check no page overflow, trail alignment at the feet line, no feet-holes, mobile 2×2 degrade.
3. `npx tsc --noEmit` + `npm run build` (stop dev first — building while dev runs corrupts `.next`).
4. Then commit + push the branch for the Vercel preview.

## 7. Risks / gotchas (from lessons)
- **12-frame consistency** is the real risk (accepted) — the 2×6 fallback in §3.A is the safety net.
- **Cutout holes through feet** — verify on the pink preview, never trust the cream one.
- **GPU budget** — Alex's machine has a weak compositor; keep `will-change` to a handful, no `backdrop-blur` on movers, ≤5 petals.
- **Mobile** — horizontal trail must degrade to per-station stitches on the 2×2 wrap.
- **Concurrent edits** — Alex edits `test/classroom-demo` in his IDE between turns; stage only my files (`git add <paths>`, never `-A`), re-read before write.
