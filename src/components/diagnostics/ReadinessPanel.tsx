import type { SkillResult } from "@/actions/diagnostics";

// Overall + per-skill readiness with a visible "How this is calculated"
// disclosure rendering the exact formula. Transparency is the roadmap
// risk-killer: readiness must never be a black box.

interface ReadinessPanelProps {
  overallReadiness: number;
  overallBand: string;
  formula: string;
  skills: SkillResult[];
}

function tone(pct: number): string {
  if (pct >= 75) return "#5D7052";
  if (pct >= 60) return "#183F73";
  if (pct >= 45) return "#C18C5D";
  return "#A85448";
}

export function ReadinessPanel({
  overallReadiness,
  overallBand,
  formula,
  skills,
}: ReadinessPanelProps) {
  const tested = skills.filter((s) => s.hasData);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#78786C]">
            Exam readiness
          </p>
          <p className="font-display text-5xl font-bold" style={{ color: tone(overallReadiness) }}>
            {overallReadiness}%
          </p>
        </div>
        <p className="mb-2 text-lg font-bold text-[#4A4A40]">{overallBand}</p>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {tested.map((s) => (
          <div
            key={s.skill}
            className="flex items-center justify-between rounded-md border border-[#DED8CF] bg-white/60 px-4 py-2"
          >
            <span className="font-bold text-[#2C2C24]">{s.label}</span>
            <span className="font-display font-bold" style={{ color: tone(s.accuracyPct) }}>
              {s.accuracyPct}%
            </span>
          </div>
        ))}
      </div>

      <details className="mt-5 rounded-md border border-[#DED8CF] bg-[#FFFCF4] p-4">
        <summary className="cursor-pointer text-sm font-bold text-[#183F73]">
          How this is calculated
        </summary>
        <p className="mt-3 text-sm text-[#4A4A40]">
          Readiness is the average of your per-skill accuracy, weighted equally per skill (untested
          skills are left out and the rest re-weighted):
        </p>
        <p className="mt-2 break-words font-mono text-xs text-[#4A4A40]">{formula}</p>
      </details>
    </div>
  );
}
