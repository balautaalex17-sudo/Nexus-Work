"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createAssignmentAction } from "@/actions/assignments";
import { assignableExams } from "@/lib/classroom/assignableParts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30";

// Teacher form to assign auto-graded homework: exam → part (dependent) +
// optional deadline. The deadline is a datetime-local picked in the teacher's
// locale; the server converts it to UTC and gates submissions against it.
export function AssignHomeworkForm({ classId }: { classId: string }) {
  const t = useTranslations("classroom");
  const router = useRouter();
  const exams = useMemo(() => assignableExams(), []);
  const [exam, setExam] = useState<string>(exams[0]?.exam ?? "");
  const parts = useMemo(
    () => exams.find((e) => e.exam === exam)?.parts ?? [],
    [exams, exam],
  );
  const [part, setPart] = useState<string>(parts[0]?.part ?? "");
  const [deadline, setDeadline] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const onExamChange = (next: string) => {
    setExam(next);
    const nextParts = exams.find((e) => e.exam === next)?.parts ?? [];
    setPart(nextParts[0]?.part ?? "");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!exam || !part) return;
    setError(null);
    startTransition(async () => {
      const res = await createAssignmentAction({
        classId,
        exam,
        part,
        deadline: deadline || undefined,
      });
      if ("error" in res) {
        setError(res.error || t("assignError"));
        return;
      }
      setDeadline("");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="ml-5 text-xs font-bold uppercase tracking-wider text-[#78786C]">
            {t("assignExam")}
          </span>
          <select
            className={selectClass}
            value={exam}
            onChange={(e) => onExamChange(e.target.value)}
          >
            {exams.map((e) => (
              <option key={e.exam} value={e.exam}>{e.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="ml-5 text-xs font-bold uppercase tracking-wider text-[#78786C]">
            {t("assignPart")}
          </span>
          <select className={selectClass} value={part} onChange={(e) => setPart(e.target.value)}>
            {parts.map((p) => (
              <option key={p.part} value={p.part}>{p.label}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="ml-5 text-xs font-bold uppercase tracking-wider text-[#78786C]">
          {t("assignDeadline")}
        </span>
        <Input
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </label>
      <div>
        <Button type="submit" disabled={pending || !exam || !part}>
          {pending ? t("assigning") : t("assignButton")}
        </Button>
      </div>
      {error ? <p className="ml-5 text-sm font-bold text-[#A85448]">{error}</p> : null}
    </form>
  );
}
