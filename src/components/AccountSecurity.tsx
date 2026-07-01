"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { changePasswordAction, signOutEverywhereAction } from "@/actions/account";
import { type AuthState } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const initialState: AuthState = {};
const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#78786C]";

export function AccountSecurity() {
  const t = useTranslations("settings");
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  return (
    <Card shapeIndex={2} className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-xl text-[#2C2C24]">{t("account.security.heading")}</h2>
        <p className="text-sm text-[#78786C]">{t("account.security.body")}</p>
      </div>

      <form action={formAction} className="flex flex-col gap-5">
        <div>
          <label htmlFor="currentPassword" className={labelClass}>
            {t("account.security.current")}
          </label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className={labelClass}>
              {t("account.security.new")}
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className={labelClass}>
              {t("account.security.confirm")}
            </label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
        </div>
        {state.error ? (
          <p className="rounded-3xl border border-[#A85448]/20 bg-[#A85448]/10 px-5 py-3 text-sm font-semibold text-[#A85448]">
            {state.error}
          </p>
        ) : null}
        {state.message ? (
          <p className="rounded-3xl border border-[#5D7052]/20 bg-[#5D7052]/10 px-5 py-3 text-sm font-semibold text-[#5D7052]">
            {state.message}
          </p>
        ) : null}
        <Button type="submit" disabled={pending} variant="outline" size="sm" className="self-start">
          {pending ? t("account.security.updating") : t("account.security.update")}
        </Button>
      </form>

      <form action={signOutEverywhereAction} className="border-t border-[#DED8CF]/60 pt-5">
        <Button type="submit" variant="ghost" size="sm">
          {t("account.security.signOutAll")}
        </Button>
      </form>
    </Card>
  );
}
