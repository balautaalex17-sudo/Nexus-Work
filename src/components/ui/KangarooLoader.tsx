"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Hopping-kangaroo loading indicator, shared by every route loading screen.
 *
 * Primary: a Higgsfield-generated side-profile hop sprite
 * (public/mascot/kangaroo-side-hop.webp). The kangaroo hops left-to-right
 * across a little meadow above the progress bar; travel and the hop arc are
 * smooth 60fps CSS transforms, while the 4-pose sprite only articulates the
 * legs (keyframes in globals.css under `.roo-*`). If the image fails to load,
 * it degrades to the hand-drawn SVG below — hence `"use client"`, needed only
 * for the <img> onError fallback.
 *
 * The off-screen loop reset is hidden two ways so it never reads as the
 * kangaroo "disappearing": foreground grass tufts at both edges (it hops
 * behind them) plus a positional edge mask on the run layer (it dissolves by
 * position, not a whole-sprite ghost-fade), so entry/exit look like passing
 * scenery and the wrap happens fully off-screen.
 *
 * The progress bar is time-calibrated, not measured: generation isn't
 * streamed, so the fill pace is set per surface via `expectedMs` (a
 * decelerating curve that rests near 95% rather than claiming completion).
 */
type KangarooLoaderProps = {
  /** Rough duration the wait usually takes; paces the progress bar. */
  expectedMs?: number;
  /** Rendered kangaroo width in px. */
  size?: number;
  /** Hide the progress bar (kangaroo only). */
  showBar?: boolean;
  className?: string;
};

// sprite cell is 440x426; height follows from the rendered width.
const ROO_ASPECT = 426 / 440;
// the run is ~2.6 kangaroo-widths wide; the scene adds headroom for the higher arc.
const SCENE_W_RATIO = 2.6;
const SCENE_H_RATIO = 1.85;

export function KangarooLoader({
  expectedMs = 15000,
  size = 118,
  showBar = true,
  className,
}: KangarooLoaderProps) {
  const [spriteOk, setSpriteOk] = useState(true);
  const rooH = Math.round(size * ROO_ASPECT);
  const sceneW = Math.round(size * SCENE_W_RATIO);
  const sceneH = Math.round(rooH * SCENE_H_RATIO);
  const lift = Math.round(rooH * 0.13); // sit a little higher off the ground
  const tuftH = Math.round(rooH * 0.82); // tall enough to hide a grounded roo at the edges
  return (
    <div className={cn("roo-loader", className)} aria-hidden="true">
      {spriteOk ? (
        <div className="roo-scene" style={{ width: sceneW, height: sceneH }}>
          {/* run layer: edge-masked so the kangaroo dissolves by position at the
              edges instead of ghosting the whole sprite. */}
          <div className="roo-run">
            <div className="roo-hopper" style={{ width: size, height: rooH, bottom: lift }}>
              <div className="roo-shadow-s" />
              <span className="roo-dust roo-dust-a" />
              <span className="roo-dust roo-dust-b" />
              <div className="roo-arc">
                <div className="roo-viewport">
                  <div className="roo-track" />
                </div>
              </div>
            </div>
          </div>
          {/* crisp foreground scenery: a soft grassy rise + a tuft at each edge
              the kangaroo hops behind, so the entry/exit reads as scenery. */}
          <div className="roo-scenery" aria-hidden="true">
            <div className="roo-ground" />
            <RooTuft className="roo-tuft roo-tuft-l" size={tuftH} />
            <RooTuft className="roo-tuft roo-tuft-r" size={tuftH} />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny hidden load probe; next/image can't report a background-image load error */}
          <img
            src="/mascot/kangaroo-side-hop.webp"
            alt=""
            className="roo-probe"
            onError={() => setSpriteOk(false)}
          />
        </div>
      ) : (
        <KangarooSvg size={size} />
      )}

      {showBar ? (
        <div className="roo-bar" style={{ width: sceneW }}>
          <div className="roo-bar-fill" style={{ animationDuration: `${expectedMs}ms` }} />
        </div>
      ) : null}
    </div>
  );
}

/** A small grass tuft used as edge scenery; the right one is flipped via CSS. */
function RooTuft({ className, size }: { className?: string; size: number }) {
  return (
    <svg
      className={className}
      width={Math.round(size * 0.8)}
      height={size}
      viewBox="0 0 64 80"
      fill="none"
      aria-hidden="true"
    >
      <path d="M32 80 C18 60 11 44 8 22 C19 40 27 58 34 80 Z" fill="#6f815d" />
      <path d="M33 80 C47 59 55 43 59 24 C48 43 38 60 31 80 Z" fill="#7c8f68" />
      <path d="M32 80 C26 54 24 33 31 9 C35 31 35 55 36 80 Z" fill="#5d7052" />
      <path d="M33 80 C31 62 34 47 42 34 C40 51 38 66 37 80 Z" fill="#66784f" />
      <path d="M31 80 C33 64 28 50 20 40 C25 55 27 67 28 80 Z" fill="#728564" />
    </svg>
  );
}

