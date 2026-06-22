import { notFound, redirect } from "next/navigation";
import { getMockSessionAction } from "@/actions/mock";
import { MockRunner } from "@/components/mock/MockRunner";

// submitMockPaperAction (invoked from the runner) generates the next paper, so
// this route needs headroom beyond the default function timeout.
export const maxDuration = 200;

interface MockSessionPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function MockSessionPage({ params }: MockSessionPageProps) {
  const { sessionId } = await params;
  const session = await getMockSessionAction({ sessionId });
  if ("error" in session) notFound();
  if (session.status === "submitted") redirect(`/mock/${sessionId}/results`);
  if (session.status === "abandoned") redirect("/practice");
  // Key on stepIndex so advancing to the next paper remounts the runner fresh.
  return <MockRunner key={session.progress.stepIndex} session={session} />;
}
