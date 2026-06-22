import { WordListForm } from "@/components/content/WordListForm";

// Generating 8 contextual drills in parallel needs headroom beyond the default.
export const maxDuration = 200;
export const metadata = { title: "Drill your own words" };

export default function WordListPage() {
  return <WordListForm />;
}