/** Fallback: the original hand-drawn kangaroo, shown only if the sprite image fails. */
function KangarooSvg({ size }: { size: number }) {
  return (
    <svg className="roo-stage" style={{ width: size }} viewBox="0 -46 200 250" fill="none">
      {/* ground shadow (static layer, does not hop) */}
      <ellipse className="roo-shadow" cx="100" cy="188" rx="52" ry="6.5" fill="#2C2C24" opacity="0.10" />

      {/* dust puffs on landing */}
      <g className="roo-dust-l" fill="#D3C6B0">
        <circle cx="46" cy="181" r="4.4" />
        <circle cx="37" cy="175" r="2.8" />
      </g>
      <g className="roo-dust-r" fill="#D3C6B0">
        <circle cx="154" cy="181" r="4.4" />
        <circle cx="163" cy="175" r="2.8" />
      </g>

      <g className="roo-body-group">
        {/* tail: thick, resting on the ground to the right */}
        <path
          className="roo-tail"
          d="M126 140 C154 142 178 150 187 162 C193 172 186 182 175 180 C158 177 142 173 128 170 Z"
          fill="#FFFEFB"
          stroke="#2C2C24"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* ears: fat rounded ovals, splayed outward */}
        <g className="roo-ear-l">
          <path
            d="M86 52 C85 38 80 20 68 10 C55 2 43 14 49 27 C54 39 63 50 73 58 Q81 60 86 52 Z"
            fill="#FFFEFB"
            stroke="#2C2C24"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M78 45 C74 34 69 24 62 17" stroke="#2C2C24" strokeWidth="3.2" strokeLinecap="round" />
        </g>
        <g className="roo-ear-r">
          <path
            d="M114 52 C115 38 120 20 132 10 C145 2 157 14 151 27 C146 39 137 50 127 58 Q119 60 114 52 Z"
            fill="#FFFEFB"
            stroke="#2C2C24"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M122 45 C126 34 131 24 138 17" stroke="#2C2C24" strokeWidth="3.2" strokeLinecap="round" />
        </g>

        {/* head + body: one continuous rounded silhouette */}
        <path
          d="M100 44 C126 44 140 62 140 86 C140 104 136 116 130 124 C140 134 144 144 144 154 C144 168 132 176 114 178 C105 179 95 179 86 178 C68 176 56 168 56 154 C56 144 60 134 70 124 C64 116 60 104 60 86 C60 62 74 44 100 44 Z"
          fill="#FFFEFB"
          stroke="#2C2C24"
          strokeWidth="5"
          strokeLinejoin="round"
        />

        {/* hair tuft */}
        <g stroke="#2C2C24" strokeWidth="3" strokeLinecap="round">
          <path d="M97 41 Q96 34 92 31" />
          <path d="M102 40 Q103 33 101 28" />
        </g>

        {/* thigh creases bound the belly */}
        <path d="M74 134 C66 144 68 160 78 170" stroke="#2C2C24" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M126 134 C134 144 132 160 122 170" stroke="#2C2C24" strokeWidth="3.2" strokeLinecap="round" />

        {/* chest ticks */}
        <g stroke="#2C2C24" strokeWidth="2.6" strokeLinecap="round">
          <path d="M95 134 L93 141" />
          <path d="M100 135 L100 142" />
          <path d="M105 134 L107 141" />
        </g>

        {/* pouch */}
        <path d="M76 144 C86 156 114 156 124 144" stroke="#2C2C24" strokeWidth="3.2" strokeLinecap="round" />

        {/* feet */}
        <g>
          <ellipse cx="58" cy="172" rx="25" ry="10.5" transform="rotate(-8 58 172)" fill="#FFFEFB" stroke="#2C2C24" strokeWidth="5" />
          <path d="M42 165 Q39 171 42 176" stroke="#2C2C24" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="142" cy="172" rx="25" ry="10.5" transform="rotate(8 142 172)" fill="#FFFEFB" stroke="#2C2C24" strokeWidth="5" />
          <path d="M158 165 Q161 171 158 176" stroke="#2C2C24" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* arms: two small curls */}
        <path d="M86 112 C79 116 78 125 85 130 C89 133 94 131 93 127" stroke="#2C2C24" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M114 112 C121 116 122 125 115 130 C111 133 106 131 107 127" stroke="#2C2C24" strokeWidth="4.5" strokeLinecap="round" />

        {/* face */}
        <ellipse cx="66" cy="96" rx="8" ry="5" fill="#E8B08A" opacity="0.5" />
        <ellipse cx="134" cy="96" rx="8" ry="5" fill="#E8B08A" opacity="0.5" />
        <g className="roo-eyes">
          <circle cx="80" cy="84" r="4.8" fill="#2C2C24" />
          <circle cx="120" cy="84" r="4.8" fill="#2C2C24" />
          <circle cx="78.3" cy="82.1" r="1.8" fill="#FFFEFB" />
          <circle cx="118.3" cy="82.1" r="1.8" fill="#FFFEFB" />
        </g>
        <path d="M96 90.5 Q100 89 104 90.5 Q103 95.5 100 96.5 Q97 95.5 96 90.5 Z" fill="#2C2C24" />
        <path d="M100 96.5 Q100 100 96.5 100.6" stroke="#2C2C24" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M100 96.5 Q100 100 103.5 100.6" stroke="#2C2C24" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}
