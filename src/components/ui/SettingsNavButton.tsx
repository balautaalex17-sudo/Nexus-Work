"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import Settings02Icon from "@hugeicons/core-free-icons/Settings02Icon";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

/**
 * Settings is account-level, not a feature tab, so it lives as a standalone gear
 * button beside the brand rather than among Dashboard/Practice/Mistakes.
 */
export function SettingsNavButton({
  href = "/settings",
  fallbackHref = "/dashboard",
}: {
  href?: string;
  fallbackHref?: string;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const router = useRouter();
  const active = pathname === href || (pathname?.startsWith(href + "/") ?? false);

  useEffect(() => {
    router.prefetch(href);
    router.prefetch(fallbackHref);
  }, [href, fallbackHref, router]);

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!active) return;
    // Already on settings: clicking again should dismiss it, not no-op a Link to the current URL.
    event.preventDefault();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <Link
      href={href}
      prefetch
      aria-label={t("settings")}
      title={t("settings")}
      onClick={handleClick}
      onMouseEnter={() => router.prefetch(href)}
      onFocus={() => router.prefetch(href)}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border-b-0 transition-colors",
        active
          ? "bg-[#5D7052]/10 text-[#5D7052]"
          : "text-[#2C2C24]/70 hover:bg-[#5D7052]/5 hover:text-[#5D7052]",
      )}
    >
      <HugeiconsIcon icon={Settings02Icon} size={18} aria-hidden="true" />
    </Link>
  );
}
