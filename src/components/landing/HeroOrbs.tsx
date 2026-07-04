import type { CSSProperties } from "react";

// Decorative hero exam "bubbles" — a FEW glassy orbs that drift slowly, meant to
// keep the empty space between the left column and the demo card from reading as
// dead, WITHOUT crowding it. Purely ornamental, behind the content (-z-10),
// pointer-events: none.
//
// Layout intent (per design feedback): most bubbles fill the MIDDLE gap between
// the text and the card (that empty middle was the whole point); a couple sit in
// the side gutters so the composition isn't lopsided. Five total — sparse, not a
// full constellation.
//
// NO-OVERLAP GUARANTEE (measured): the hero grid is `max-w-7xl` and its column
// gap (`gap-24` = 96px) is a fixed, guaranteed-empty strip whose centre is at a
// constant 42.5% of the grid at every width (the left column's text ends left of
// it, the card starts right of it). This layer is the grid's `absolute inset-0`
// child, so:
//   - MIDDLE orbs are centred at 42.5% via `left: calc(42.5% - halfSize)` and
//     kept <= 54px, so they sit inside the 96px gap with >= ~20px clearance from
//     the column edge AND the card at any width.
//   - SIDE orbs are pushed fully OUTSIDE the content band into the gutter via a
//     negative `left`/`right` of `-(size + GAP)`, so they can never touch the
//     text or card; the hero Section's `overflow-hidden` clips them off-screen on
//     narrow viewports.
// Positioning uses left/right offsets (NOT transform) so the idle float animation
// — which owns `transform` — is free; the float amplitude is capped so an orb
// keeps clearance even at the drift extreme.

const GAP = 18; // side-gutter gap from the content edge
const MID = 42.5; // % of the grid = centre of the 96px column gap (measured)

type Place = "middle" | "left" | "right";

interface Orb {
  label: string;
  color: string;
  size: number;
  place: Place;
  top?: string;
  bottom?: string;
  dur: string;
  dx: string;
  dy: string;
  /** 0-1, back-to-front depth - fainter orbs read as further away. */
  depth?: number;
}

const ORBS: Orb[] = [
  // Middle gap — the focal vertical trio that fills the empty centre.
  { label: "FCE", color: "#5D7052", size: 54, place: "middle", top: "14%", dur: "10.5s", dx: "6px", dy: "-14px" },
  { label: "CAE", color: "#183F73", size: 44, place: "middle", top: "49%", dur: "12s", dx: "-6px", dy: "12px", depth: 0.7 },
  { label: "DELE", color: "#C18C5D", size: 50, place: "middle", top: "84%", dur: "11s", dx: "6px", dy: "-12px", depth: 0.92 },
  // Side accents — symmetric about the centre (40% / 56%) and deliberately
  // smaller + fainter than the trio, so they read as part of ONE composition
  // framing the middle, not two big orbs stranded at the edges.
  { label: "IELTS", color: "#C18C5D", size: 46, place: "left", top: "40%", dur: "9.5s", dx: "7px", dy: "11px", depth: 0.82 },
  { label: "TOEFL", color: "#2C2C24", size: 46, place: "right", top: "56%", dur: "11.5s", dx: "-7px", dy: "-12px", depth: 0.82 },
];

function sidePos(orb: Orb): CSSProperties {
  if (orb.place === "left") return { left: -(orb.size + GAP) };
  if (orb.place === "right") return { right: -(orb.size + GAP) };
  // middle: centre the orb on the gap centre without using transform
  return { left: `calc(${MID}% - ${orb.size / 2}px)` };
}

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {ORBS.map((orb, i) => {
        const vPos: CSSProperties = orb.bottom ? { bottom: orb.bottom } : { top: orb.top };
        return (
          <div
            key={orb.label}
            className="hero-orb absolute hidden lg:flex items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
            style={
              {
                ...sidePos(orb),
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
