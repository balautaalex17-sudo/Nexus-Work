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
// it). This layer is the grid's `absolute inset-0` child, so each orb rests at
// `left: calc(42.5% + offsetX - size/2)`.
//
// The idle float (`orb-float` keyframe, in globals.css) animates from
// translate(0,0) to translate(dx,dy) and back, so the orb's TRUE worst-case
// horizontal reach from the centre line is `|offsetX| + |dx|` — not just
// offsetX. The invariant that keeps every orb inside the 96px gap at every
// point of the animation, on every screen >= 1024px wide, is:
//     |offsetX| + |dx| + size/2 <= 44   (4px inside the 48px half-gap)
// The float here is VERTICAL ONLY (dx = 0) so the full budget goes to the REST
// position (the visible "how far apart do they sit" spread the design asks
// for), rather than being split with a horizontal wobble nobody notices.
const HALF_GAP_BUDGET = 44; // 48px half-gap minus a 4px hard safety margin
const MID = 42.5; // % of the grid = centre of the 96px column gap (measured)

interface Orb {
  label: string;
  color: string;
  size: number;
  /** px offset from the gap centre line; negative = toward the text column,
   *  positive = toward the card. Must satisfy |offsetX| + size/2 <= HALF_GAP_BUDGET
   *  (the float is vertical-only, so no extra horizontal drift to budget for). */
  offsetX: number;
  top: string;
  dur: string;
  dy: string;
  /** 0-1 opacity; omit for full. */
  depth?: number;
}

// A single zigzagging column down the middle gap, spread top to bottom. Offsets
// are pushed close to HALF_GAP_BUDGET for each orb's size (a few px of cushion
// under it) so the zigzag is as wide as the fixed-width gap safely allows.
const ORBS: Orb[] = [
  { label: "FCE", color: "#5D7052", size: 56, offsetX: 0, top: "6%", dur: "10.5s", dy: "-13px" },
  { label: "CAE", color: "#183F73", size: 44, offsetX: -20, top: "27%", dur: "12s", dy: "12px" },
  { label: "TOEFL", color: "#2C2C24", size: 46, offsetX: 19, top: "49%", dur: "11.5s", dy: "-12px" },
  { label: "IELTS", color: "#C18C5D", size: 42, offsetX: -21, top: "71%", dur: "9.5s", dy: "11px" },
  { label: "DELE", color: "#C18C5D", size: 50, offsetX: 17, top: "91%", dur: "11s", dy: "-11px" },
];

if (process.env.NODE_ENV !== "production") {
  for (const orb of ORBS) {
    const reach = Math.abs(orb.offsetX) + orb.size / 2;
    if (reach > HALF_GAP_BUDGET) {
      // eslint-disable-next-line no-console
      console.warn(
        `HeroOrbs: "${orb.label}" reach ${reach}px exceeds the safe budget ${HALF_GAP_BUDGET}px — it could overlap the text column or the card.`,
      );
    }
  }
}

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
              "--orb-dx": "0px",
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
