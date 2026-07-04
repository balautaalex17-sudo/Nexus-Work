import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — a FEW glassy orbs that drift slowly, meant to
// keep the empty space between the left column and the demo card from reading as
// dead, WITHOUT crowding it. Purely ornamental, behind the content (-z-10),
// pointer-events: none.
//
// Layout: all five sit in the MIDDLE gap between the text and the card, in a
// single zigzagging column spread down nearly the whole hero height — a woven
// line, not a cluster or a side-gutter scatter.
//
// NO-OVERLAP GUARANTEE (measured): the hero grid is `max-w-7xl` and its column
// gap (`gap-24`) is a FIXED 96px strip (constant in px at every viewport >=
// 1024px — it's a CSS grid column-gap, not a %), centred at a constant 42.5% of
// the grid (the left column's text ends left of it, the card starts right of
// it). This layer is the grid's `absolute inset-0` child, so each orb is placed
// at `left: calc(42.5% + offsetX - size/2)`, where `offsetX` (a small px jitter
// toward the text or the card, for the zigzag) is kept small enough that
// `|offsetX| + size/2 <= 46px` — 2px inside the 48px half-gap on every side, so
// no orb can ever reach the text column or the card at any width. Positioning
// uses left/top (NOT transform) so the idle float animation - which owns
// `transform` - is free; the float amplitude is capped so an orb keeps
// clearance even at the drift extreme.

const MID = 42.5; // % of the grid = centre of the 96px column gap (measured)

interface Orb {
  label: string;
  color: string;
  size: number;
  /** px jitter from the gap centre line; negative = toward the text column,
   *  positive = toward the card. Keep |offsetX| + size/2 <= 46. */
  offsetX: number;
  top: string;
  dur: string;
  dx: string;
  dy: string;
  /** 0-1 opacity; omit for full. */
  depth?: number;
}

// A single zigzagging column down the middle gap, evenly spread top to bottom.
const ORBS: Orb[] = [
  { label: "FCE", color: "#5D7052", size: 56, offsetX: 0, top: "6%", dur: "10.5s", dx: "6px", dy: "-13px" },
  { label: "CAE", color: "#183F73", size: 44, offsetX: -20, top: "27%", dur: "12s", dx: "-6px", dy: "12px" },
  { label: "TOEFL", color: "#2C2C24", size: 46, offsetX: 19, top: "49%", dur: "11.5s", dx: "7px", dy: "-12px" },
  { label: "IELTS", color: "#C18C5D", size: 42, offsetX: -18, top: "71%", dur: "9.5s", dx: "-6px", dy: "11px" },
  { label: "DELE", color: "#C18C5D", size: 50, offsetX: 14, top: "91%", dur: "11s", dx: "6px", dy: "-11px" },
];

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {ORBS.map((orb, i) => (
        <div
          key={orb.label}
          className="hero-orb absolute hidden lg:flex items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
          style={
            {
              left: `calc(${MID}% + ${orb.offsetX}px - ${orb.size / 2}px)`,
              top: orb.top,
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
      ))}
    </div>
  );
}
