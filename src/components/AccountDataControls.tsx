"use client";

import { useActionState, useState, useTransition } from "react";
import { exportDataAction, deleteAccountAction } from "@/actions/account";
import { type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const initialState: AuthState = {};
const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#78786C]";

export function AccountDataControls({ email }: { email: string }) {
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
        <h2 className="font-display text-xl text-[#2C2C24]">Data &amp; privacy</h2>
        <p className="text-sm text-[#78786C]">
          Export everything we store about you, or permanently delete your account.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={exporting}
          className="self-start"
        >
          {exporting ? "Preparing..." : "Export my data (JSON)"}
        </Button>
        {exportError ? <span className="text-sm font-bold text-[#A85448]">{exportError}</span> : null}
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-[#A85448]/30 bg-[#A85448]/5 p-5">
        <div>
          <h3 className="font-bold text-[#A85448]">Delete account</h3>
          <p className="text-sm text-[#78786C]">
            This permanently deletes your account and all your practice history. This cannot be
            undone.
          </p>
        </div>
        <form action={delAction} className="flex flex-col gap-3">
          <label htmlFor="confirmEmail" className={labelClass}>
            Type <span className="font-mono normal-case">{email}</span> to confirm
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
            {delPending ? "Deleting..." : "Delete my account"}
          </Button>
        </form>
      </div>
    </Card>
  );
}
