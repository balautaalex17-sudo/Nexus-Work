"use client";

import { useState, useTransition } from "react";
import { updateProfileAction } from "@/actions/profile";
import {
  NATIVE_LANGUAGES,
  CEFR_LEVELS,
  UI_LANGUAGES,
  type CefrLevel,
  type Profile,
  type ProfileUpdateInput,
} from "@/lib/profile/types";
import { EXAM_CODES, type Exam } from "@/lib/exercises/types";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const labelClass = "mb-2 ml-5 block text-xs font-bold uppercase tracking-wider text-[#78786C]";
const selectClass =
  "h-12 w-full rounded-full border border-[#DED8CF] bg-white/60 px-5 text-sm text-[#2C2C24] outline-none transition-all duration-200 focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF8]";

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5];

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
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [nativeLanguage, setNativeLanguage] = useState(profile.nativeLanguage ?? "");
  const [cefrLevel, setCefrLevel] = useState(profile.cefrLevel ?? "");
  const [targetExam, setTargetExam] = useState(profile.targetExam ?? "");
  const [examDate, setExamDate] = useState(profile.examDate ?? "");
  const [uiLanguage, setUiLanguage] = useState(profile.uiLanguage ?? "en");
  const [speed, setSpeed] = useState(profile.preferences.audio?.defaultPlaybackRate ?? 1);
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
      uiLanguage: "en",
      targetExam: (targetExam || null) as Exam | null,
      examDate: examDate || null,
      cefrLevel: (cefrLevel || null) as CefrLevel | null,
      preferences: {
        audio: { defaultPlaybackRate: speed },
        language: { explanationsInNativeLanguage: explainNative },
      },
    };
    startTransition(async () => {
      const result = await updateProfileAction(input);
      if ("error" in result) setFeedback({ ok: false, text: result.error });
      else setFeedback({ ok: true, text: "Settings saved." });
    });
  };

  return (
    <Card shapeIndex={1} className="flex flex-col gap-8">
      <SectionBlock title="Profile" hint="How we address you and tailor explanations.">
        <div className="sm:col-span-2">
          <label htmlFor="displayName" className={labelClass}>
            Display name
          </label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            placeholder="Your name"
          />
        </div>
        <div>
          <label htmlFor="nativeLanguage" className={labelClass}>
            Native language
          </label>
          <select
            id="nativeLanguage"
            className={selectClass}
            value={nativeLanguage}
            onChange={(e) => setNativeLanguage(e.target.value)}
          >
            <option value="">Not set</option>
            {NATIVE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="cefrLevel" className={labelClass}>
            Current level (CEFR)
          </label>
          <select
            id="cefrLevel"
            className={selectClass}
            value={cefrLevel}
            onChange={(e) => setCefrLevel(e.target.value)}
          >
            <option value="">Not set</option>
            {CEFR_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
      </SectionBlock>

      <SectionBlock title="Study" hint="Your target exam and date (used by upcoming study planning).">
        <div>
          <label htmlFor="targetExam" className={labelClass}>
            Target exam
          </label>
          <select
            id="targetExam"
            className={selectClass}
            value={targetExam}
            onChange={(e) => setTargetExam(e.target.value)}
          >
            <option value="">Not set</option>
            {EXAM_CODES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="examDate" className={labelClass}>
            Exam date
          </label>
          <Input
            id="examDate"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />
        </div>
      </SectionBlock>

      <SectionBlock title="Audio" hint="Default playback speed for listening exercises.">
        <div>
          <label htmlFor="speed" className={labelClass}>
            Default playback speed
          </label>
          <select
            id="speed"
            className={selectClass}
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            {PLAYBACK_SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </div>
      </SectionBlock>

      <SectionBlock title="Language" hint="Interface language and where explanations appear.">
        <div>
          <label htmlFor="uiLanguage" className={labelClass}>
            Interface language
          </label>
          <select
            id="uiLanguage"
            className={selectClass}
            value={uiLanguage}
            onChange={(e) => setUiLanguage(e.target.value)}
          >
            {UI_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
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
          <span className="text-sm text-[#2C2C24]">Show explanations in my native language</span>
        </label>
      </SectionBlock>

      <div className="flex items-center gap-4">
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Saving..." : "Save settings"}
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
