"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState, useTransition } from "react";
import { exportDataAction, deleteAccountAction } from "@/actions/account";
import { type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const initialState: AuthState = {};
const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#5A5648]";

export function AccountDataControls({ email }: { email: string }) {
  const t = useTranslations("settings");
  const tc = useTranslations("common");
  const [exporting, startExport] = useTransition();
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [delState, delAction, delPending] = useActionState(deleteAccountAction, initialState);

  const handleExport = () => {
    setExportError(null);
    startExport(async () => {
      const result = await exportDataAction();
      if ("error" in result) {
        setExportError(result.error);
        return;
      }
      const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nexus-data-export.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  };

  const canDelete = confirmEmail.trim().toLowerCase() === email.toLowerCase();

  return (
    <Card shapeIndex={3} tone="sand" className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl text-[#2C2C24]">{t("account.data.heading")}</h2>
        <p className="text-sm text-[#5A5648]">{t("account.data.body")}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={exporting}
          className="self-start !text-[#5A5648] !border-[#5A5648] hover:!bg-[#5A5648]/10"
        >
          {exporting ? t("account.data.preparing") : t("account.data.export")}
        </Button>
        {exportError ? <span className="text-sm font-bold text-[#A85448]">{exportError}</span> : null}
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-[#A85448]/30 bg-[#A85448]/5 p-5">
        <div>
          <h3 className="font-bold text-[#A85448]">{t("account.data.deleteHeading")}</h3>
          <p className="text-sm text-[#5A5648]">{t("account.data.deleteBody")}</p>
        </div>
        <form action={delAction} className="flex flex-col gap-3">
          <label htmlFor="confirmEmail" className={labelClass}>
            {t.rich("account.data.confirmLabel", {
              email: () => <span className="font-mono normal-case">{email}</span>,
            })}
          </label>
          <Input
            id="confirmEmail"
            name="confirmEmail"
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder={email}
            autoComplete="off"
          />
          {delState.error ? (
            <span className="text-sm font-bold text-[#A85448]">{delState.error}</span>
          ) : null}
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={!canDelete || delPending}
            className="self-start border-[#A85448] text-[#A85448] hover:bg-[#A85448]/10"
          >
            {delPending ? tc("deleting") : t("account.data.deleteButton")}
          </Button>
        </form>
      </div>
    </Card>
  );
}
