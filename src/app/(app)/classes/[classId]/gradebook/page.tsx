import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getGradebook, type GradebookCell } from "@/lib/classroom/gradebook";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface GradebookPageProps {
  params: Promise<{ classId: string }>;
}

function cellText(cell: GradebookCell, t: (k: string) => string): string {
  if (cell.status === "submitted") return `${cell.score}/${cell.maxScore}`;
  if (cell.status === "missed") return t("missed");
  return "—";
}

function cellClass(cell: GradebookCell): string {
  if (cell.status === "submitted") return "font-bold text-[#2C2C24]";
  if (cell.status === "missed") return "font-bold text-[#A85448]";
  return "text-[#B8B2A6]";
}

export default async function GradebookPage({ params }: GradebookPageProps) {
  const { classId } = await params;
  const gradebook = await getGradebook(classId);
  if (!gradebook) notFound(); // not the class owner
  const t = await getTranslations("classroom");

  return (
    <Section maxWidth="2xl" spacing="sm">
      <Link href={`/classes/${classId}`} className="begin-button !px-5 !py-2 !text-xs mb-4">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToRoster")}
      </Link>
      <h1 className="mb-1 font-display text-4xl font-bold tracking-tight text-[#2C2C24]">
        {t("gradebookTitle")}
      </h1>
      <p className="mb-6 text-sm text-[#676256]">{gradebook.className}</p>

      {gradebook.assignments.length === 0 || gradebook.students.length === 0 ? (
        <Card shapeIndex={3} className="text-[#676256]">{t("gradebookEmpty")}</Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DED8CF] text-left text-xs font-bold uppercase tracking-wider text-[#676256]">
                <th className="sticky left-0 bg-[#FDFCF8] py-3 pr-4">{t("gradebookStudent")}</th>
                {gradebook.assignments.map((a) => (
                  <th key={a.id} className="px-3 py-3 text-center">
                    <span className="block text-[#2C2C24]">
                      {a.part ? PART_NAMES[a.part] ?? a.part : t("customTest")}
                    </span>
                    {a.exam ? <span className="block font-normal normal-case text-[#676256]">{a.exam}</span> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gradebook.students.map((s) => (
                <tr key={s.studentId} className="border-b border-[#EDE7DC]">
                  <td className="sticky left-0 bg-[#FDFCF8] py-3 pr-4 font-bold text-[#2C2C24]">
                    {s.displayName || t("studentProgressUnnamed")}
                  </td>
                  {gradebook.assignments.map((a) => {
                    const cell = s.cells[a.id];
                    const content = cellText(cell, t);
                    return (
                      <td key={a.id} className={`px-3 py-3 text-center ${cellClass(cell)}`}>
                        {cell.status === "submitted" && cell.historyId ? (
                          <Link
                            href={`/classes/${classId}/submission/${cell.historyId}`}
                            title={t("viewPaper")}
                            className="underline decoration-dotted underline-offset-4 transition-colors hover:text-[#5D7052] hover:decoration-solid"
                          >
                            {content}
                          </Link>
                        ) : (
                          content
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
