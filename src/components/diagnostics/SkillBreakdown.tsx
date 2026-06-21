import type { SkillResult } from "@/actions/diagnostics";
import { formatPartLabel } from "@/lib/exercises/itemDetails";

// Per-skill cards with the per-sub-skill (per-part) accuracy nested. Reuses the
// .paper-table style from the dashboard. Untested skills render as a prompt to
// practise rather than a misleading 0%.

interface SkillBreakdownProps {
  skills: SkillResult[];
}

function accuracyTone(pct: number): string {
  if (pct >= 75) return "status-pass";
  if (pct >= 45) return "";
  return "status-fail";
}

export function SkillBreakdown({ skills }: SkillBreakdownProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {skills.map((skill) => (
        <div
          key={skill.skill}
          className="overflow-hidden rounded-2xl border border-[#DED8CF] bg-white/60"
        >
          <div className="flex items-center justify-between gap-3 border-b border-dashed border-[#DED8CF] px-5 py-4">
            <div>
              <p className="font-display text-lg font-bold text-[#2C2C24]">{skill.label}</p>
              <p className="text-xs text-[#78786C]">
                {skill.hasData ? `${skill.attempts} attempt${skill.attempts === 1 ? "" : "s"}` : "Not attempted yet"}
              </p>
            </div>
            {skill.hasData ? (
              <span className="font-display text-2xl font-bold text-[#183F73]">
                {skill.accuracyPct}%
              </span>
            ) : (
              <span className="text-sm text-[#78786C]">—</span>
            )}
          </div>

          {skill.hasData ? (
            <table className="paper-table">
              <tbody>
                {skill.subSkills.map((sub) => (
                  <tr key={sub.part}>
                    <td className="pl-5">
                      <span className="font-semibold text-[#2C2C24]">{formatPartLabel(sub.part)}</span>
                      <span className="block text-[#78786C]">{sub.partName}</span>
                    </td>
                    <td className="pr-5 text-right">
                      <span className={`font-display font-bold ${accuracyTone(sub.accuracyPct)}`}>
                        {sub.accuracyPct}%
                      </span>
                      <span className="block text-xs text-[#78786C]">
                        {sub.attempts} attempt{sub.attempts === 1 ? "" : "s"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-5 py-6 text-sm text-[#78786C]">
              Take a {skill.label} paper to map this skill.
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
