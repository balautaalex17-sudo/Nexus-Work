import { getTranslations } from "next-intl/server";
import type { Exam } from "@/lib/exercises/types";

// THE reusable score-renderer. Props are deliberately SOURCE-AGNOSTIC (a plain
// array, never a query) so Phase 5 (timed mock) and Phase 7 (teacher gradebook)
// can feed it from a mock sitting or a teacher's view of a student. Do not add
// data fetching here.

export interface ScoreReportSkill {
  label: string;
  accuracyPct: number;
  band: string;
  hasData: boolean;
}

interface ScoreReportProps {
  exam: Exam;
  skills: ScoreReportSkill[];
  overallBand: string;
  overallReadiness: number;
  /** Optional context line, e.g. "Based on your last 12 papers". */
  caption?: string;
}

function barColor(pct: number): string {
  if (pct >= 75) return "#5D7052";
  if (pct >= 60) return "#183F73";
  if (pct >= 45) return "#8F5E35";
  return "#A85448";
}

export async function ScoreReport({
  exam,
  skills,
  overallBand,
  overallReadiness,
  caption,
}: ScoreReportProps) {
  const t = await getTranslations("dashboard.scoreReport");
  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-dashed border-[#DED8CF] pb-4">
        <div>
          <p className="eyebrow mb-1">{t("statement")}</p>
          <h3 className="font-display text-2xl text-[#2C2C24]">{t("estimatedProfile", { exam })}</h3>
          {caption ? <p className="mt-1 text-sm text-[#676256]">{caption}</p> : null}
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-widest text-[#676256]">{t("overall")}</p>
          <p className="font-display text-3xl font-bold text-[#183F73]">{overallReadiness}%</p>
          <p className="text-sm font-bold text-[#4A4A40]">{overallBand}</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {skills.map((s) => (
          <div key={s.label} className="grid grid-cols-[120px_1fr_auto] items-center gap-3">
            <span className="font-bold text-[#2C2C24]">{s.label}</span>
            {s.hasData ? (
              <>
                <span className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDE7DC]">
                  <span
                    className="block h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, s.accuracyPct))}%`,
                      background: barColor(s.accuracyPct),
                    }}
                  />
                </span>
                <span className="whitespace-nowrap text-right text-sm font-bold text-[#4A4A40]">
                  {s.accuracyPct}% · {s.band}
                </span>
              </>
            ) : (
              <>
                <span className="h-2.5 w-full rounded-full bg-[#EDE7DC]" />
                <span className="whitespace-nowrap text-right text-sm text-[#676256]">
                  {t("noDataYet")}
                </span>
              </>
            )}
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs text-[#676256]">{t("disclaimer")}</p>
    </div>
  );
}
