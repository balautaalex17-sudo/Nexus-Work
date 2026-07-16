import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — glassy orbs scattered across the empty
// middle between the left text column and the (right-aligned) demo card, so the
// gap reads full without crowding either side. Purely ornamental, behind the
// content (-z-10), pointer-events: none.
//
// MOTION: each bubble POPS IN once (staggered `orb-appear` — fade + scale + a
// small rise, on the positioned outer element) and then DRIFTS forever
// (`orb-float` on the inner `.hero-orb-bob`, a gentle diagonal bob). The two
// live on separate elements so the one-time entrance and the infinite drift
// never fight over `transform`.
//
// MEASURED GEOMETRY (headless probe, grid = max-w-7xl, card is lg:justify-end):
//   viewport    left-content ends   card starts
//   1024px          37.6%              47.8%   (only the 96px column gap is free)
//   1200px          38.3%              48.6%
//   >=1366px        38.7%              55.0%   (band caps at 1280 → 208px free)
// So the RIGHT part of the middle (~48-52%) is only empty on screens >= ~1366px.
//
// TWO TIERS, so no orb ever overlaps content at any width:
//   • CORE (`wide:false`) — centre kept inside the always-free zone [~39.5,46.3]
//     (worst case 1024px). Shown at all lg widths.
//   • WIDE (`wide:true`)  — centre in [~40,53.5], filling the region toward the
//     card. Shown ONLY >= 1366px, where the card has retreated to 55%.
// The drift is bounded per bubble (`dx`, only ONE direction from rest since the
// float is `alternate` 0→dx); the dev assertion enforces rest±drift stays in band.

const MOSS = "#5D7052";
const CLAY = "#8F5E35";
const INK = "#2C2C24";
const NAVY = "#183F73";

// Per-tier safe horizontal band (centre ± half-width ± drift must stay inside),
// from the measured worst-case width for that tier, minus a ~1.5% safety margin.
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
  /** true = only shown >= 1366px, may sit in the region toward the card. */
  wide: boolean;
  top: string;
  dur: string;
  /** horizontal drift in px (one direction from rest; + = toward card). */
  dx: number;
  /** vertical drift in px. */
  dy: number;
}

// Eight bubbles (incl. navy), well spaced: three core near ~42.5% (always on),
// five wide filling the region toward the card on wide screens. Each drifts a
// gentle diagonal amount (dx small so it stays inside its safe band; the
// rightmost near-card ones use dx 0).
const ORBS: Orb[] = [
  { label: "FCE", color: MOSS, size: 48, leftPct: 42.8, wide: false, top: "9%", dur: "9.5s", dx: 5, dy: -16 },
  { label: "IELTS", color: CLAY, size: 40, leftPct: 49, wide: true, top: "6%", dur: "8.5s", dx: 4, dy: 14 },
  { label: "CAE", color: NAVY, size: 46, leftPct: 45.8, wide: true, top: "25%", dur: "10.5s", dx: 6, dy: -15 },
  { label: "TOEFL", color: NAVY, size: 42, leftPct: 43.2, wide: false, top: "43%", dur: "9s", dx: -6, dy: 15 },
  { label: "DELE", color: MOSS, size: 42, leftPct: 51, wide: true, top: "48%", dur: "10s", dx: 0, dy: -14 },
  { label: "CPE", color: INK, size: 44, leftPct: 47.2, wide: true, top: "68%", dur: "8.5s", dx: 5, dy: 15 },
  { label: "PET", color: CLAY, size: 44, leftPct: 42.6, wide: false, top: "80%", dur: "9.5s", dx: 6, dy: -14 },
  { label: "DELF", color: NAVY, size: 38, leftPct: 50.5, wide: true, top: "90%", dur: "10.5s", dx: 0, dy: 13 },
];

if (process.env.NODE_ENV !== "production") {
  for (const orb of ORBS) {
    const s = SAFE[orb.wide ? "wide" : "core"];
    const halfPct = (orb.size / 2 / s.gridW) * 100;
    const driftPct = (Math.abs(orb.dx) / s.gridW) * 100;
    // drift is one-directional from rest, so only one edge extends by driftPct.
    const left = orb.leftPct - halfPct - (orb.dx < 0 ? driftPct : 0);
    const right = orb.leftPct + halfPct + (orb.dx > 0 ? driftPct : 0);
    if (left < s.lo || right > s.hi) {
      // eslint-disable-next-line no-console
      console.warn(
        `HeroOrbs: "${orb.label}" (${orb.wide ? "wide" : "core"}) spans ${left.toFixed(1)}%–${right.toFixed(1)}% incl. drift, outside the safe band ${s.lo}%–${s.hi}% — it could overlap the text or the card.`,
      );
    }
  }
}

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 min-[1366px]:translate-x-8">
      {ORBS.map((orb, i) => (
        <div
          key={orb.label}
          className={`hero-orb absolute ${orb.wide ? "hidden min-[1366px]:block" : "hidden lg:block"}`}
          style={
            {
              left: `calc(${orb.leftPct}% - ${orb.size / 2}px)`,
              top: orb.top,
              width: orb.size,
              height: orb.size,
              "--appear-delay": `${0.15 + i * 0.09}s`,
            } as CSSProperties
          }
        >
          <div
            className="hero-orb-bob flex h-full w-full items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
            style={
              {
                "--orb-dur": orb.dur,
                "--orb-dx": `${orb.dx}px`,
                "--orb-dy": `${orb.dy}px`,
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
        </div>
      ))}
    </div>
  );
}
