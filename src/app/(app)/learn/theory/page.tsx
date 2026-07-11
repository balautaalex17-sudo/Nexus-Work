import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { TheoryList } from "@/components/learn/TheoryList";
import { availableTopics, theoryListItems } from "@/lib/teaching/theory";
import { createClient } from "@/lib/supabase/server";
import { contentLanguageForExam, isLearnLang, normalizeLearnLang } from "@/lib/teaching/language";

export async function generateMetadata() {
  const t = await getTranslations("learn");
  return { title: t("theory.metaTitle") };
}

export default async function TheoryPage() {
  // Show the notebook in the learner's CONTENT language (French learners get the
  // French grammar notebook, English learners the English one). Resolved the same
  // way as the feed: the saved choice wins, else it defaults from the target exam.
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  let lang = "en";
  if (userId) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences, target_exam")
      .eq("id", userId)
      .maybeSingle<{
        preferences: { learn?: { contentLanguage?: string } } | null;
        target_exam: string | null;
      }>();
    const savedLang = prof?.preferences?.learn?.contentLanguage;
    lang = isLearnLang(savedLang) ? savedLang : contentLanguageForExam(prof?.target_exam ?? null);
  }
  const learnLang = normalizeLearnLang(lang);

  // Match the feed's chrome EXACTLY — same wrapper + BlobField background and the
  // same `xl` column width — so moving between Discover/Vocabulary (in-page tabs)
  // and Theory (its own route) doesn't shift the shared section-tab control. The
  // feed is `xl`; Theory must be too, or the centered column narrows and the
  // left-aligned tabs jump inward on desktop.
  return (
    <div className="relative overflow-x-clip">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 360, top: "-8%", left: "-10%", opacity: 0.07, shape: 0 },
          { color: "#8F5E35", size: 300, bottom: "10%", right: "-8%", opacity: 0.07, shape: 2 },
        ]}
      />
      <Section maxWidth="xl" className="!pt-6">
        <TheoryList items={theoryListItems(learnLang)} topics={availableTopics(learnLang)} lang={learnLang} />
      </Section>
    </div>
  );
}
