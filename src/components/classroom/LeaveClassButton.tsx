"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { leaveClassAction } from "@/actions/classes";
import { Button } from "@/components/ui/Button";

// Student control to leave a class. Leaving revokes the teacher's live read of
// this student's progress (the gradebook keeps past graded work). Confirmed via
// a native prompt to avoid an accidental leave.
export function LeaveClassButton({ classId }: { classId: string }) {
  const t = useTranslations("classroom");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const leave = () => {
    if (!window.confirm(t("leaveConfirm"))) return;
    startTransition(async () => {
      await leaveClassAction(classId);
      router.refresh();
    });
  };

  return (
    <Button type="button" size="sm" variant="ghost" onClick={leave} disabled={pending}>
      {pending ? t("leaving") : t("leaveButton")}
    </Button>
  );
}
