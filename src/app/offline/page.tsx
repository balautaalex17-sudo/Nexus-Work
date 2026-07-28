import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LogoMark } from "@/components/ui/Logo";

// Offline fallback served by the service worker when a navigation fails with no
// network (it's precached on SW install). Public (see middleware allowlist) and
// outside the (app) auth shell, so it renders chrome-free. The "Retry" link is a
// plain navigation — tapping it re-runs the SW network-first handler, loading
// the dashboard once a connection returns.
export default async function OfflinePage() {
  const t = await getTranslations("pwa");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center"
    >
      <LogoMark size={56} />
      <h1 className="mt-6 font-display text-3xl font-bold text-[#2C2C24]">{t("offlineTitle")}</h1>
      <p className="mt-3 max-w-md text-[#676256]">{t("offlineBody")}</p>
      <Link
        href="/dashboard"
        className="mt-7 inline-flex h-12 items-center rounded-full bg-[#5D7052] px-8 text-sm font-bold text-[#F3F4F1] shadow-soft transition-all duration-200 hover:bg-[#486040] active:scale-[0.97]"
      >
        {t("retry")}
      </Link>
    </main>
  );
}
