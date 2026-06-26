"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// The Level Portrait — A1 → C2 as a single filling track, the current level
// highlighted, the fill animating in on mount. "I am getting better" made into a
// felt, climbing fact. Hand-rolled (no chart lib).

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function LevelPortrait({ level, progress }: { level: string; progress: number }) {
  const idx = Math.max(0, LEVELS.indexOf(level));
  const targetPct = ((idx + Math.max(0, Math.min(1, progress))) / (LEVELS.length - 1)) * 100;
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setPct(targetPct));
    return () => cancelAnimationFrame(raf);
  }, [targetPct]);

  return (
    <div>
      <div className="mb-2 flex items-end justify-between">
        {LEVELS.map((l, i) => (
          <span
            key={l}
            className={cn(
              "text-xs font-bold transition-colors",
              i < idx ? "text-[#5D7052]" : i === idx ? "text-[#2C2C24]" : "text-[#C9C2B5]",
            )}
          >
            {l}
          </span>
        ))}
      </div>
      <div className="relative h-2.5 overflow-hidden rounded-full bg-[#E6DCCD]">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#5D7052] to-[#183F73] transition-[width] duration-[1100ms] ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
