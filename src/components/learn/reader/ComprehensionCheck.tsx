"use client";

import { useTranslations } from "next-intl";
import type { ArticleQuestion } from "@/lib/teaching/feedTypes";

export function ComprehensionCheck({ questions }: { questions: ArticleQuestion[] }) {
  const t = useTranslations("learn");
  if (questions.length === 0) return null;

  return (
    <section className="mt-7 rounded-[1.5rem] border border-[#D8DED3] bg-[#F5F7F2] p-5 sm:p-6">
      <h2 className="font-display text-xl font-bold text-[#2C2C24]">
        {t("reader.comprehensionTitle")}
      </h2>
      <p className="mt-1 text-sm text-[#676256]">{t("reader.comprehensionHint")}</p>
      <ol className="mt-4 space-y-3">
        {questions.map((item, index) => (
          <li key={`${index}-${item.question}`} className="rounded-2xl bg-white/80 p-4 ring-1 ring-[#D8DED3]">
            <p className="font-semibold leading-relaxed text-[#2C2C24]">
              <span className="mr-2 text-[#5D7052]">{index + 1}.</span>
              {item.question}
            </p>
            <details className="group mt-2">
              <summary className="cursor-pointer text-sm font-bold text-[#5D7052] marker:text-[#5D7052]">
                {t("reader.showAnswer")}
              </summary>
              <p className="mt-2 border-l-2 border-[#A9B6A2] pl-3 text-sm leading-relaxed text-[#45403A]">
                {item.answer}
              </p>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
