import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "@/components/SettingsForm";
import { AccountSecurity } from "@/components/AccountSecurity";
import { AccountDataControls } from "@/components/AccountDataControls";
import { Section } from "@/components/ui/Section";
import { StartTour } from "@/components/tours/StartTour";
import { type Profile, type ProfilePreferences } from "@/lib/profile/types";

export default async function SettingsPage() {
  const t = await getTranslations("settings");
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) redirect("/login");
  const sessionEmail = (claimsData?.claims.email as string) ?? "";

  const { data: row } = await supabase
    .from("profiles")
    .select(
      "id, email, display_name, native_language, ui_language, target_exam, exam_date, cefr_level, preferences",
    )
    .eq("id", userId)
    .maybeSingle();

  const storedPrefs = (row?.preferences ?? {}) as ProfilePreferences;
  const profile: Profile = {
    id: userId,
    email: (row?.email as string) ?? sessionEmail,
    displayName: (row?.display_name as string | null) ?? null,
    nativeLanguage: (row?.native_language as string | null) ?? null,
    uiLanguage: (row?.ui_language as string) ?? "en",
    targetExam: (row?.target_exam as string | null) ?? null,
    examDate: (row?.exam_date as string | null) ?? null,
    cefrLevel: (row?.cefr_level as string | null) ?? null,
    preferences: {
      audio: { defaultPlaybackRate: storedPrefs.audio?.defaultPlaybackRate ?? 1 },
      language: {
        explanationsInNativeLanguage: storedPrefs.language?.explanationsInNativeLanguage ?? false,
      },
      // Must be threaded through: it carries onboarding state, topic,
      // contentLanguage, and up to 50 saved articles. Omitting it means
      // SettingsForm's save payload spreads `undefined` and the raw
      // upsert in updateProfileAction wipes the whole learn bag.
      learn: storedPrefs.learn,
      // `tours` is deliberately NOT threaded here — it is server-owned
      // (written only by markTourDoneAction) and updateProfileAction
      // preserves the DB's current value on every Settings save regardless
      // of what this profile snapshot carries.
    },
  };

  return (
    <Section maxWidth="lg" spacing="sm">
      <StartTour tours={["settings"]} />
      <header className="mb-6">
        <p className="eyebrow mb-2 text-[#5D7052]">{t("eyebrow")}</p>
        <h1 className="font-display text-3xl md:text-4xl text-[#2C2C24]">{t("title")}</h1>
        <p className="mt-2 text-[#676256]">{t("subtitle")}</p>
      </header>
      <div className="flex flex-col gap-6">
        <SettingsForm profile={profile} />
        <AccountSecurity />
        <AccountDataControls email={profile.email} />
      </div>
    </Section>
  );
}
