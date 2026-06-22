import { getTranslations } from "next-intl/server";
import type { WeekPoint } from "@/actions/diagnostics";

// Accuracy-by-week trend, hand-rolled inline SVG (no chart library). Server
// component — no interactivity in v1. Responsive via viewBox; degrades to a
// friendly placeholder at 0 or 1 points.

interface ProgressChartProps {
  points: WeekPoint[];
}

const W = 640;
const H = 220;
const PAD_L = 36;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 34;

function fmtWeek(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export async function ProgressChart({ points }: ProgressChartProps) {
  const t = await getTranslations("dashboard.progressChart");
  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#DED8CF] bg-[#FFFCF4] px-6 py-10 text-center text-[#78786C]">
        {t("empty")}
      </div>
    );
  }

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const n = points.length;
  // Clamp accuracy to 0–100 for the y-axis.
  const x = (i: number) => PAD_L + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (pct: number) => PAD_T + (1 - Math.min(100, Math.max(0, pct)) / 100) * innerH;

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p.accuracyPct).toFixed(1)}`)
    .join(" ");
  const areaPath =
    n > 1
      ? `${linePath} L ${x(n - 1).toFixed(1)} ${(PAD_T + innerH).toFixed(1)} L ${x(0).toFixed(
          1,
        )} ${(PAD_T + innerH).toFixed(1)} Z`
      : "";

  const gridLines = [0, 25, 50, 75, 100];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={t("ariaLabel")}
      style={{ display: "block" }}
    >
      {/* horizontal gridlines + y labels */}
      {gridLines.map((g) => (
        <g key={g}>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={y(g)}
            y2={y(g)}
            stroke="#EDE7DC"
            strokeWidth={1}
          />
          <text x={PAD_L - 8} y={y(g) + 4} textAnchor="end" fontSize={11} fill="#78786C">
            {g}
          </text>
        </g>
      ))}

      {areaPath ? <path d={areaPath} fill="#183F73" fillOpacity={0.08} /> : null}
      <path d={linePath} fill="none" stroke="#183F73" strokeWidth={2.5} strokeLinejoin="round" />

      {points.map((p, i) => (
        <g key={p.weekStart}>
          <circle cx={x(i)} cy={y(p.accuracyPct)} r={3.5} fill="#183F73" />
          {/* label every point when few, else every other to avoid crowding */}
          {n <= 8 || i % 2 === 0 ? (
            <text x={x(i)} y={H - 12} textAnchor="middle" fontSize={10} fill="#78786C">
              {fmtWeek(p.weekStart)}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
