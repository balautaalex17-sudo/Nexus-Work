import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DashboardSummary } from "@/actions/history";

// Recommended-focus block (weakest part + strongest part + drill CTAs). Moved
// here from the Dashboard. Pure presentational server component.

export function RecommendedFocus({ summary }: { summary: DashboardSummary }) {
  return (
    <Card shapeIndex={1} className="overflow-hidden p-0">
      <div className="border-b border-dashed border-[#DED8CF] p-6">
        <p className="eyebrow mb-2">Recommended focus</p>
        <h2 className="font-display text-3xl text-[#2C2C24]">
          {summary.weakestPart ? summary.weakestPart.partName : "Build your baseline"}
        </h2>
        <p className="mt-2 text-[#78786C]">
          {summary.weakestPart
            ? `${summary.weakestPart.accuracy}% accuracy with ${summary.weakestPart.mistakes} active mistake${
                summary.weakestPart.mistakes === 1 ? "" : "s"
              }.`
            : "Finish a paper and the app will tell you where to spend your energy."}
        </p>
      </div>
      <div className="space-y-4 p-6">
        <div className="rounded-md border border-[#DED8CF] bg-[#FFFCF4] p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#78786C]">
            Strongest part
          </p>
          <p className="font-display text-xl text-[#2C2C24]">
            {summary.strongestPart
              ? `${summary.strongestPart.partName} (${summary.strongestPart.accuracy}%)`
              : "No data yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/mistakes?mode=drill">
            <Button size="sm">Start drill</Button>
          </Link>
          <Link href="/dashboard/mistakes">
            <Button variant="outline" size="sm">
              Manage mistakes
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
