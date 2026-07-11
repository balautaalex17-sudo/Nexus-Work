import type { ChartSpec } from "@/lib/exercises/types";

// Deterministic SVG renderer for an IELTS Academic Task 1 chartSpec. Pure
// presentation from data (no hooks, no "use client", no chart library) so it
// renders in the writing brief AND in the print/PDF path. The data is the
// grader's ground truth, so what is drawn here is exactly what is marked.

const PALETTE = ["#5D7052", "#183F73", "#8F5E35", "#A85448", "#9A6730", "#4A4A40"];

const W = 600;
const H = 320;
const M = { top: 16, right: 16, bottom: 56, left: 48 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

function axisMax(spec: ChartSpec): number {
  const peak = Math.max(0, ...spec.series.flatMap((s) => s.values));
  if (peak <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(peak)));
  const n = peak / pow;
  const stepped = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return stepped * pow;
}

function color(i: number): string {
  return PALETTE[i % PALETTE.length];
}

function Legend({ spec }: { spec: ChartSpec }) {
  const items =
    spec.chartType === "pie"
      ? spec.categories.map((label, i) => ({ label, i }))
      : spec.series.map((s, i) => ({ label: s.name, i }));
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-[#4A4A40]">
      {items.map(({ label, i }) => (
        <li key={`${label}-${i}`} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color(i) }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

function GridAndAxes({ max }: { max: number }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <>
      {ticks.map((t) => {
        const y = M.top + PLOT_H - t * PLOT_H;
        return (
          <g key={t}>
            <line x1={M.left} y1={y} x2={M.left + PLOT_W} y2={y} stroke="#EDE7DC" strokeWidth={1} />
            <text x={M.left - 6} y={y + 3} textAnchor="end" fontSize={10} fill="#676256">
              {Math.round(t * max)}
            </text>
          </g>
        );
      })}
    </>
  );
}

function CategoryLabels({ spec }: { spec: ChartSpec }) {
  const band = PLOT_W / spec.categories.length;
  return (
    <>
      {spec.categories.map((label, i) => (
        <text
          key={`${label}-${i}`}
          x={M.left + band * (i + 0.5)}
          y={H - M.bottom + 16}
          textAnchor="middle"
          fontSize={10}
          fill="#4A4A40"
        >
          {label.length > 12 ? `${label.slice(0, 11)}…` : label}
        </text>
      ))}
    </>
  );
}

function BarChart({ spec, max }: { spec: ChartSpec; max: number }) {
  const band = PLOT_W / spec.categories.length;
  const groupW = band * 0.7;
  const barW = groupW / spec.series.length;
  return (
    <>
      <GridAndAxes max={max} />
      {spec.categories.map((_, ci) =>
        spec.series.map((s, si) => {
          const value = s.values[ci] ?? 0;
          const h = (Math.max(0, value) / max) * PLOT_H;
          const x = M.left + band * ci + (band - groupW) / 2 + barW * si;
          const y = M.top + PLOT_H - h;
          return (
            <rect
              key={`${ci}-${si}`}
              x={x}
              y={y}
              width={Math.max(1, barW - 1)}
              height={h}
              fill={color(si)}
              rx={1.5}
            />
          );
        }),
      )}
      <CategoryLabels spec={spec} />
    </>
  );
}

function LineChart({ spec, max }: { spec: ChartSpec; max: number }) {
  const band = PLOT_W / spec.categories.length;
  const px = (i: number) => M.left + band * (i + 0.5);
  const py = (v: number) => M.top + PLOT_H - (Math.max(0, v) / max) * PLOT_H;
  return (
    <>
      <GridAndAxes max={max} />
      {spec.series.map((s, si) => {
        const points = s.values.map((v, i) => `${px(i)},${py(v)}`).join(" ");
        return (
          <g key={si}>
            <polyline points={points} fill="none" stroke={color(si)} strokeWidth={2.5} />
            {s.values.map((v, i) => (
              <circle key={i} cx={px(i)} cy={py(v)} r={3} fill={color(si)} />
            ))}
          </g>
        );
      })}
      <CategoryLabels spec={spec} />
    </>
  );
}

function PieChart({ spec }: { spec: ChartSpec }) {
  const values = spec.series[0]?.values ?? [];
  const total = values.reduce((a, b) => a + Math.max(0, b), 0) || 1;
  const cx = W / 2;
  const cy = M.top + PLOT_H / 2;
  const r = Math.min(PLOT_H, PLOT_W) / 2 - 8;
  let angle = -Math.PI / 2; // start at top
  return (
    <>
      {spec.categories.map((_, i) => {
        const value = Math.max(0, values[i] ?? 0);
        const slice = (value / total) * Math.PI * 2;
        const start = angle;
        const end = angle + slice;
        angle = end;
        const x1 = cx + r * Math.cos(start);
        const y1 = cy + r * Math.sin(start);
        const x2 = cx + r * Math.cos(end);
        const y2 = cy + r * Math.sin(end);
        const largeArc = slice > Math.PI ? 1 : 0;
        if (value === 0) return null;
        return (
          <path
            key={i}
            d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`}
            fill={color(i)}
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        );
      })}
    </>
  );
}

function SvgChart({ spec, max }: { spec: ChartSpec; max: number }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={spec.title}>
      {spec.chartType === "bar" ? <BarChart spec={spec} max={max} /> : null}
      {spec.chartType === "line" ? <LineChart spec={spec} max={max} /> : null}
      {spec.chartType === "pie" ? <PieChart spec={spec} /> : null}
    </svg>
  );
}

function TableChart({ spec }: { spec: ChartSpec }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-[#DED8CF] bg-[#FDFCF8] px-3 py-2 text-left font-bold text-[#4A4A40]">
              {spec.xLabel ?? ""}
            </th>
            {spec.series.map((s, i) => (
              <th
                key={i}
                className="border border-[#DED8CF] bg-[#FDFCF8] px-3 py-2 text-right font-bold text-[#4A4A40]"
              >
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {spec.categories.map((cat, ci) => (
            <tr key={ci}>
              <td className="border border-[#DED8CF] px-3 py-2 text-[#2C2C24]">{cat}</td>
              {spec.series.map((s, si) => (
                <td key={si} className="border border-[#DED8CF] px-3 py-2 text-right text-[#4A4A40]">
                  {s.values[ci] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Chart({ spec }: { spec: ChartSpec }) {
  const max = axisMax(spec);
  const showLegend = spec.chartType === "pie" || spec.series.length > 1;
  return (
    <figure className="rounded-[1.5rem] border border-[#DED8CF]/70 bg-white p-5">
      <figcaption className="mb-4 text-center font-display text-lg text-[#2C2C24]">
        {spec.title}
        {spec.unit ? <span className="text-sm text-[#676256]"> ({spec.unit})</span> : null}
      </figcaption>
      {spec.chartType === "table" ? <TableChart spec={spec} /> : <SvgChart spec={spec} max={max} />}
      {showLegend ? <Legend spec={spec} /> : null}
    </figure>
  );
}
