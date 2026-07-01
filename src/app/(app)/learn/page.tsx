import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { ExploreFeed } from "@/components/learn/ExploreFeed";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Learn — Nexus Work" };

export default async function LearnHome({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  // ?tab=vocab deep-links straight to the Vocabulary tab (used by the section nav
  // on the Theory route so "Vocabulary" opens the feed on that tab).
  const { tab } = await searchParams;
  const initialTab = tab === "vocab" ? "vocab" : "discover";

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  // Search-first: every learner lands directly on the feed (no onboarding gate).
  // We read the saved topic + level only to seed the controls; an unset level
  // defaults to B1 in the feed (resolveLevel), and the first-load nudge invites
  // new learners to set a level / pick a topic (replacing what the gate forced).
  let initialTopic: string | undefined;
  let initialLevel: string | undefined;
  if (userId) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences, cefr_level")
      .eq("id", userId)
      .maybeSingle<{
        preferences: { learn?: { onboarded?: boolean; topic?: string } } | null;
        cefr_level: string | null;
      }>();
    initialTopic = prof?.preferences?.learn?.topic;
    initialLevel = prof?.cefr_level ?? undefined;
  }

  return (
    <div className="relative overflow-x-clip">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 360, top: "-8%", left: "-10%", opacity: 0.07, shape: 0 },
          { color: "#C18C5D", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      {/* Wider on desktop so the full-width feed grid has room; on phones the
          container is narrower than the cap, so the mobile layout is unchanged. */}
      <Section maxWidth="xl" className="!pt-6">
        <ExploreFeed initialTopic={initialTopic} initialLevel={initialLevel} initialTab={initialTab} />
      </Section>
    </div>
  );
}
