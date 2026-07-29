import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";

interface LandingNavProps {
  homeLabel: string;
  loginLabel: string;
  signupLabel: string;
}

/**
 * The public landing navigation is intentionally server-rendered. It keeps the
 * same visual language as the authenticated NavPill without shipping its
 * router state, scroll listener, or tour-related shared chunk to new visitors.
 */
export function LandingNav({ homeLabel, loginLabel, signupLabel }: LandingNavProps) {
  return (
    <div className="sticky top-4 z-40 mx-auto w-full max-w-7xl px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
      <nav className="flex items-center justify-between gap-2 rounded-full border border-[#DED8CF]/60 bg-white/70 px-2.5 py-2 shadow-soft backdrop-blur-md sm:gap-4 sm:px-5 md:grid md:grid-cols-[1fr_auto_1fr] md:py-3">
        <div className="flex items-center gap-2 justify-self-start">
          <Link
            href="/"
            prefetch={false}
            className="flex min-h-11 min-w-0 items-center gap-1 rounded-full border-b-0 font-display text-[11px] font-bold leading-none text-[#2C2C24] transition-colors hover:text-[#5D7052] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none min-[360px]:gap-1.5 min-[360px]:text-xs sm:gap-3 sm:text-lg"
          >
            <LogoMark size={44} className="!h-10 !w-10 min-[360px]:!h-11 min-[360px]:!w-11" />
            <span className="whitespace-nowrap max-[359px]:w-8 max-[359px]:whitespace-normal max-[359px]:text-center">
              Nexas Work
            </span>
          </Link>
        </div>

        <div className="hidden items-center gap-1 md:flex md:justify-self-center">
          <Link
            href="/"
            prefetch={false}
            aria-current="page"
            className="rounded-full border-b-0 bg-[#5D7052]/10 px-4 py-2 text-sm font-bold text-[#5D7052]"
          >
            {homeLabel}
          </Link>
        </div>

        <div className="flex items-center gap-1.5 justify-self-end sm:gap-2">
          <Link
            href="/login"
            prefetch={false}
            className="whitespace-nowrap border-b-0 px-1 text-[11px] font-bold text-[#2C2C24]/80 hover:text-[#5D7052] max-lg:py-3 min-[360px]:text-xs sm:px-3 sm:text-sm"
          >
            {loginLabel}
          </Link>
          <Link href="/signup" prefetch={false}>
            <Button size="sm" className="max-sm:!px-3 max-sm:!text-[11px] min-[360px]:max-sm:!text-xs">
              {signupLabel}
            </Button>
          </Link>
        </div>
      </nav>
    </div>
  );
}
