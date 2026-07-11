import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";
import { startConversationAction } from "@/actions/teachingConversation";
import { TalkRunner } from "@/components/learn/TalkRunner";

export async function generateMetadata() {
  const t = await getTranslations("learn.conversation");
  return { title: t("pageTitle") };
}
// A live spoken conversation (mic + Azure TTS/STT round-trips per turn).
export const maxDuration = 120;

export default async function TalkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await startConversationAction(id);
  if ("error" in res) notFound();
  return (
    <Section maxWidth="lg" className="!pt-4">
      <TalkRunner seed={res.seed} />
    </Section>
  );
}
