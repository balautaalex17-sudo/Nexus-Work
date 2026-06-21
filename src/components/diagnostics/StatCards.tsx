import { Card } from "@/components/ui/Card";
import type { DashboardSummary } from "@/actions/history";
import { trendLabel } from "@/lib/dashboard/format";

// The four headline stat cards (overall accuracy, recent trend, unresolved
// mistakes, completed papers). Moved here from the Dashboard so Diagnostics owns
// all measurement. Pure presentational server component.

export function StatCards({ summary }: { summary: DashboardSummary }) {
  const nextFocus = summary.weakestPart ?? summary.partStats[0] ?? null;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card shapeIndex={0} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          Overall accuracy
        </p>
        <p className="font-display text-4xl font-bold text-[#183F73]">{summary.accuracy}%</p>
        <p className="mt-2 text-sm text-[#78786C]">
          {summary.totalScore} of {summary.totalMax} marks banked.
        </p>
      </Card>
      <Card shapeIndex={5} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          Recent trend
        </p>
        <p className="font-display text-4xl font-bold text-[#5D7052]">{summary.lastAccuracy}%</p>
        <p className="mt-2 text-sm text-[#78786C]">{trendLabel(summary.trend)}</p>
      </Card>
      <Card shapeIndex={2} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          Unresolved mistakes
        </p>
        <p className="font-display text-4xl font-bold text-[#A85448]">
          {summary.unresolvedMistakes}
        </p>
        <p className="mt-2 text-sm text-[#78786C]">
          Correct them in review or drill them as a test.
        </p>
      </Card>
      <Card shapeIndex={3} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          Completed papers
        </p>
        <p className="font-display text-4xl font-bold text-[#2C2C24]">{summary.totalAttempts}</p>
        <p className="mt-2 text-sm text-[#78786C]">
          {nextFocus ? `Next focus: ${nextFocus.partName}.` : "Start with one short paper."}
        </p>
      </Card>
    </div>
  );
}
