import { HugeiconsIcon } from "@hugeicons/react";
import Logout01Icon from "@hugeicons/core-free-icons/Logout01Icon";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { logoutAction } from "@/app/(auth)/actions";
import { PaperShell } from "@/components/PaperShell";
import { Button } from "@/components/ui/Button";
import { SettingsNavButton } from "@/components/ui/SettingsNavButton";
import { NavPerfTracker } from "@/components/dev/NavPerfTracker";
import { DevPerfPill } from "@/components/dev/DevPerfPill";
import { PerfMetricsCollector } from "@/components/dev/PerfMetricsCollector";
import { TourProvider } from "@/components/tours/TourProvider";
import { HelpButton } from "@/components/tours/HelpButton";
import { ScrollTopOnNav } from "@/components/ui/ScrollTopOnNav";
import { isKnownLanguageCode } from "@/lib/profile/languages";
import { createClient } from "@/lib/supabase/server";

// Local perf tester: instrument in-app timing. Only in the tree in dev AND only
// for the allowed account (test@nexuswork.app) — stripped from prod builds and
// invisible/inert for every other login.
const DEV = process.env.NODE_ENV !== "production";
const PERF_EMAIL = "test@nexuswork.app";

// Shared shell for the whole signed-in app (dashboard + practice). Keeping a
// single layout means the nav shell stays mounted while navigating between
// sections, so switching tabs only swaps the page content instead of
// remounting the shell and re-running auth.
//
// Auth uses getClaims() (verifies the JWT locally) instead of getUser(), which
// would add a network round-trip to Supabase on every navigation. Middleware
// already validates the session before the request reaches here.
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/login");
  const userId = data.claims.sub;
  if (!userId) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("native_language")
    .eq("id", userId)
    .maybeSingle<{ native_language: string | null }>();
  const shouldWelcomeLanguage = !isKnownLanguageCode(profile?.native_language);
  if (shouldWelcomeLanguage) redirect("/onboarding/language");

  // Settings is account-level, so it sits as a gear button beside the brand
  // (leftSlot), not among the feature tabs. Nav labels come from the active
  // locale's catalog.
  const perfOn = DEV && data.claims.email === PERF_EMAIL;

  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const navLinks = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/practice", label: t("practice") },
    { href: "/dashboard/mistakes", label: t("mistakes") },
    { href: "/learn", label: t("learn") },
    { href: "/classes", label: t("classes") },
  ];

  return (
    <TourProvider>
      <ScrollTopOnNav />
      <PaperShell
        links={navLinks}
        candidateEmail={data.claims.email ?? ""}
        leftSlot={<SettingsNavButton />}
        rightSlot={
          <>
            <HelpButton />
            <form action={logoutAction}>
              {/* Icon-only on phones (keeps room for the brand wordmark in the slim
                  mobile top bar); icon + label from sm up. */}
              <Button type="submit" variant="ghost" size="sm" aria-label={tc("logOut")}>
                <HugeiconsIcon icon={Logout01Icon} size={18} aria-hidden />
                <span className="hidden sm:inline">{tc("logOut")}</span>
              </Button>
            </form>
          </>
        }
      >
        {perfOn && <NavPerfTracker />}
        {perfOn && <DevPerfPill />}
        {perfOn && <PerfMetricsCollector />}
        {children}
      </PaperShell>
    </TourProvider>
  );
}
