import { redirect } from "next/navigation";
import { LanguageOnboarding } from "@/components/onboarding/LanguageOnboarding";
import { isKnownLanguageCode } from "@/lib/profile/languages";
import { createClient } from "@/lib/supabase/server";

export default async function LanguageOnboardingPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (error || !userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("native_language")
    .eq("id", userId)
    .maybeSingle<{ native_language: string | null }>();

  if (isKnownLanguageCode(profile?.native_language)) {
    redirect("/dashboard");
  }

  return <LanguageOnboarding />;
}
