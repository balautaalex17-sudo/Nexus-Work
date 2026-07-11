"use client";

import { useState } from "react";
import { BookOpen, Lightbulb, Bookmark, Check } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

// The Learn Showcase's reactive kangaroo mascot — a 4-pose sprite strip
// (read/think/pack/marked), shared by the full interactive demo frame and
// the compact teaser card so both use the exact same visual.

export type PoseKey = "read" | "think" | "pack" | "marked";

const POSE_SPRITE: Record<PoseKey, { src: string; Icon: typeof BookOpen }> = {
  read: { src: "/mascot/hero-read.webp", Icon: BookOpen },
  think: { src: "/mascot/hero-think.webp", Icon: Lightbulb },
  pack: { src: "/mascot/hero-pack.webp", Icon: Bookmark },
  marked: { src: "/mascot/hero-marked.webp", Icon: Check },
};

const SPRITE_ASPECT = 0.7032; // frame cell w/h, from the consolidated hero sheet

export function Mascot({ pose, animate, width }: { pose: PoseKey; animate: boolean; width: number }) {
  const [ok, setOk] = useState(true);
  const cfg = POSE_SPRITE[pose];

  if (!ok) {
    const Icon = cfg.Icon;
    return (
      <div
        aria-hidden
        className="flex items-center justify-center rounded-full border border-[#DED8CF] bg-[#F5F1E6]"
        style={{ width, height: width }}
      >
        <Icon size={Math.round(width * 0.44)} weight="regular" color="#5D7052" />
      </div>
    );
  }

  return (
    <div key={pose} aria-hidden className="ld-pose-in" style={{ width, aspectRatio: SPRITE_ASPECT }}>
      <div className={cn("h-full w-full overflow-hidden", animate && "ld-breathe")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- sprite strip: steps() clip needs a raw <img>, onError swaps the icon fallback */}
        <img
          src={cfg.src}
          alt=""
          onError={() => setOk(false)}
          className={cn("block h-full", animate && "ld-sprite-anim")}
          style={{ width: "200%", maxWidth: "none" }}
        />
      </div>
    </div>
  );
}
