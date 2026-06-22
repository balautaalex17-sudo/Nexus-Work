import { getTranslations } from "next-intl/server";
import { MockPicker } from "@/components/mock/MockPicker";

// Generating a paper (esp. the full mock) fans out several model calls; give the
// hosting function headroom beyond the default before it 504s.
export const maxDuration = 200;

export async function generateMetadata() {
  const t = await getTranslations("practice.meta");
  return { title: t("timedMock") };
}

export default function MockPage() {
  return <MockPicker />;
}
