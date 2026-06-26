import { cn } from "@/lib/utils";

// The streak as a GROWING BOTANICAL MOTIF — seed → sprout → leafy → bloom — in
// the moss green, never a flame (KTD3: the aggressive streak is on-brand, not
// casino-y). Loss-aversion is carried by the at-risk state: a soft terracotta
// breathing halo + "save it tonight". Pure SVG + CSS; the newest leaf unfurls.

interface StreakBadgeProps {
  streak: number;
  atRisk?: boolean;
  freezeTokens?: number;
  className?: string;
}

// Leaves attach up the stem; each appears once the streak passes its threshold.
const LEAVES: { y: number; side: -1 | 1; t: number }[] = [
  { y: 38, side: -1, t: 1 },
  { y: 31, side: 1, t: 3 },
  { y: 24, side: -1, t: 7 },
  { y: 18, side: 1, t: 14 },
];

export function StreakBadge({ streak, atRisk = false, freezeTokens = 0, className }: StreakBadgeProps) {
  const visible = LEAVES.filter((l) => streak >= l.t);
  const newest = visible.length ? visible[visible.length - 1] : null;
  const flower = streak >= 30;
  const topY = flower ? 12 : visible.length ? Math.min(...visible.map((l) => l.y)) - 3 : 44;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-[1.5rem] border px-4 py-3",
        atRisk ? "streak-at-risk border-[#C18C5D]/50 bg-[#C18C5D]/8" : "border-[#DED8CF]/70 bg-[#FEFEFA]",
        className,
      )}
    >
      <svg width={44} height={52} viewBox="0 0 44 52" aria-hidden className="flex-none">
        {/* soil */}
        <ellipse cx={22} cy={48} rx={11} ry={2.4} fill="#E6DCCD" />
        {/* seed at the base */}
        <ellipse cx={22} cy={47} rx={3} ry={2} fill="#C18C5D" />
        {/* stem */}
        {visible.length > 0 && (
          <path
            d={`M22 47 L22 ${topY}`}
            stroke="#5D7052"
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
          />
        )}
        {/* leaves */}
        {visible.map((l) => (
          <g
            key={l.t}
            transform={`translate(22 ${l.y}) rotate(${l.side * -34})`}
            className={newest && l.t === newest.t ? "leaf-grow" : undefined}
          >
            <ellipse cx={l.side * 7} cy={0} rx={6.6} ry={3.1} fill={l.side === -1 ? "#5D7052" : "#7E9466"} />
          </g>
        ))}
        {/* bloom at 30+ */}
        {flower && (
          <g transform={`translate(22 ${topY})`} className="bloom-pop">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse
                key={a}
                cx={0}
                cy={-5}
                rx={3}
                ry={5}
                fill="#C18C5D"
                transform={`rotate(${a})`}
              />
            ))}
            <circle cx={0} cy={0} r={3} fill="#F0EBE5" />
          </g>
        )}
      </svg>

      <div className="leading-tight">
        <p className="font-display text-2xl font-bold text-[#2C2C24]">
          {streak}
          <span className="ml-1 text-sm font-semibold text-[#78786C]">
            {streak === 1 ? "day" : "days"}
          </span>
        </p>
        {atRisk ? (
          <p className="text-xs font-bold text-[#A85448]">Save it before midnight</p>
        ) : (
          <p className="text-xs font-semibold text-[#78786C]">
            day streak{freezeTokens > 0 ? ` · ${freezeTokens} freeze` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
