import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { NavPill, type NavLink } from "@/components/ui/NavPill";
import { BottomTabBar } from "@/components/ui/BottomTabBar";

interface PaperShellProps {
  links: NavLink[];
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  candidateEmail?: string;
  children: ReactNode;
}

export async function PaperShell({ links, leftSlot, rightSlot, candidateEmail, children }: PaperShellProps) {
  const t = await getTranslations("common");
  return (
    <div className="min-h-[100dvh] flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <NavPill
        links={links}
        leftSlot={leftSlot}
        rightSlot={rightSlot}
        candidateEmail={candidateEmail}
        alwaysShowBrandLabel
      />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full pt-4 md:pt-8"
      >
        {children}
      </main>
      <footer className="mt-10 px-4 sm:px-6 lg:px-8 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto w-full max-w-7xl border-t border-dashed border-[#DED8CF] py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#676256]">
          <span className="font-display italic text-base text-[#2C2C24]">Nexas Work</span>
          <span>{t("footer.tagline")}</span>
        </div>
      </footer>
      <BottomTabBar links={links} />
    </div>
  );
}
