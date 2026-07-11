import { notFound } from "next/navigation";
import { Section } from "@/components/ui/Section";
import { PerfDashboard } from "@/components/dev/PerfDashboard";
import { createClient } from "@/lib/supabase/server";

// Dev-only local perf tester dashboard, locked to a single account. 404s in
// production and for every other login; the underlying store is also gated.
export const metadata = { title: "Perf tester" };

const PERF_EMAIL = "test@nexuswork.app";

export default async function DevPerfPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.email !== PERF_EMAIL) notFound();

  return (
    <Section maxWidth="xl" spacing="sm">
      <PerfDashboard />
    </Section>
  );
}
