import { getTranslations } from "next-intl/server";
import { SessionFlow } from "@/components/learn/SessionFlow";

export async function generateMetadata() {
  const t = await getTranslations("learn.session");
  return { title: t("pageTitle") };
}

export default function SessionPage() {
  return <SessionFlow />;
}
