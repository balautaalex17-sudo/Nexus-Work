import { getTranslations } from "next-intl/server";
import { CustomTestBuilder } from "@/components/mock/CustomTestBuilder";
import { listCustomTestsAction, type SavedCustomTest } from "@/actions/customTests";
import { listClassesAction } from "@/actions/classes";
import type { ClassRow } from "@/lib/classroom/types";

export async function generateMetadata() {
  const t = await getTranslations("practice.meta");
  return { title: t("builder") };
}

export default async function CustomTestBuilderPage() {
  const [testsResult, classesResult] = await Promise.all([
    listCustomTestsAction(),
    listClassesAction(),
  ]);
  const savedTests: SavedCustomTest[] = "tests" in testsResult ? testsResult.tests : [];
  const classes: ClassRow[] = "classes" in classesResult ? classesResult.classes : [];
  return <CustomTestBuilder savedTests={savedTests} classes={classes} />;
}
