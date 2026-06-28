import { redirect } from "next/navigation";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { ExploreFeed } from "@/components/learn/ExploreFeed";
import { getEngagementAction } from "@/actions/teachingEngagement";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Learn — Nexus Work" };

export default async function LearnHome() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  let initialTopic: string | undefined;
  if (userId) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences, cefr_level")
      .eq("id", userId)
      .maybeSingle<{
        preferences: { learn?: { onboarded?: boolean; topic?: string } } | null;
        cefr_level: string | null;
      }>();
    const learn = prof?.preferences?.learn;
    // A truly-new learner (no Learn placement AND no level signal at all) is sent
    // to onboarding first (R15). Existing users (with a CEFR level) skip it.
    if (!learn?.onboarded && !prof?.cefr_level) redirect("/learn/onboarding");
    initialTopic = learn?.topic;
  }

  const eng = await getEngagementAction();
  const engagement = "engagement" in eng ? eng.engagement : null;

  return (
    <div className="relative overflow-x-clip">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 360, top: "-8%", left: "-10%", opacity: 0.07, shape: 0 },
          { color: "#C18C5D", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      <Section maxWidth="lg" className="!pt-6">
        <ExploreFeed
          streak={engagement?.streak ?? 0}
          atRisk={engagement?.atRisk ?? false}
          initialTopic={initialTopic}
        />
      </Section>
    </div>
  );
}
