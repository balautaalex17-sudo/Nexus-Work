import { getTranslations } from "next-intl/server";
import { CustomTestBuilder } from "@/components/mock/CustomTestBuilder";
import { listCustomTestsAction, type SavedCustomTest } from "@/actions/customTests";

export async function generateMetadata() {
  const t = await getTranslations("practice.meta");
  return { title: t("builder") };
}

export default async function CustomTestBuilderPage() {
  const result = await listCustomTestsAction();
  const savedTests: SavedCustomTest[] = "tests" in result ? result.tests : [];
  return <CustomTestBuilder savedTests={savedTests} />;
}
