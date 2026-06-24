import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { logoutAction } from "@/app/(auth)/actions";
import { PaperShell } from "@/components/PaperShell";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { Button } from "@/components/ui/Button";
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
    { href: "/classes", label: t("classes") },
  ];

  return (
    <PaperShell
      links={navLinks}
      candidateEmail={data.claims.email ?? ""}
      leftSlot={<SettingsNavButton />}
      rightSlot={
        <form action={logoutAction}>
          {/* Icon-only on phones (keeps room for the brand wordmark in the slim
              mobile top bar); icon + label from sm up. */}
          <Button type="submit" variant="ghost" size="sm" aria-label={tc("logOut")}>
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="hidden sm:inline">{tc("logOut")}</span>
          </Button>
        </form>
      }
    >
      <InstallPrompt />
      {children}
    </PaperShell>
  );
}
