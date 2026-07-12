"use client";

import { useState } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
import Idea01Icon from "@hugeicons/core-free-icons/Idea01Icon";
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { cn } from "@/lib/utils";

// The Learn Showcase's reactive kangaroo mascot — a 4-pose sprite strip
// (read/think/pack/marked), shared by the full interactive demo frame and
// the compact teaser card so both use the exact same visual.

export type PoseKey = "read" | "think" | "pack" | "marked";

const POSE_SPRITE: Record<PoseKey, { src: string; icon: IconSvgElement }> = {
  read: { src: "/mascot/hero-read.webp", icon: BookOpen01Icon },
  think: { src: "/mascot/hero-think.webp", icon: Idea01Icon },
  pack: { src: "/mascot/hero-pack.webp", icon: Bookmark02Icon },
  marked: { src: "/mascot/hero-marked.webp", icon: Tick01Icon },
};

const SPRITE_ASPECT = 0.7032; // frame cell w/h, from the consolidated hero sheet

export function Mascot({ pose, animate, width }: { pose: PoseKey; animate: boolean; width: number }) {
  const [ok, setOk] = useState(true);
  const cfg = POSE_SPRITE[pose];

  if (!ok) {
    return (
      <div
        aria-hidden
        className="flex items-center justify-center rounded-full border border-[#DED8CF] bg-[#F5F1E6]"
        style={{ width, height: width }}
      >
        <HugeiconsIcon icon={cfg.icon} size={Math.round(width * 0.44)} color="#5D7052" />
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
