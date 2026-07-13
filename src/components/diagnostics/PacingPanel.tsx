import { getTranslations } from "next-intl/server";
import type { PartId } from "@/lib/exercises/types";
import { partBudgetSec } from "@/lib/mock/timing";
import { formatPartLabel } from "@/lib/exercises/itemDetails";
import type { PacingRow } from "@/actions/diagnostics";

// Per-part pacing: average time spent vs the suggested budget, grouped by
// exam+part (the budget scales by exam). Read-only, no AI.

interface Group {
  key: string;
  exam: string;
  part: string;
  budgetSec: number;
  avgSec: number;
  latestSec: number;
  attempts: number;
}

function fmt(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

function buildGroups(rows: PacingRow[]): Group[] {
  const map = new Map<string, { exam: string; part: string; budgetSec: number; total: number; count: number; latest: number }>();
  // rows arrive newest-first; the first seen per key is the latest attempt.
  for (const r of rows) {
    const budget = partBudgetSec(r.exam, r.part as PartId);
    if (budget == null) continue;
    const key = `${r.exam}:${r.part}`;
    const existing = map.get(key);
    if (existing) {
      existing.total += r.elapsedSec;
      existing.count += 1;
    } else {
      map.set(key, {
        exam: r.exam,
        part: r.part,
        budgetSec: budget,
        total: r.elapsedSec,
        count: 1,
        latest: r.elapsedSec,
      });
    }
  }
  return Array.from(map.entries())
    .map(([key, v]) => ({
      key,
      exam: v.exam,
      part: v.part,
      budgetSec: v.budgetSec,
      avgSec: v.total / v.count,
      latestSec: v.latest,
      attempts: v.count,
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

export async function PacingPanel({ rows }: { rows: PacingRow[] }) {
  const groups = buildGroups(rows);
  if (groups.length === 0) return null;
  const t = await getTranslations("dashboard.pacing");

  return (
    <div className="rounded-2xl border border-[#DED8CF] bg-[#FFFCF4] p-6 md:p-8">
      <p className="text-sm text-[#676256]">{t("intro")}</p>
      <div className="mt-5 space-y-4">
        {groups.map((g) => {
          const ratio = g.budgetSec > 0 ? g.avgSec / g.budgetSec : 0;
          const over = g.avgSec > g.budgetSec;
          const color = over ? "#A85448" : ratio > 0.85 ? "#8F5E35" : "#5D7052";
          return (
            <div key={g.key} className="space-y-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="text-sm font-bold text-[#2C2C24]">
                  {g.exam} · {formatPartLabel(g.part)}
                </span>
                <span className="whitespace-nowrap text-sm font-bold" style={{ color }}>
                  {fmt(g.avgSec)} / {fmt(g.budgetSec)}
                  <span className="ml-1 font-normal text-[#676256]">{over ? t("over") : t("onPace")}</span>
                </span>
              </div>
              <span className="block h-2.5 w-full overflow-hidden rounded-full bg-[#EDE7DC]">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${Math.min(100, Math.round(ratio * 100))}%`, background: color }}
                />
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-5 text-xs text-[#676256]">{t("footnote")}</p>
    </div>
  );
}
