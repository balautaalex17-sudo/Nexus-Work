import { getTranslations } from "next-intl/server";
import { FromTextForm } from "@/components/content/FromTextForm";

// Generation from the pasted passage needs headroom beyond the default timeout.
export const maxDuration = 200;

export async function generateMetadata() {
  const t = await getTranslations("practice.meta");
  return { title: t("fromText") };
}

export default function FromTextPage() {
  return <FromTextForm />;
}
