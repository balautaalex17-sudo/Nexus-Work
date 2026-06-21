import { redirect } from "next/navigation";
import { logoutAction } from "@/app/(auth)/actions";
import { PaperShell } from "@/components/PaperShell";
import { Button } from "@/components/ui/Button";
import { SettingsNavButton } from "@/components/ui/SettingsNavButton";
import { createClient } from "@/lib/supabase/server";

// Settings is account-level, so it sits as a gear button beside the brand
// (passed as leftSlot below), not among the feature tabs.
const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/today", label: "Today" },
  { href: "/dashboard/diagnostics", label: "Diagnostics" },
  { href: "/practice", label: "Practice" },
  { href: "/dashboard/mistakes", label: "Mistakes" },
];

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

  return (
    <PaperShell
      links={NAV_LINKS}
      candidateEmail={data.claims.email ?? ""}
      leftSlot={<SettingsNavButton />}
      rightSlot={
        <form action={logoutAction}>
          <Button type="submit" variant="ghost" size="sm">
            Log out
          </Button>
        </form>
      }
    >
      {children}
    </PaperShell>
  );
}
