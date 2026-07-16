import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getClassAction, getRosterAction } from "@/actions/classes";
import { listClassAssignmentsAction } from "@/actions/assignments";
import { listCustomTestsAction } from "@/actions/customTests";
import { AssignHomeworkForm } from "@/components/classroom/AssignHomeworkForm";
import { AssignCustomTestForm } from "@/components/classroom/AssignCustomTestForm";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface RosterPageProps {
  params: Promise<{ classId: string }>;
}

export default async function ClassRosterPage({ params }: RosterPageProps) {
  const { classId } = await params;
  const [classRes, rosterRes, assignRes, testsRes] = await Promise.all([
    getClassAction(classId),
    getRosterAction(classId),
    listClassAssignmentsAction(classId),
    listCustomTestsAction(),
  ]);
  if ("error" in classRes) notFound(); // not owner / missing → RLS hid it
  const classRow = classRes.classRow;
  const roster = "roster" in rosterRes ? rosterRes.roster : [];
  const assignments = "assignments" in assignRes ? assignRes.assignments : [];
  const customTests =
    "tests" in testsRes
      ? testsRes.tests
          // Legacy custom tests predate draft approval and remain assignable.
          // AI-generated exams are hidden until the teacher explicitly publishes.
          .filter((tt) => !tt.draft || tt.draft.status === "published")
          .map((tt) => ({
            id: tt.id,
            name: tt.draft ? `${tt.name} · v${tt.draft.version}` : tt.name,
          }))
      : [];
  const t = await getTranslations("classroom");

  return (
    <Section maxWidth="xl" spacing="sm">
      <Link href="/classes" className="begin-button !px-5 !py-2 !text-xs mb-4">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToClasses")}
      </Link>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24]">
            {classRow.name}
          </h1>
          <p className="mt-1 text-sm text-[#676256]">
            {t("members", { count: classRow.memberCount ?? roster.length })}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-2xl bg-[#F0EBE5] px-4 py-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#676256]">
              {t("classCode")}
            </span>
            <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#2C2C24]">
              {classRow.joinCode}
            </span>
          </div>
          <Link href={`/classes/${classId}/gradebook`}>
            <Button size="sm" variant="outline">{t("gradebookLink")}</Button>
          </Link>
          <Link href={`/classes/${classId}/insights`}>
            <Button size="sm" variant="ghost">{t("insightsLink")}</Button>
          </Link>
        </div>
      </div>

      <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("rosterTitle")}</h2>

      {roster.length === 0 ? (
        <Card shapeIndex={3} className="text-[#676256]">{t("rosterEmpty")}</Card>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DED8CF] text-left text-xs font-bold uppercase tracking-wider text-[#676256]">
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
                  <td className="py-3 pr-4 text-[#676256]">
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

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-start">
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("assignTitle")}</h2>
            <Card shapeIndex={2} tone="stone">
              <AssignHomeworkForm classId={classId} />
            </Card>
          </div>
          <div>
            <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("assignTestTitle")}</h2>
            <Card shapeIndex={5} tone="stone">
              <AssignCustomTestForm classId={classId} tests={customTests} />
            </Card>
          </div>
        </div>
        <div>
          <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">{t("assignmentsTitle")}</h2>
          {assignments.length === 0 ? (
            <Card shapeIndex={4} className="text-[#676256]">{t("assignmentsEmpty")}</Card>
          ) : (
            <div className="flex flex-col gap-3">
              {assignments.map((a) => (
                <Card key={a.id} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#2C2C24]">
                      {a.exam ? `${a.exam} · ` : ""}
                      {a.part ? PART_NAMES[a.part] ?? a.part : t("customTest")}
                    </p>
                    {a.deadline ? (
                      <p className="text-xs text-[#676256]">
                        {t("homeworkDueBy", { time: new Date(a.deadline).toLocaleString() })}
                      </p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-sm font-bold text-[#4A4A40]">
                    {t("submittedCount", { count: a.submittedCount })}
                  </span>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
