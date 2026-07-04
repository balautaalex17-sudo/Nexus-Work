import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — glassy orbs SCATTERED in the middle gap
// between the left text column and the demo card, so the empty middle reads
// full without crowding either side. Purely ornamental, behind the content
// (-z-10), pointer-events: none.
//
// NOT a single vertical line: the orbs vary in size, side (offsetX), and use
// irregular vertical spacing — with a couple of side-by-side pairs and an
// off-centre orb — so the group reads as a loose constellation, not a column.
//
// NO-OVERLAP GUARANTEE (measured): the hero grid is `max-w-7xl` and its column
// gap (`gap-24`) is a FIXED 96px strip (constant in px at every viewport >=
// 1024px — it's a CSS grid column-gap, not a %), centred at a constant 42.5% of
// the grid. This layer is the grid's `absolute inset-0` child, so each orb
// rests at `left: calc(42.5% + offsetX - size/2)`. The idle float is VERTICAL
// ONLY (dx = 0), so an orb's worst-case horizontal reach from the centre line
// is exactly `|offsetX| + size/2` — kept within half the gap minus a safety
// margin, so no orb can drift into the text or the card at any width >= 1024px.
const HALF_GAP_BUDGET = 44; // 48px half-gap minus a 4px hard safety margin
const MID = 42.5; // % of the grid = centre of the 96px column gap (measured)

// Old palette — the three brand accents, cycled.
const MOSS = "#5D7052";
const CLAY = "#C18C5D";
const INK = "#2C2C24";

interface Orb {
  label: string;
  color: string;
  size: number;
  /** px offset from the gap centre line; negative = toward the text, positive =
   *  toward the card. Must satisfy |offsetX| + size/2 <= HALF_GAP_BUDGET. */
  offsetX: number;
  top: string;
  dur: string;
  dy: string;
}

// A loose scatter (not an evenly-spaced zigzag): irregular heights, a couple of
// opposite-side pairs sitting close vertically, one pulled near centre, varied
// sizes — so the middle looks filled rather than a thin line down the gap.
const ORBS: Orb[] = [
  { label: "FCE", color: MOSS, size: 52, offsetX: -17, top: "7%", dur: "10.5s", dy: "-13px" },
  { label: "IELTS", color: CLAY, size: 40, offsetX: 23, top: "16%", dur: "9.5s", dy: "11px" },
  { label: "TOEFL", color: INK, size: 46, offsetX: -20, top: "34%", dur: "11.5s", dy: "-12px" },
  { label: "CAE", color: MOSS, size: 38, offsetX: 24, top: "45%", dur: "10s", dy: "12px" },
  { label: "DELE", color: CLAY, size: 50, offsetX: -5, top: "59%", dur: "11s", dy: "-11px" },
  { label: "CPE", color: INK, size: 40, offsetX: 22, top: "71%", dur: "9.5s", dy: "12px" },
  { label: "PET", color: MOSS, size: 44, offsetX: -21, top: "87%", dur: "10.5s", dy: "-11px" },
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
