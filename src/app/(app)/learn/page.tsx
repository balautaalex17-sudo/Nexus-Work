import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { ExploreFeed } from "@/components/learn/ExploreFeed";
import { createClient } from "@/lib/supabase/server";
import { contentLanguageForExam, isLearnLang, normalizeLearnLang } from "@/lib/teaching/language";
import { availableTopics, theoryListItems } from "@/lib/teaching/theory";
import { levelForLanguage } from "@/lib/teaching/articleProfiles";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("feed.metaTitle") };
}

export default async function LearnHome({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; topic?: string }>;
}) {
  // ?tab=vocab / ?tab=theory deep-link straight to that section (used by the
  // section nav on the standalone Theory route, and by a redirect from
  // /learn/theory, so those surfaces open the feed on the right in-page tab).
  // ?topic=X deep-links straight into the TOPIC portal (reader breadcrumbs and
  // tag chips address topic views by URL).
  const { tab, topic } = await searchParams;
  const initialTab = tab === "vocab" ? "vocab" : tab === "theory" ? "theory" : "discover";
  const linkedTopic =
    typeof topic === "string" && topic.trim() ? topic.trim().slice(0, 60) : undefined;

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  // Search-first: every learner lands directly on the feed (no onboarding gate).
  // We read the saved topic + level only to seed the controls; an unset level
  // defaults to B1 in the feed (resolveLevel), and the first-load nudge invites
  // new learners to set a level / pick a topic (replacing what the gate forced).
  let initialTopic: string | undefined;
  let initialLevel: string | undefined;
  let initialLevels: Record<string, string> = {};
  // The content language of the feed: the saved choice wins, else it defaults from
  // the target exam (DELE→es, DELF/DALF→fr, else English).
  let initialLanguage: string | undefined;
  if (userId) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences, cefr_level, target_exam")
      .eq("id", userId)
      .maybeSingle<{
        preferences: {
          learn?: {
            onboarded?: boolean;
            topic?: string;
            contentLanguage?: string;
            levelByLanguage?: Record<string, string>;
          };
        } | null;
        cefr_level: string | null;
        target_exam: string | null;
      }>();
    initialTopic = prof?.preferences?.learn?.topic;
    const savedLang = prof?.preferences?.learn?.contentLanguage;
    initialLanguage = isLearnLang(savedLang) ? savedLang : contentLanguageForExam(prof?.target_exam ?? null);
    initialLevels = prof?.preferences?.learn?.levelByLanguage ?? {};
    initialLevel = levelForLanguage(initialLanguage, initialLevels, prof?.cefr_level);
  }

  // The Theory notebook is shown in the learner's content language (French learners
  // get the French grammar notebook, English learners the English one). Filtered
  // server-side so only that language's light items reach the client.
  const learnLang = normalizeLearnLang(initialLanguage);

  return (
    <div className="relative overflow-x-clip">
      {/* Pixel-based top (not %) so the blob's core sits BELOW the container's
          top edge and its 64px blur feathers to ~zero exactly at that edge.
          A percentage top scales with the very tall page and lands the solid
          core on the clip line, which `overflow-hidden` cuts into a hard seam. */}
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 440, top: "56px", left: "-170px", opacity: 0.06, shape: 0 },
          { color: "#8F5E35", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      {/* Wider on desktop so the full-width feed grid has room; on phones the
          container is narrower than the cap, so the mobile layout is unchanged. */}
      <Section maxWidth="xl" className="!pt-6">
        <ExploreFeed
          initialTopic={linkedTopic ?? initialTopic}
          initialLevel={initialLevel}
          initialLevels={initialLevels}
          initialTab={initialTab}
          initialMode={linkedTopic ? "topic" : undefined}
          initialLanguage={initialLanguage}
          theoryItems={theoryListItems(learnLang)}
          theoryTopics={availableTopics(learnLang)}
        />
      </Section>
    </div>
  );
}
