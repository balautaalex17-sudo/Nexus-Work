import type { CSSProperties } from "react";

// Decorative hero ambience: glassy exam orbs and soft bokeh circles that drift
// slowly. Purely ornamental, behind the hero content (-z-10),
// pointer-events: none. Idle drift is pure CSS (transform-only); the cursor
// parallax was removed for performance (it ran a mousemove rAF every frame), and
// the orbs no longer use backdrop-blur (backdrop-filter on moving elements is a
// heavy GPU cost). All nine real exams are represented so the side gutters read
// as a full "constellation" of what the platform covers (honest — these are the
// actual exams). The labeled orbs are hidden below `lg` — on the single-column
// mobile hero they collide with the headline; only the soft bokeh stays as
// ambience there.

interface Orb {
  label: string;
  color: string;
  size: number;
  dur: string;
  dx: string;
  dy: string;
  /** 0-1, back-to-front depth — fainter orbs read as further away. */
  depth?: number;
  pos: CSSProperties;
}

// Nine orbs = the nine exams, spread down both side gutters (plus one in the
// lower-middle dead space) so the width the 90%-zoom pass opened up on the
// sides reads as intentional, not empty. Sizes/opacity vary for depth.
const ORBS: Orb[] = [
  // Left gutter, top → bottom
  { label: "IELTS", color: "#C18C5D", size: 76, dur: "8.5s", dx: "13px", dy: "-17px", pos: { top: "3%", left: "1%" } },
  { label: "KET", color: "#5D7052", size: 44, dur: "12s", dx: "9px", dy: "13px", depth: 0.7, pos: { top: "27%", left: "6%" } },
  { label: "FCE", color: "#5D7052", size: 58, dur: "10.5s", dx: "-12px", dy: "16px", pos: { top: "55%", left: "2%" } },
  { label: "PET", color: "#183F73", size: 42, dur: "11s", dx: "10px", dy: "-12px", depth: 0.7, pos: { bottom: "13%", left: "7%" } },
  // Right gutter, top → bottom
  { label: "CAE", color: "#183F73", size: 54, dur: "9.5s", dx: "10px", dy: "14px", pos: { top: "6%", right: "2%" } },
  { label: "CPE", color: "#2C2C24", size: 46, dur: "12.5s", dx: "-11px", dy: "-13px", depth: 0.7, pos: { top: "33%", right: "6%" } },
  { label: "DELE", color: "#C18C5D", size: 48, dur: "10.5s", dx: "12px", dy: "13px", depth: 0.75, pos: { top: "61%", right: "7%" } },
  { label: "TOEFL", color: "#2C2C24", size: 70, dur: "11.5s", dx: "-14px", dy: "-15px", pos: { bottom: "9%", right: "3%" } },
  // Lower-middle dead space (below the left column's copy)
  { label: "DELF", color: "#C18C5D", size: 56, dur: "10s", dx: "-11px", dy: "-15px", pos: { bottom: "4%", left: "27%" } },
];

interface Bokeh {
  color: string;
  size: number;
  dur: string;
  dx: string;
  dy: string;
  delay: string;
  pos: CSSProperties;
}

const BOKEH: Bokeh[] = [
  { color: "rgba(93,112,82,0.22)", size: 220, dur: "22s", dx: "30px", dy: "-22px", delay: "0s", pos: { top: "4%", left: "16%" } },
  { color: "rgba(193,140,93,0.20)", size: 180, dur: "26s", dx: "-26px", dy: "20px", delay: "-6s", pos: { top: "40%", right: "10%" } },
  { color: "rgba(24,63,115,0.16)", size: 150, dur: "24s", dx: "22px", dy: "26px", delay: "-3s", pos: { bottom: "6%", left: "30%" } },
  { color: "rgba(193,140,93,0.14)", size: 200, dur: "30s", dx: "18px", dy: "-24px", delay: "-12s", pos: { bottom: "24%", right: "28%" } },
  { color: "rgba(93,112,82,0.13)", size: 170, dur: "28s", dx: "-20px", dy: "18px", delay: "-9s", pos: { top: "60%", left: "9%" } },
  { color: "rgba(24,63,115,0.11)", size: 160, dur: "27s", dx: "24px", dy: "-18px", delay: "-15s", pos: { top: "22%", right: "22%" } },
];

export function HeroOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Ambient bokeh */}
      {BOKEH.map((b, i) => (
        <span
          key={`bk-${i}`}
          className="hero-bokeh absolute rounded-full"
          style={
            {
              ...b.pos,
              width: b.size,
              height: b.size,
              background: `radial-gradient(circle, ${b.color} 0%, transparent 70%)`,
              "--bk-dur": b.dur,
              "--bk-dx": b.dx,
              "--bk-dy": b.dy,
              "--bk-delay": b.delay,
            } as CSSProperties
          }
        />
      ))}

      {/* Glassy exam orbs — slow idle float, no backdrop-blur. A soft top
          highlight makes each read as a crafted little glass token. */}
      {ORBS.map((orb, i) => (
        <div
          key={orb.label}
          className="hero-orb absolute hidden lg:flex items-center justify-center rounded-full border border-white/70 bg-white/45 shadow-[0_10px_30px_-10px_rgba(44,44,36,0.28)]"
          style={
            {
              ...orb.pos,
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
