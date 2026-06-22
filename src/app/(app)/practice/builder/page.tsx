import { CustomTestBuilder } from "@/components/mock/CustomTestBuilder";
import { listCustomTestsAction, type SavedCustomTest } from "@/actions/customTests";

export const metadata = { title: "Custom test builder" };

export default async function CustomTestBuilderPage() {
  const result = await listCustomTestsAction();
  const savedTests: SavedCustomTest[] = "tests" in result ? result.tests : [];
  return <CustomTestBuilder savedTests={savedTests} />;
}
