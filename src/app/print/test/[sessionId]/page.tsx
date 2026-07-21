import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getMockSessionAction } from "@/actions/mock";
import { PrintableTest } from "@/components/print/PrintableTest";
import { PrintButton } from "@/components/print/PrintButton";
import { BackLink } from "@/components/ui/BackLink";

interface PrintTestPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function PrintTestPage({ params }: PrintTestPageProps) {
  const { sessionId } = await params;
  const session = await getMockSessionAction({ sessionId });
  if ("error" in session) notFound();

  const exercises = session.progress.papers.flatMap((p) => p.exercises);
  if (exercises.length === 0) notFound();

  const t = await getTranslations("print");

  return (
    <>
      <div className="print-toolbar no-print">
        <PrintButton />
        <BackLink href={`/mock/${sessionId}/results`}>
          {t("backToResults")}
        </BackLink>
      </div>
      <PrintableTest
        exercises={exercises}
        title={`${session.exam} mock test`}
        showAnswers={false}
        includeKey
      />
    </>
  );
}
