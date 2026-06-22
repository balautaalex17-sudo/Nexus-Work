import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { logoutAction } from "@/app/(auth)/actions";
import { PaperShell } from "@/components/PaperShell";
import { Button } from "@/components/ui/Button";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { SettingsNavButton } from "@/components/ui/SettingsNavButton";
import { createClient } from "@/lib/supabase/server";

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

  // Settings is account-level, so it sits as a gear button beside the brand
  // (leftSlot), not among the feature tabs. Nav labels come from the active
  // locale's catalog.
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const navLinks = [
    { href: "/dashboard", label: t("home") },
    { href: "/dashboard/today", label: t("focus") },
    { href: "/dashboard/diagnostics", label: t("progress") },
    { href: "/practice", label: t("practice") },
    { href: "/dashboard/mistakes", label: t("mistakes") },
  ];

  return (
    <PaperShell
      links={navLinks}
      candidateEmail={data.claims.email ?? ""}
      leftSlot={<SettingsNavButton />}
      rightSlot={
        <>
          <LanguageSwitcher />
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="sm">
              {tc("logOut")}
            </Button>
          </form>
        </>
      }
    >
      {children}
    </PaperShell>
  );
}
