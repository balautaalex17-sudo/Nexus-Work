"use client";

import { EyeIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useActionState, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { AuthState } from "@/app/(auth)/actions";

type AuthAction = (state: AuthState, formData: FormData) => Promise<AuthState>;

interface AuthFormProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  action: AuthAction;
  next?: string;
  notice?: string;
  noticeTone?: "neutral" | "error";
  passwordAutoComplete?: string;
  requiresPasswordConfirmation?: boolean;
}

const initialState: AuthState = {};

export function AuthForm({
  title,
  subtitle,
  submitLabel,
  action,
  next,
  notice,
  noticeTone = "neutral",
  passwordAutoComplete = "current-password",
  requiresPasswordConfirmation = false,
}: AuthFormProps) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(action, initialState);
  const [passwordsVisible, setPasswordsVisible] = useState(false);
  const [confirmationTouched, setConfirmationTouched] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const passwordType = requiresPasswordConfirmation && passwordsVisible ? "text" : "password";
  const errorNoticeClass =
    "rounded-3xl border border-[#A85448]/20 bg-[#A85448]/10 px-5 py-4 text-sm font-semibold leading-relaxed text-[#A85448]";
  const successNoticeClass =
    "rounded-3xl border border-[#5D7052]/20 bg-[#5D7052]/10 px-5 py-4 text-sm font-semibold leading-relaxed text-[#5D7052]";

  function validatePasswordMatch(showError: boolean) {
    const password = passwordRef.current?.value ?? "";
    const confirmation = confirmPasswordRef.current?.value ?? "";
    const mismatch = confirmation.length > 0 && password !== confirmation;

    confirmPasswordRef.current?.setCustomValidity(mismatch ? t("form.passwordMismatch") : "");
    setPasswordMismatch(showError && mismatch);
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-[#2C2C24] mb-3">
        {title}
      </h1>
      <p className="text-[#676256] mb-8">{subtitle ?? t("form.subtitle")}</p>
      <form action={formAction} className="flex flex-col gap-5">
        {next ? <input type="hidden" name="next" value={next} /> : null}
        {notice ? (
          <p className={noticeTone === "error" ? errorNoticeClass : successNoticeClass}>
            {notice}
          </p>
        ) : null}
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-bold uppercase tracking-wider text-[#676256] mb-2 ml-5"
          >
            {t("form.email")}
          </label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-xs font-bold uppercase tracking-wider text-[#676256] mb-2 ml-5"
          >
            {t("form.password")}
          </label>
          <Input
            ref={passwordRef}
            id="password"
            name="password"
            type={passwordType}
            required
            autoComplete={passwordAutoComplete}
            onChange={() => validatePasswordMatch(confirmationTouched)}
          />
        </div>
        {requiresPasswordConfirmation ? (
          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-bold uppercase tracking-wider text-[#676256] mb-2 ml-5"
            >
              {t("form.confirmPassword")}
            </label>
            <Input
              ref={confirmPasswordRef}
              id="confirmPassword"
              name="confirmPassword"
              type={passwordType}
              required
              autoComplete="new-password"
              aria-invalid={passwordMismatch}
              aria-describedby={passwordMismatch ? "confirmPasswordError" : undefined}
              onChange={() => validatePasswordMatch(confirmationTouched)}
              onBlur={() => {
                setConfirmationTouched(true);
                validatePasswordMatch(true);
              }}
              onInvalid={() => validatePasswordMatch(true)}
            />
            <div className="mt-1 min-h-5" aria-live="polite">
              {passwordMismatch ? (
                <p id="confirmPasswordError" className="px-5 text-sm font-semibold text-[#A85448]">
                  {t("form.passwordMismatch")}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              aria-controls="password confirmPassword"
              aria-pressed={passwordsVisible}
              onClick={() => setPasswordsVisible((visible) => !visible)}
              className="ml-auto flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-bold text-[#5D7052] outline-none transition-colors hover:bg-[#5D7052]/10 focus-visible:ring-2 focus-visible:ring-[#5D7052]/40 focus-visible:ring-offset-2"
            >
              <HugeiconsIcon
                icon={passwordsVisible ? ViewOffIcon : EyeIcon}
                size={18}
                strokeWidth={2}
                aria-hidden
              />
              {passwordsVisible ? t("form.hidePasswords") : t("form.showPasswords")}
            </button>
          </div>
        ) : null}
        {state.error ? <p className={errorNoticeClass}>{state.error}</p> : null}
        {state.message ? <p className={successNoticeClass}>{state.message}</p> : null}
        <Button type="submit" disabled={pending} size="lg" className="w-full mt-2">
          {pending ? t("form.pleaseWait") : submitLabel}
        </Button>
      </form>
    </div>
  );
}
