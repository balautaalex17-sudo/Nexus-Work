import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/Section";

export default async function Loading() {
  const t = await getTranslations("learn.reader");

  return (
    <Section maxWidth="2xl" className="!pt-8 pb-16 sm:!pt-12">
      <div className="mx-auto max-w-3xl" aria-busy="true">
        <div
          role="status"
          aria-live="polite"
          className="rounded-3xl border border-[#DED8CA] bg-white px-6 py-8 shadow-sm sm:px-10"
        >
          <div className="flex items-start gap-4">
            <span
              className="mt-1 size-3 shrink-0 rounded-full bg-[#E36F4F] motion-safe:animate-pulse"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold text-[#2C2C24]">
                {t("preparingCaption")}
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#676256]">{t("generationBody")}</p>
              <p className="mt-4 text-sm font-semibold text-[#2C2C24]">{t("stageSource")}</p>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
