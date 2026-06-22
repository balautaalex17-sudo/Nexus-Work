import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { examSchema, partSchema, type Exercise } from "@/lib/exercises/types";
import { examSupportsPart } from "@/lib/exams/registry";
import { generateExercise } from "@/lib/exercises/generate";
import { generateListening } from "@/lib/listening/generate";
import { PrintableTest } from "@/components/print/PrintableTest";
import { PrintButton } from "@/components/print/PrintButton";

// Generates one fresh exercise on each load; give the function headroom.
export const maxDuration = 200;

interface PrintWorksheetPageProps {
  params: Promise<{ exam: string; part: string }>;
}

export default async function PrintWorksheetPage({ params }: PrintWorksheetPageProps) {
  const { exam, part } = await params;
  const ve = examSchema.safeParse(exam);
  const vp = partSchema.safeParse(part);
  if (!ve.success || !vp.success) notFound();
  if (!examSupportsPart(ve.data, vp.data)) notFound();
  // Worksheets are answerable-on-paper parts with an answer key. Writing and
  // speaking have no key, so they are not offered as worksheets.
  if (vp.data.startsWith("writing_") || vp.data.startsWith("speaking_")) notFound();

  let exercise: Exercise;
  try {
    exercise = vp.data.startsWith("listening_")
      ? await generateListening(vp.data, { exam: ve.data, excludeTitles: [], excludeTopics: [] })
      : await generateExercise({ exam: ve.data, part: vp.data, excludeTitles: [], excludeTopics: [] });
  } catch {
    notFound();
  }

  const t = await getTranslations("print");

  return (
    <>
      <div className="print-toolbar no-print">
        <PrintButton />
        <Link href="/practice" className="text-sm text-[#5D7052] underline">
          {t("backToPractice")}
        </Link>
      </div>
      <PrintableTest
        exercises={[exercise]}
        title={`${ve.data} worksheet`}
        showAnswers={false}
        includeKey
      />
    </>
  );
}
