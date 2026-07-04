import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — glassy orbs drifting in the OUTER GUTTERS of
// the hero grid (left of the text column, right of the demo card). They
// ALTERNATE side + colour, sit larger, and are spread far apart down the whole
// hero height. Purely ornamental, behind the content (-z-10), pointer-events:none.
//
// NO-OVERLAP GUARANTEE (by construction, no per-width math needed): this layer
// is the hero grid's `absolute inset-0` child, so its coordinate box IS the
// centred content band. Each orb is anchored ENTIRELY OUTSIDE that band —
// `left: -(size + GAP)` (its inner edge sits GAP px left of the band) or
// `right: -(size + GAP)` — and the idle float is VERTICAL ONLY (dx = 0), so an
// orb can never drift into the text column or the card at ANY viewport width.
// The Section is `overflow-hidden`, so on narrower screens the outer part of an
// orb is simply clipped off-screen (a soft half-bubble at the edge) instead of
// colliding with content. Hidden below lg (the hero stacks to one column there,
// so there are no gutters).
const GAP = 16; // px clearance between an orb's inner edge and the content band

const MOSS = "#5D7052";
const CLAY = "#C18C5D";

// Tinted glass fill/border per accent, so the alternating colour reads clearly
// (not just a coloured label on a white bubble).
const TINT: Record<string, { fill: string; border: string }> = {
  [MOSS]: { fill: "rgba(93,112,82,0.18)", border: "rgba(93,112,82,0.42)" },
  [CLAY]: { fill: "rgba(193,140,93,0.20)", border: "rgba(193,140,93,0.44)" },
};

interface Orb {
  label: string;
  side: "left" | "right";
  color: string;
  size: number;
  top: string;
  dur: string;
  dy: string;
}

// Alternating side + colour, spread top-to-bottom with generous distance.
const ORBS: Orb[] = [
  { label: "FCE", side: "left", color: MOSS, size: 74, top: "5%", dur: "10.5s", dy: "-13px" },
  { label: "IELTS", side: "right", color: CLAY, size: 62, top: "27%", dur: "11.5s", dy: "12px" },
  { label: "TOEFL", side: "left", color: MOSS, size: 68, top: "50%", dur: "9.5s", dy: "-12px" },
  { label: "DELE", side: "right", color: CLAY, size: 80, top: "72%", dur: "11s", dy: "-11px" },
  { label: "CAE", side: "left", color: MOSS, size: 58, top: "93%", dur: "10s", dy: "11px" },
];

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {ORBS.map((orb, i) => {
        const tint = TINT[orb.color];
        const pos: CSSProperties =
          orb.side === "left"
            ? { left: -(orb.size + GAP) }
            : { right: -(orb.size + GAP) };
        return (
          <div
            key={orb.label}
            className="hero-orb absolute hidden lg:flex items-center justify-center rounded-full shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
            style={
              {
                ...pos,
                top: orb.top,
                width: orb.size,
                height: orb.size,
                background: tint.fill,
                border: `1px solid ${tint.border}`,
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
                  "radial-gradient(75% 55% at 32% 24%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%)",
              }}
            />
            <span
              className="relative font-display text-[13px] font-bold tracking-tight"
              style={{ color: orb.color }}
            >
              {orb.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
