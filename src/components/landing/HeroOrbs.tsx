import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — glassy orbs scattered across the empty
// middle between the left text column and the (right-aligned) demo card, so the
// gap reads full without crowding either side. Purely ornamental, behind the
// content (-z-10), pointer-events: none. Fewer than before, spread wider.
//
// MEASURED GEOMETRY (headless probe, grid = max-w-7xl, card is lg:justify-end):
//   viewport    left-content ends   card starts
//   1024px          37.6%              47.8%   (only the 96px column gap is free)
//   1200px          38.3%              48.6%
//   >=1366px        38.7%              55.0%   (band caps at 1280 → 208px free)
// So the RIGHT part of the middle (~48-52% — the red-line region) is only empty
// on screens >= ~1366px; below that the card occupies it.
//
// TWO TIERS, so no orb ever overlaps content at any width:
//   • CORE  (`wide: false`) — centre kept inside the always-free zone
//     [~39.5%, ~46.3%] (worst case = 1024px). Shown at all lg widths.
//   • WIDE  (`wide: true`)  — centre in [~40%, ~53.5%], filling the red-line
//     region. Shown ONLY >= 1366px (`min-[1366px]:flex`), where the card has
//     retreated to 55% and that space is guaranteed empty.
// The idle float is VERTICAL ONLY (dx = 0), so horizontal reach = the rest
// position; the dev assertion below enforces the per-tier safe band.

const MOSS = "#5D7052";
const CLAY = "#C18C5D";
const INK = "#2C2C24";
const NAVY = "#183F73";

// Per-tier safe horizontal band (centre ± half-width must stay inside), from
// the measured worst-case width for that tier, minus a ~1.5% safety margin.
const SAFE = {
  core: { gridW: 945, lo: 39.5, hi: 46.3 }, // always visible; worst case 1024px
  wide: { gridW: 1280, lo: 40.2, hi: 53.5 }, // >= 1366px; card at 55%
} as const;

interface Orb {
  label: string;
  color: string;
  size: number;
  /** Bubble CENTRE as a % of the grid width. */
  leftPct: number;
  /** true = only shown >= 1366px, may sit in the red-line region toward the card. */
  wide: boolean;
  top: string;
  dur: string;
  dy: string;
}

// Eight bubbles (incl. navy), well spaced: three core near ~42.5% (always on),
// five wide filling the region toward the card (~46-51%) on wide screens.
// Palette cycles moss/clay/ink/navy; irregular heights + varied sizes so the
// group reads as a loose scatter with clear gaps, not a line or a cluster.
const ORBS: Orb[] = [
  { label: "FCE", color: MOSS, size: 48, leftPct: 42.8, wide: false, top: "9%", dur: "10.5s", dy: "-13px" },
  { label: "IELTS", color: CLAY, size: 40, leftPct: 49, wide: true, top: "6%", dur: "9.5s", dy: "11px" },
  { label: "CAE", color: NAVY, size: 46, leftPct: 45.8, wide: true, top: "25%", dur: "11.5s", dy: "-12px" },
  { label: "TOEFL", color: NAVY, size: 42, leftPct: 43.2, wide: false, top: "43%", dur: "10s", dy: "12px" },
  { label: "DELE", color: MOSS, size: 42, leftPct: 51, wide: true, top: "48%", dur: "11s", dy: "-11px" },
  { label: "CPE", color: INK, size: 44, leftPct: 47.2, wide: true, top: "68%", dur: "9.5s", dy: "12px" },
  { label: "PET", color: CLAY, size: 44, leftPct: 42.6, wide: false, top: "80%", dur: "10.5s", dy: "-11px" },
  { label: "DELF", color: NAVY, size: 38, leftPct: 50.5, wide: true, top: "90%", dur: "11.5s", dy: "11px" },
];

if (process.env.NODE_ENV !== "production") {
  for (const orb of ORBS) {
    const s = SAFE[orb.wide ? "wide" : "core"];
    const halfPct = (orb.size / 2 / s.gridW) * 100;
    const left = orb.leftPct - halfPct;
    const right = orb.leftPct + halfPct;
    if (left < s.lo || right > s.hi) {
      // eslint-disable-next-line no-console
      console.warn(
        `HeroOrbs: "${orb.label}" (${orb.wide ? "wide" : "core"}) spans ${left.toFixed(1)}%–${right.toFixed(1)}%, outside the safe band ${s.lo}%–${s.hi}% — it could overlap the text or the card.`,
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
          className={`hero-orb absolute ${
            orb.wide ? "hidden min-[1366px]:flex" : "hidden lg:flex"
          } items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]`}
          style={
            {
              left: `calc(${orb.leftPct}% - ${orb.size / 2}px)`,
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
