import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getMockSessionAction } from "@/actions/mock";
import { ScoreReport } from "@/components/diagnostics/ScoreReport";
import { buildMockReport, type MockAttemptRow } from "@/lib/mock/report";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { partLabel } from "@/lib/dashboard/format";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import type { Exam } from "@/lib/exercises/types";

interface MockResultsPageProps {
  params: Promise<{ sessionId: string }>;
}

function reviewHref(part: string, id: string): string {
  if (isSpeakingSlug(part)) return `/dashboard/speaking/${id}`;
  if (part.startsWith("writing_")) return `/dashboard/writing/${id}`;
  return `/dashboard/history/${id}`;
}

export default async function MockResultsPage({ params }: MockResultsPageProps) {
  const { sessionId } = await params;
  const session = await getMockSessionAction({ sessionId });
  if ("error" in session) notFound();

  const exam = session.definition.exam as Exam;
  const attemptIds = session.progress.papers.flatMap((p) => p.attemptIds);

  let rows: Array<{ id: string; part: string; exam: string; title: string; score: number; max_score: number }> = [];
  if (attemptIds.length > 0) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("history")
      .select("id, part, exam, title, score, max_score")
      .in("id", attemptIds);
    rows = (data ?? []) as typeof rows;
  }

  const attempts: MockAttemptRow[] = rows.map((r) => ({
    part: r.part,
    score: r.score ?? 0,
    max: r.max_score ?? 0,
  }));
  const report = buildMockReport(exam, attempts);
  const t = await getTranslations("practice.mockResults");

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-2">{t("eyebrow")}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-8">
        {t("heading")}
      </h1>

      <ScoreReport
        exam={exam}
        skills={report.skills}
        overallReadiness={report.overallReadiness}
        overallBand={report.overallBand}
        caption={t("caption")}
      />

      {rows.length > 0 ? (
        <div className="mt-8">
          <p className="eyebrow mb-3">{t("papers")}</p>
          <div className="space-y-2">
            {rows.map((r) => (
              <Link
                key={r.id}
                href={reviewHref(r.part, r.id)}
                className="flex items-center justify-between rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-3 transition-transform hover:-translate-y-0.5"
              >
                <span className="font-semibold text-[#2C2C24]">
                  {partLabel({ exam: r.exam as Exam, part: r.part })}
                  <span className="ml-2 font-normal text-[#676256]">{r.title}</span>
                </span>
                <span className="whitespace-nowrap font-display font-bold text-[#5D7052]">
                  {r.score} / {r.max_score} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-8 text-sm text-[#676256]">{t("noPapers")}</p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href={`/print/test/${sessionId}`}>
          <Button variant="outline">{t("printTest")}</Button>
        </Link>
        <Link href="/mock">
          <Button variant="ghost">{t("newMock")}</Button>
        </Link>
      </div>
    </Section>
  );
}
