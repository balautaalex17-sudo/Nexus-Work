import type { ComponentProps } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { cn } from "@/lib/utils";

const backNavigationClass =
  "inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052]/8 hover:text-[#486040] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 active:text-[#3F5638] motion-reduce:transition-none";

export function BackLink({ className, children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link className={cn(backNavigationClass, className)} {...props}>
      <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
      {children}
    </Link>
  );
}

export function BackButton({ className, children, type = "button", ...props }: ComponentProps<"button">) {
  return (
    <button type={type} className={cn(backNavigationClass, className)} {...props}>
      <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
      {children}
    </button>
  );
}
