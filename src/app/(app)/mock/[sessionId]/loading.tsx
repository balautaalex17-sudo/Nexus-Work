import { getTranslations } from "next-intl/server";
import { LoadingIndicator } from "@/components/ui/LoadingIndicator";

export default async function MockSessionLoading() {
  const t = await getTranslations("errors");
  return (
    <div className="mx-auto mt-24 flex max-w-md flex-col items-center gap-3 px-6 text-center">
      <LoadingIndicator expectedMs={8000} />
      <p className="font-display text-xl text-[#2C2C24]">{t("loading.mock.title")}</p>
      <p className="text-sm text-[#676256]">{t("loading.mock.description")}</p>
    </div>
  );
}
