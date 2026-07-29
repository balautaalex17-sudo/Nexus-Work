"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { BlobField } from "@/components/ui/BlobField";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { CountUp } from "@/components/landing/CountUp";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { FreshMarquee } from "@/components/landing/FreshMarquee";
import { LearnShowcase } from "@/components/landing/learn-demo/LearnShowcase";
import { Reveal } from "@/components/landing/Reveal";
import { SpeakingShowcase } from "@/components/landing/SpeakingShowcase";
import { StickyCta } from "@/components/landing/StickyCta";

const STATS: { value: number | string; suffix?: string; key: string; color: string }[] = [
  { value: 10, key: "exams", color: "#5D7052" },
  { value: 4, key: "languages", color: "#8F5E35" },
  { value: 4, key: "skills", color: "#183F73" },
  { value: "A1–C2", key: "levels", color: "#5D7052" },
];

function ArrowIcon() {
  return <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} aria-hidden />;
}

export function LandingTailContent() {
  const t = useTranslations("landing");

  return (
    <>
      <Section maxWidth="2xl" tone="stone" spacing="default">
        <Reveal className="mb-10 md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("speaking.eyebrow")}</p>
          <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("speaking.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <SpeakingShowcase />
        </Reveal>
      </Section>

      <Section maxWidth="3xl" spacing="sm">
        <LearnShowcase />
      </Section>

      <Section maxWidth="xl" tone="moss" spacing="lg">
        <Reveal className="text-center">
          <p className="mx-auto max-w-3xl font-display text-xl font-semibold leading-snug tracking-tight md:text-[1.75rem]">
            {t("differentiator.text")}
          </p>
        </Reveal>
      </Section>

      <Section maxWidth="3xl" spacing="sm">
        <Reveal className="mb-6 text-center">
          <p className="eyebrow">{t("marquee.eyebrow")}</p>
        </Reveal>
        <FreshMarquee />
      </Section>

      <Section maxWidth="xl" spacing="default">
        <Reveal>
          <div className="grid grid-cols-2 gap-6 rounded-[2rem] border border-[#E6DCCD] bg-[#FEFEFA] px-6 py-10 md:grid-cols-4 md:gap-8 md:px-12 md:py-12">
            {STATS.map((stat) => (
              <div key={stat.key} className="text-center">
                <p className="font-display text-3xl font-bold md:text-4xl" style={{ color: stat.color }}>
                  {typeof stat.value === "number" ? (
                    <CountUp value={stat.value} suffix={stat.suffix} />
                  ) : (
                    stat.value
                  )}
                </p>
                <p className="mt-2 text-sm font-bold text-[#2C2C24]">{t(`stats.${stat.key}.label`)}</p>
                <p className="text-xs text-[#6E6A5B]">{t(`stats.${stat.key}.sub`)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </Section>

      <Section maxWidth="xl" spacing="default">
        <Reveal className="mb-10 text-center md:mb-14">
          <p className="eyebrow mb-3 md:mb-4">{t("faq.eyebrow")}</p>
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("faq.heading")}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <FaqAccordion />
        </Reveal>
      </Section>

      <Section maxWidth="2xl" spacing="lg" className="overflow-hidden">
        <BlobField
          animate
          blobs={[
            { shape: 4, color: "#5D7052", size: 460, top: "-120px", right: "-120px", opacity: 0.16 },
            { shape: 1, color: "#8F5E35", size: 360, bottom: "-160px", left: "-100px", opacity: 0.16 },
          ]}
        />
        <Reveal className="text-center">
          <p className="eyebrow mb-3 md:mb-4">{t("cta.eyebrow")}</p>
          <h2 className="mx-auto mb-5 max-w-2xl font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:mb-6 md:text-4xl">
            {t.rich("cta.heading", {
              br: () => <br />,
              accent: (chunks) => <span className="text-[#5D7052]">{chunks}</span>,
            })}
          </h2>
          <p className="lede mx-auto mb-8 max-w-xl md:mb-10">{t("cta.lede")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup" prefetch={false}>
              <Button size="lg">
                {t("cta.startFirstPaper")}
                <ArrowIcon />
              </Button>
            </Link>
            <Link href="/login" prefetch={false}>
              <Button variant="ghost" size="lg">
                {t("cta.haveAccount")}
              </Button>
            </Link>
          </div>
        </Reveal>
        <Reveal delay={0.12} className="mt-14">
          <p className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-display text-[15px] font-semibold tracking-wide text-[#BBB4A6]">
            {["KET", "PET", "FCE", "CAE", "CPE", "IELTS", "TOEFL", "DELE", "DELF", "Goethe"].map(
              (code) => (
                <span key={code}>{code}</span>
              ),
            )}
          </p>
        </Reveal>
      </Section>

      <footer className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#DED8CF] py-10 text-xs text-[#676256]">
          <span className="font-display text-base italic text-[#2C2C24]">Nexas Work</span>
          <span>{t("footer.tagline")}</span>
        </div>
      </footer>

      <StickyCta />
    </>
  );
}
