"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createClassAction } from "@/actions/classes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

// Create a class. Creating IS what grants the teacher capability (the action
// flips profiles.role via become_teacher), so this form is shown to everyone.
export function CreateClassForm() {
  const t = useTranslations("classroom");
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    startTransition(async () => {
      const res = await createClassAction({ name: trimmed });
      if ("error" in res) {
        setError(res.error || t("createError"));
        return;
      }
      setName("");
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("createPlaceholder")}
          maxLength={80}
          aria-label={t("createPlaceholder")}
        />
        <Button type="submit" disabled={pending || !name.trim()} className="sm:w-auto sm:px-8">
          {pending ? t("creating") : t("createButton")}
        </Button>
      </div>
      {error ? <p className="ml-5 text-sm font-bold text-[#A85448]">{error}</p> : null}
    </form>
  );
}
