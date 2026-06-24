"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { assignCustomTestAction } from "@/actions/assignments";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30";

// Teacher form to assign one of their saved custom tests to the class. Empty
// state points to the builder. The student launches it as a mock session.
export function AssignCustomTestForm({
  classId,
  tests,
}: {
  classId: string;
  tests: { id: string; name: string }[];
}) {
  const t = useTranslations("classroom");
  const router = useRouter();
  const [testId, setTestId] = useState(tests[0]?.id ?? "");
  const [deadline, setDeadline] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!tests.length) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-[#78786C]">{t("assignTestNone")}</p>
        <Link href="/practice/builder">
          <Button size="sm" variant="outline">{t("assignTestBuild")}</Button>
        </Link>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!testId) return;
    setError(null);
    startTransition(async () => {
      const res = await assignCustomTestAction({
        classId,
        customTestId: testId,
        deadline: deadline || undefined,
      });
      if ("error" in res) {
        setError(res.error || t("assignTestError"));
        return;
      }
      setDeadline("");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="ml-5 text-xs font-bold uppercase tracking-wider text-[#78786C]">
          {t("assignTestSelect")}
        </span>
        <select className={selectClass} value={testId} onChange={(e) => setTestId(e.target.value)}>
          {tests.map((t2) => (
            <option key={t2.id} value={t2.id}>{t2.name}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="ml-5 text-xs font-bold uppercase tracking-wider text-[#78786C]">
          {t("assignDeadline")}
        </span>
        <Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </label>
      <div>
        <Button type="submit" disabled={pending || !testId}>
          {pending ? t("assigning") : t("assignTestButton")}
        </Button>
      </div>
      {error ? <p className="ml-5 text-sm font-bold text-[#A85448]">{error}</p> : null}
    </form>
  );
}
