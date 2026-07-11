"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { rotateJoinCodeAction } from "@/actions/classes";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ClassRow } from "@/lib/classroom/types";

// One class in the teacher's list: name, member count, the join code with
// copy + rotate controls, and a link to the roster. The code is held in local
// state so a rotate updates it in place without a full refresh.
export function ClassCard({ classRow, shapeIndex }: { classRow: ClassRow; shapeIndex: number }) {
  const t = useTranslations("classroom");
  const [code, setCode] = useState(classRow.joinCode);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked — no-op; the code is visible to read manually
    }
  };

  const rotate = () => {
    if (!window.confirm(t("rotateConfirm"))) return;
    startTransition(async () => {
      const res = await rotateJoinCodeAction(classRow.id);
      if ("ok" in res) setCode(res.joinCode);
    });
  };

  return (
    <Card shapeIndex={shapeIndex} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl text-[#2C2C24]">{classRow.name}</h3>
          <p className="text-sm text-[#676256]">{t("members", { count: classRow.memberCount ?? 0 })}</p>
        </div>
        <Link href={`/classes/${classRow.id}`}>
          <Button size="sm" variant="outline">{t("openClass")}</Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#F0EBE5] px-4 py-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#676256]">
          {t("classCode")}
        </span>
        <span className="font-mono text-lg font-bold tracking-[0.2em] text-[#2C2C24]">{code}</span>
        <div className="ml-auto flex gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={copy}>
            {copied ? t("copied") : t("copyCode")}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={rotate} disabled={pending}>
            {pending ? t("rotating") : t("rotateCode")}
          </Button>
        </div>
      </div>
    </Card>
  );
}
