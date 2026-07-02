"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return `${s.slice(0, max).trimEnd()}…`;
}

function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function Breadcrumbs({ topic, title }: { topic: string; title: string }) {
  const t = useTranslations("learn");

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#78786C]">
      <Link href="/learn" className="font-semibold transition-colors hover:text-[#2C2C24]">
        {t("reader.breadcrumbHome")}
      </Link>
      <CaretRight size={10} weight="bold" aria-hidden />
      <Link
        href={`/learn?topic=${encodeURIComponent(topic)}`}
        className="font-semibold transition-colors hover:text-[#2C2C24]"
      >
        {capitalize(topic)}
      </Link>
      <CaretRight size={10} weight="bold" aria-hidden />
      <span className="truncate">{truncate(title, 50)}</span>
    </nav>
  );
}
