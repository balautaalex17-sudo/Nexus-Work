import Link from "next/link";
import { notFound } from "next/navigation";
import { getAttemptById } from "@/actions/history";
import { PrintableTest } from "@/components/print/PrintableTest";
import { PrintButton } from "@/components/print/PrintButton";

interface PrintAttemptPageProps {
  params: Promise<{ id: string }>;
}

export default async function PrintAttemptPage({ params }: PrintAttemptPageProps) {
  const { id } = await params;
  const attempt = await getAttemptById(id);
  if (!attempt) notFound();

  return (
    <>
      <div className="print-toolbar no-print">
        <PrintButton />
        <Link href={`/dashboard/history/${id}`} className="text-sm text-[#5D7052] underline">
          Back to review
        </Link>
      </div>
      <PrintableTest
        exercises={[attempt.exercise]}
        title={attempt.exercise.title ?? "Test"}
        showAnswers={false}
        includeKey
      />
    </>
  );
}
