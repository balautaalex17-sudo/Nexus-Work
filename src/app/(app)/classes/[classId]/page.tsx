import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getClassAction, getRosterAction } from "@/actions/classes";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface RosterPageProps {
  params: Promise<{ classId: string }>;
}

export default async function ClassRosterPage({ params }: RosterPageProps) {
  const { classId } = await params;
  const [classRes, rosterRes] = await Promise.all([
    getClassAction(classId),
    getRosterAction(classId),
  ]);
  if ("error" in classRes) notFound(); // not owner / missing → RLS hid it
  const classRow = classRes.classRow;
  const roster = "roster" in rosterRes ? rosterRes.roster : [];
  const t = await getTranslations("classroom");

  return (
    <Section maxWidth="xl" spacing="sm">
      <Link href="/classes" className="mb-4 inline-block text-sm font-bold text-[#5D7052]">
        ← {t("backToClasses")}
      </Link>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24]">
            {classRow.name}
          </h1>
          <p className="mt-1 text-sm text-[#78786C]">
            {t("members", { count: classRow.memberCount ?? roster.length })}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-[#F0EBE5] px-4 py-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#78786C]">
            {t("classCode")}
          </span>
          <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#2C2C24]">
            {classRow.joinCode}
          </span>
        </div>
      </div>

      <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("rosterTitle")}</h2>

      {roster.length === 0 ? (
        <Card shapeIndex={3} className="text-[#78786C]">{t("rosterEmpty")}</Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DED8CF] text-left text-xs font-bold uppercase tracking-wider text-[#78786C]">
                <th className="py-3 pr-4">{t("rosterTitle")}</th>
                <th className="py-3 pr-4">{t("rosterLevel")}</th>
                <th className="py-3 pr-4">{t("rosterTarget")}</th>
                <th className="py-3 pr-4">{t("rosterJoined")}</th>
                <th className="py-3" />
              </tr>
            </thead>
            <tbody>
              {roster.map((r) => (
                <tr key={r.studentId} className="border-b border-[#EDE7DC]">
                  <td className="py-3 pr-4 font-bold text-[#2C2C24]">
                    {r.displayName || t("studentProgressUnnamed")}
                  </td>
                  <td className="py-3 pr-4 text-[#4A4A40]">{r.cefrLevel || "—"}</td>
                  <td className="py-3 pr-4 text-[#4A4A40]">{r.targetExam || "—"}</td>
                  <td className="py-3 pr-4 text-[#78786C]">
                    {new Date(r.joinedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 text-right">
                    <Link href={`/classes/${classId}/student/${r.studentId}`}>
                      <Button size="sm" variant="ghost">{t("viewProgress")}</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
