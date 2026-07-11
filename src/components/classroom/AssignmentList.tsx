import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import type { StudentAssignmentRow } from "@/lib/classroom/types";
import { LaunchCustomTestButton } from "@/components/classroom/LaunchCustomTestButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const statusKey = {
  todo: "statusTodo",
  submitted: "statusSubmitted",
  locked: "statusLocked",
} as const;

const statusClass = {
  todo: "bg-[#E6DCCD] text-[#4A4A40]",
  submitted: "bg-[#5D7052]/12 text-[#5D7052]",
  locked: "bg-[#A85448]/12 text-[#A85448]",
} as const;

// A student's assigned homework, with per-item status + the authoritative launch
// link (which threads assignmentId so the attempt is tagged + deadline-gated).
// Server component — no interactivity, just status + links.
export async function AssignmentList({ assignments }: { assignments: StudentAssignmentRow[] }) {
  const t = await getTranslations("classroom");
  if (!assignments.length) {
    return <p className="text-[#676256]">{t("noAssignments")}</p>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {assignments.map((a) => {
        const label = a.part ? PART_NAMES[a.part] ?? a.part : t("customTest");
        return (
          <Card key={a.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold text-[#2C2C24]">
                  {a.exam ? `${a.exam} · ` : ""}
                  {label}
                </p>
                <p className="text-xs text-[#676256]">{a.className}</p>
                {a.deadline ? (
                  <p className="mt-1 text-xs text-[#676256]">
                    {t("homeworkDueBy", { time: new Date(a.deadline).toLocaleString() })}
                  </p>
                ) : null}
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${statusClass[a.status]}`}
              >
                {t(statusKey[a.status])}
              </span>
            </div>
            <div>
              {a.part && a.status === "todo" ? (
                <Link href={`/classes/${a.classId}/assignment/${a.id}`}>
                  <Button size="sm">{t("startHomework")}</Button>
                </Link>
              ) : a.part && a.status === "submitted" && a.historyId ? (
                <Link href={`/dashboard/history/${a.historyId}`}>
                  <Button size="sm" variant="outline">{t("viewResult")}</Button>
                </Link>
              ) : !a.part && a.customTestId && a.status !== "locked" ? (
                <LaunchCustomTestButton assignmentId={a.id} />
              ) : null}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
