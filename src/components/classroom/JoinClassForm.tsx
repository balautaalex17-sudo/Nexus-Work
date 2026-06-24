"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { joinClassAction } from "@/actions/classes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// Student-facing join form. The join-time disclosure (KTD8/R12) is shown inline
// below the input; the actual consent timestamp is recorded server-side by the
// join_class_by_code helper (consent_at). On success we refresh so the server
// page re-renders the student's updated class list.
export function JoinClassForm() {
  const t = useTranslations("classroom");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await joinClassAction({ code: trimmed });
      if (res.status === "joined") {
        setFeedback({ ok: true, text: t("joinSuccess") });
        setCode("");
        router.refresh();
        return;
      }
      const key =
        res.status === "rate_limited"
          ? "joinRateLimited"
          : res.status === "error"
            ? "joinError"
            : "joinNotFound";
      setFeedback({ ok: false, text: t(key) });
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t("codePlaceholder")}
          maxLength={16}
          autoCapitalize="characters"
          autoComplete="off"
          aria-label={t("codePlaceholder")}
        />
        <Button type="submit" disabled={pending || !code.trim()} className="sm:w-auto sm:px-8">
          {pending ? t("joining") : t("joinButton")}
        </Button>
      </div>
      <p className="ml-5 text-xs text-[#78786C]">{t("consentBody")}</p>
      {feedback ? (
        <p
          className={
            feedback.ok
              ? "ml-5 text-sm font-bold text-[#5D7052]"
              : "ml-5 text-sm font-bold text-[#A85448]"
          }
        >
          {feedback.text}
        </p>
      ) : null}
    </form>
  );
}
