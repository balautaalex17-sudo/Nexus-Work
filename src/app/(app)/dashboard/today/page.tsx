import Link from "next/link";
import { getDailyTriage } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { DailyTriage } from "@/components/study/DailyTriage";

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
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
              Do this today.
            </h1>
            <p className="lede max-w-xl">
              {triage.hasData
                ? `Readiness ${triage.readiness}% (${triage.readinessBand})${
                    triage.daysUntilExam != null ? ` · ${triage.daysUntilExam} days to exam` : ""
                  }.`
                : "Take a paper or the placement test to start tracking your progress."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {triage.cefrLevel ? (
              <span className="inline-flex items-center rounded-full bg-[#E6DCCD] px-4 py-2 text-sm font-bold text-[#4A4A40]">
                Level: {triage.cefrLevel}
              </span>
            ) : null}
            <Link href="/dashboard/plan">
              <Button variant="outline" size="sm">View full plan</Button>
            </Link>
          </div>
        </div>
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
