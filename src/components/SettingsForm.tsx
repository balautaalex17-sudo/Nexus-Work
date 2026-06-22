"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { updateProfileAction } from "@/actions/profile";
import {
  LANGUAGES,
  CEFR_LEVELS,
  type CefrLevel,
  type Profile,
  type ProfileUpdateInput,
} from "@/lib/profile/types";
import { SUPPORTED_LOCALES, LOCALE_NATIVE_NAMES } from "@/i18n/config";
import { type Exam } from "@/lib/exercises/types";
import { EXAM_ORDER, EXAM_REGISTRY } from "@/lib/exams/registry";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#78786C]";
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8]";

function SectionBlock({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-xl text-[#2C2C24]">{title}</h2>
        {hint ? <p className="text-sm text-[#78786C]">{hint}</p> : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </div>
  );
}

export function SettingsForm({ profile }: { profile: Profile }) {
  const t = useTranslations("settings");
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [nativeLanguage, setNativeLanguage] = useState(profile.nativeLanguage ?? "");
  const [cefrLevel, setCefrLevel] = useState(profile.cefrLevel ?? "");
  const [targetExam, setTargetExam] = useState(profile.targetExam ?? "");
  const [examDate, setExamDate] = useState(profile.examDate ?? "");
  const [uiLanguage, setUiLanguage] = useState(profile.uiLanguage ?? "en");
  const [explainNative, setExplainNative] = useState(
    profile.preferences.language?.explanationsInNativeLanguage ?? false,
  );
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const save = () => {
    setFeedback(null);
    const input: ProfileUpdateInput = {
      displayName: displayName.trim() || null,
      nativeLanguage: nativeLanguage || null,
      uiLanguage,
      targetExam: (targetExam || null) as Exam | null,
      examDate: examDate || null,
      cefrLevel: (cefrLevel || null) as CefrLevel | null,
      preferences: {
        language: { explanationsInNativeLanguage: explainNative },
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
      <SectionBlock title={t("profile.title")} hint={t("profile.hint")}>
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
        <div>
          <label htmlFor="nativeLanguage" className={labelClass}>
            {t("profile.nativeLanguage")}
          </label>
          <select
            id="nativeLanguage"
            className={selectClass}
            value={nativeLanguage}
            onChange={(e) => setNativeLanguage(e.target.value)}
          >
            <option value="">{t("notSet")}</option>
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cefrLevel" className={labelClass}>
            {t("profile.cefrLevel")}
          </label>
          <select
            id="cefrLevel"
            className={selectClass}
            value={cefrLevel}
            onChange={(e) => setCefrLevel(e.target.value)}
          >
            <option value="">{t("notSet")}</option>
            {CEFR_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
      </SectionBlock>

      <SectionBlock title={t("study.title")} hint={t("study.hint")}>
        <div>
          <label htmlFor="targetExam" className={labelClass}>
            {t("study.targetExam")}
          </label>
          <select
            id="targetExam"
            className={selectClass}
            value={targetExam}
            onChange={(e) => setTargetExam(e.target.value)}
          >
            <option value="">{t("notSet")}</option>
            {EXAM_ORDER.map((code) => (
              <option key={code} value={code}>
                {EXAM_REGISTRY[code].display.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="examDate" className={labelClass}>
            {t("study.examDate")}
          </label>
          <Input
            id="examDate"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
        </div>
      </SectionBlock>

      <SectionBlock title={t("language.title")} hint={t("language.hint")}>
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
        <label className="flex items-center gap-3 self-end pb-3 sm:col-span-1">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#5D7052]"
            checked={explainNative}
            onChange={(e) => setExplainNative(e.target.checked)}
          />
          <span className="text-sm text-[#2C2C24]">{t("language.explanationsInNative")}</span>
        </label>
      </SectionBlock>

      <div className="flex items-center gap-4">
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
