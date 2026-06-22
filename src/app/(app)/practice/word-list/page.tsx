import { getTranslations } from "next-intl/server";
import { WordListForm } from "@/components/content/WordListForm";

// Generating 8 contextual drills in parallel needs headroom beyond the default.
export const maxDuration = 200;

export async function generateMetadata() {
  const t = await getTranslations("practice.meta");
  return { title: t("wordList") };
}

export default function WordListPage() {
  return <WordListForm />;
}
