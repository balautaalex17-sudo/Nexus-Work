import Link from "next/link";
import { notFound } from "next/navigation";
import { getMockSessionAction } from "@/actions/mock";
import { PrintableTest } from "@/components/print/PrintableTest";
import { PrintButton } from "@/components/print/PrintButton";

interface PrintTestPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function PrintTestPage({ params }: PrintTestPageProps) {
  const { sessionId } = await params;
  const session = await getMockSessionAction({ sessionId });
  if ("error" in session) notFound();

  const exercises = session.progress.papers.flatMap((p) => p.exercises);
  if (exercises.length === 0) notFound();

  return (
    <>
      <div className="print-toolbar no-print">
        <PrintButton />
        <Link href={`/mock/${sessionId}/results`} className="text-sm text-[#5D7052] underline">
          Back to results
        </Link>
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
