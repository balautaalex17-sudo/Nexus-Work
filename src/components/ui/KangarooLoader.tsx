"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Baby-kangaroo loading indicator, shared by every route loading screen.
 *
 * A Higgsfield-generated hand-drawn joey (public/mascot/kangaroo-hop-cap2.webp,
 * a soft sketchy ink line + cream body + peach cheek, now wearing a graduation
 * cap that tracks the head across the hop) hops IN PLACE — it never travels off-screen, so it always reads as "still
 * loading." The 4-pose sprite cycles the legs while a smooth CSS bob supplies
 * the vertical hop (keyframes in globals.css under `.roo-*`); pose steps and
 * bob share one period and start together, so they stay phase-locked. If the
 * image fails to load, it degrades to the hand-drawn SVG below — hence
 * `"use client"`, needed only for the <img> onError fallback.
 *
 * Below the joey sits a "loading" label in the app's existing EYEBROW voice
 * (uppercase, letter-spaced, clay — the same role as the exam tag at the top of
 * the card) with three clay ellipsis dots. Using the eyebrow role instead of a
 * bespoke italic/hand-lettered style keeps the card in one type system; it's a
 * plain status label, not a progress bar, since generation isn't streamed and a
 * fake progress fill would overclaim.
 */
type KangarooLoaderProps = {
  /** @deprecated no longer used — the timed bar was replaced by a "loading"
   *  label. Kept so existing call sites compile without edits. */
  expectedMs?: number;
  /** Rendered kangaroo width in px. */
  size?: number;
  /** Hide the "loading" label (kangaroo only). */
  showLabel?: boolean;
  className?: string;
};

// sprite cell is 440x501 (portrait); height follows from the rendered width.
const ROO_ASPECT = 501 / 440;

export function KangarooLoader({
  // Big enough that the soft hand-drawn line still reads; small sizes thin it
  // out and lose the sketchy character.
  size = 132,
  showLabel = true,
  className,
}: KangarooLoaderProps) {
  const [spriteOk, setSpriteOk] = useState(true);
  const rooH = Math.round(size * ROO_ASPECT);
  return (
    <div className={cn("roo-loader", className)} aria-hidden="true">
      {spriteOk ? (
        // the bob wrapper carries the vertical hop; the sprite clips to one
        // frame; the track steps through the 4 poses.
        <div className="roo-bob" style={{ width: size, height: rooH }}>
          <div className="roo-sprite">
            <div className="roo-track" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny hidden load probe; next/image can't report a background-image load error */}
          <img
            src="/mascot/kangaroo-hop-cap2.webp"
            alt=""
            className="roo-probe"
            onError={() => setSpriteOk(false)}
          />
        </div>
      ) : (
        <KangarooSvg size={size} />
      )}

      {showLabel ? (
        <div className="roo-word">
          <span className="roo-label">loading</span>
          <span className="roo-dot" />
          <span className="roo-dot" />
          <span className="roo-dot" />
        </div>
      ) : null}
    </div>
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
