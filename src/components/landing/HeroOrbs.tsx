import type { CSSProperties } from "react";

// Decorative hero ambience: glassy exam orbs ("bubbles") that drift slowly in
// the OUTER GUTTERS beside the hero content. Purely ornamental, behind the
// content (-z-10), pointer-events: none.
//
// NO-OVERLAP GUARANTEE: this layer is positioned relative to the hero CONTENT
// band (the grid is `relative`, this is its `absolute inset-0` child), and every
// orb is pushed ENTIRELY outside that band into the side gutter via a negative
// `left`/`right` offset of `-(size + GAP)`. So an orb can never sit on top of the
// left column or the demo card at ANY viewport width - it lives strictly left of
// content-left or right of content-right. On narrow viewports the gutter is thin
// and the hero Section's `overflow-hidden` simply clips the off-screen part (a
// soft half-bubble at the edge), never a collision with text.
//
// Positioning uses left/right offsets (NOT transform) so the idle float
// animation - which owns `transform` - is free; the float amplitude is capped at
// |dx| <= 10px and GAP = 18px, so even at the extreme of the drift the orb keeps
// ~8px clearance from the content edge. No backdrop-blur (heavy on moving
// elements), no cursor parallax (a per-frame mousemove rAF). Hidden below `lg`:
// on the single-column mobile hero there are no gutters, so the orbs would
// collide with the headline.

const GAP = 18;

interface Orb {
  label: string;
  color: string;
  size: number;
  side: "left" | "right";
  /** vertical anchor within the hero band (top unless `bottom` is set) */
  top?: string;
  bottom?: string;
  dur: string;
  dx: string;
  dy: string;
  /** 0-1, back-to-front depth - fainter orbs read as further away. */
  depth?: number;
}

// Nine orbs = the nine exams, stacked down the two side gutters (5 left, 4
// right). Sizes/opacity vary for depth. Kept <= 64px so a full orb fits an ~80px
// gutter (>= ~1440px wide) without clipping.
const ORBS: Orb[] = [
  // Left gutter, top -> bottom
  { label: "IELTS", color: "#C18C5D", size: 62, side: "left", top: "2%", dur: "8.5s", dx: "9px", dy: "-16px" },
  { label: "KET", color: "#5D7052", size: 46, side: "left", top: "26%", dur: "12s", dx: "8px", dy: "13px", depth: 0.7 },
  { label: "FCE", color: "#5D7052", size: 56, side: "left", top: "50%", dur: "10.5s", dx: "-9px", dy: "15px" },
  { label: "PET", color: "#183F73", size: 44, side: "left", top: "72%", dur: "11s", dx: "9px", dy: "-11px", depth: 0.72 },
  { label: "DELF", color: "#C18C5D", size: 52, side: "left", bottom: "2%", dur: "10s", dx: "-8px", dy: "-14px", depth: 0.85 },
  // Right gutter, top -> bottom
  { label: "CAE", color: "#183F73", size: 54, side: "right", top: "5%", dur: "9.5s", dx: "9px", dy: "13px" },
  { label: "CPE", color: "#2C2C24", size: 46, side: "right", top: "30%", dur: "12.5s", dx: "-10px", dy: "-12px", depth: 0.7 },
  { label: "DELE", color: "#C18C5D", size: 48, side: "right", top: "55%", dur: "10.5s", dx: "10px", dy: "12px", depth: 0.78 },
  { label: "TOEFL", color: "#2C2C24", size: 60, side: "right", bottom: "4%", dur: "11.5s", dx: "-9px", dy: "-14px" },
];

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {ORBS.map((orb, i) => {
        // Anchor to the content edge, then push fully into the gutter.
        const sidePos: CSSProperties =
          orb.side === "left" ? { left: -(orb.size + GAP) } : { right: -(orb.size + GAP) };
        const vPos: CSSProperties = orb.bottom ? { bottom: orb.bottom } : { top: orb.top };
        return (
          <div
            key={orb.label}
            className="hero-orb absolute hidden lg:flex items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
            style={
              {
                ...sidePos,
                ...vPos,
                width: orb.size,
                height: orb.size,
                opacity: orb.depth ?? 1,
                "--orb-dur": orb.dur,
                "--orb-dx": orb.dx,
                "--orb-dy": orb.dy,
                "--orb-delay": `${i * -1.5}s`,
              } as CSSProperties
            }
          >
            {/* crafted-glass top highlight */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "radial-gradient(75% 55% at 32% 24%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 60%)",
              }}
            />
            <span className="relative font-display text-[12px] font-bold tracking-tight" style={{ color: orb.color }}>
              {orb.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
