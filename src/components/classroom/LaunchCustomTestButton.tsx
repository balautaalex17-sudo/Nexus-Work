"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { startAssignedCustomTestAction } from "@/actions/mock";
import { Button } from "@/components/ui/Button";

// Launches an assigned custom test: generates a mock session owned by the
// student (via the is_assigned_to_me RLS path) and navigates to the runner.
export function LaunchCustomTestButton({ assignmentId }: { assignmentId: string }) {
  const t = useTranslations("classroom");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const launch = () => {
    setError(null);
    startTransition(async () => {
      const res = await startAssignedCustomTestAction({ assignmentId });
      if ("error" in res) {
        setError(res.error || t("homeworkGenFailed"));
        return;
      }
      router.push(`/mock/${res.sessionId}`);
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" size="sm" onClick={launch} disabled={pending}>
        {pending ? t("homeworkEyebrow") : t("startHomework")}
      </Button>
      {error ? <p className="text-xs font-bold text-[#A85448]">{error}</p> : null}
    </div>
  );
}
