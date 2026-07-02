import { getTranslations } from "next-intl/server";
import { KangarooLoader } from "@/components/ui/KangarooLoader";

export default async function MockSessionLoading() {
  const t = await getTranslations("errors");
  return (
    <div className="mx-auto mt-24 flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <KangarooLoader size={116} expectedMs={8000} />
      <p className="font-display text-xl text-[#2C2C24]">{t("loading.mock.title")}</p>
      <p className="text-sm text-[#78786C]">{t("loading.mock.description")}</p>
    </div>
  );
}
