"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { updateProfileAction } from "@/actions/profile";
import { type Profile, type ProfileUpdateInput } from "@/lib/profile/types";
import { SUPPORTED_LOCALES, LOCALE_NATIVE_NAMES } from "@/i18n/config";
import { DEFAULT_DAILY_SAVE_LIMIT } from "@/lib/teaching/feedTypes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#676256]";
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8]";

function SectionBlock({
  title,
  hint,
  children,
  dataTour,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  dataTour?: string;
}) {
  return (
    <div className="flex flex-col gap-4" data-tour={dataTour}>
      <div>
        <h2 className="font-display text-xl text-[#2C2C24]">{title}</h2>
        {hint ? <p className="text-sm text-[#676256]">{hint}</p> : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </div>
  );
}

export function SettingsForm({ profile }: { profile: Profile }) {
  const t = useTranslations("settings");
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [uiLanguage, setUiLanguage] = useState(profile.uiLanguage ?? "en");
  const [explainNative, setExplainNative] = useState(
    profile.preferences.language?.explanationsInNativeLanguage ?? false,
  );
  const [dailySaveLimit, setDailySaveLimit] = useState(
    profile.preferences.learn?.dailySaveLimit ?? DEFAULT_DAILY_SAVE_LIMIT,
  );
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    setFeedback(null);
    const input: ProfileUpdateInput = {
      displayName: displayName.trim() || null,
      uiLanguage,
      preferences: {
        language: { explanationsInNativeLanguage: explainNative },
        learn: { ...profile.preferences.learn, dailySaveLimit },
        // `tours` intentionally omitted: it is server-owned (written only by
        // markTourDoneAction) and updateProfileAction preserves the DB's
        // current value on every save, so a stale client snapshot here would
        // never be honored anyway.
      },
    };
    startTransition(async () => {
      const result = await updateProfileAction(input);
      if ("error" in result) setFeedback({ ok: false, text: result.error });
      else setFeedback({ ok: true, text: t("saved") });
    });
  };

  return (
    <Card shapeIndex={1} className="flex flex-col gap-8">
      <SectionBlock title={t("profile.title")} hint={t("profile.hint")} dataTour="settings-profile">
        <div className="sm:col-span-2">
          <label htmlFor="displayName" className={labelClass}>
            {t("profile.displayName")}
          </label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            placeholder={t("profile.displayNamePlaceholder")}
          />
        </div>
      </SectionBlock>

      <SectionBlock title={t("language.title")} hint={t("language.hint")} dataTour="settings-languages">
        <div>
          <label htmlFor="uiLanguage" className={labelClass}>
            {t("interfaceLanguage")}
          </label>
          <select
            id="uiLanguage"
            className={selectClass}
            value={uiLanguage}
            onChange={(e) => setUiLanguage(e.target.value)}
          >
            {SUPPORTED_LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_NATIVE_NAMES[code]}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-3 self-end pb-3 sm:col-span-1 max-md:min-h-11 max-md:items-center max-md:py-1">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#5D7052] max-md:h-6 max-md:w-6"
            checked={explainNative}
            onChange={(e) => setExplainNative(e.target.checked)}
          />
          <span className="text-sm text-[#2C2C24]">{t("language.explanationsInNative")}</span>
        </label>
      </SectionBlock>

      <SectionBlock title={t("vocab.title")} hint={t("vocab.hint")} dataTour="settings-learning">
        <div>
          <label htmlFor="dailySaveLimit" className={labelClass}>
            {t("vocab.dailyLimit")}
          </label>
          <Input
            id="dailySaveLimit"
            type="number"
            min={1}
            max={50}
            step={1}
            value={dailySaveLimit}
            onChange={(e) =>
              setDailySaveLimit(Math.min(50, Math.max(1, Math.round(Number(e.target.value) || 1))))
            }
          />
        </div>
      </SectionBlock>

      {/* Sticky on mobile so Save is always reachable above the bottom tab bar
          (same offset+z-order as PracticeSelectorForm); static on desktop. */}
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 -mb-4 mt-2 flex items-center gap-4 border-t border-[#E6DCCD] bg-[#fdfcf8]/90 px-4 py-3 backdrop-blur-md md:static md:mx-0 md:mb-0 md:mt-0 md:border-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? t("saving") : t("save")}
        </Button>
        {feedback ? (
          <span
            className={
              feedback.ok ? "text-sm font-bold text-[#5D7052]" : "text-sm font-bold text-[#A85448]"
            }
          >
            {feedback.text}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
