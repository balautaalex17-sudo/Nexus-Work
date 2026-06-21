import Link from "next/link";
import { getDailyTriage } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { DailyTriage } from "@/components/study/DailyTriage";

function StatChip({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#78786C]">{label}</p>
      <p className="font-display text-xl font-bold leading-tight text-[#183F73]">{value}</p>
      {sub ? <p className="text-[11px] text-[#78786C]">{sub}</p> : null}
    </div>
  );
}

// The single "what to do today" surface. Composes the review queue, the
// weakest-area drill, and a paper, with the readiness header. This is where the
// Dashboard's "Do this next" card sends you.
export default async function TodayPage() {
  const triage = await getDailyTriage();

  return (
    <>
      <Section maxWidth="2xl" spacing="sm" className="overflow-hidden">
        <BlobField
          blobs={[
            { shape: 0, color: "#183F73", size: 320, top: "-110px", right: "6%", opacity: 0.1 },
          ]}
        />
        <p className="eyebrow mb-3">Today</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          Do this today.
        </h1>
        <p className="lede mt-2 max-w-xl">
          Your plan for today, in priority order — work top to bottom.
        </p>

        {triage.hasData ? (
          <div className="mt-6 flex flex-wrap items-stretch gap-3">
            <StatChip label="Readiness" value={`${triage.readiness}%`} sub={triage.readinessBand} />
            {triage.cefrLevel ? <StatChip label="Level" value={triage.cefrLevel} /> : null}
            {triage.daysUntilExam != null ? (
              <StatChip label="To exam" value={`${triage.daysUntilExam} days`} />
            ) : null}
            <Link href="/dashboard/plan" className="ml-auto self-center">
              <Button variant="outline" size="sm">View full plan</Button>
            </Link>
          </div>
        ) : null}
      </Section>

      <Section maxWidth="2xl" spacing="default">
        {triage.hasData ? (
          <DailyTriage data={triage} />
        ) : (
          <Card shapeIndex={3} className="py-12 text-center">
            <h2 className="mb-3 font-display text-2xl text-[#2C2C24]">No history yet.</h2>
            <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
              Take the placement test to set your level, or jump straight into a paper.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/placement">
                <Button>Take placement test</Button>
              </Link>
              <Link href="/practice">
                <Button variant="outline">Start a paper</Button>
              </Link>
            </div>
          </Card>
        )}
      </Section>
    </>
  );
}
