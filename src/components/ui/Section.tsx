import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type MaxWidth = "md" | "lg" | "xl" | "paper" | "2xl" | "3xl" | "wide";
type Tone = "default" | "stone" | "sand" | "moss" | "clay";

interface SectionProps extends HTMLAttributes<HTMLElement> {
  maxWidth?: MaxWidth;
  tone?: Tone;
  spacing?: "sm" | "default" | "lg";
}

const widths: Record<MaxWidth, string> = {
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-6xl",
  paper: "max-w-[960px]",
  "2xl": "max-w-7xl",
  "3xl": "max-w-screen-2xl",
  // Extra-wide — for bands that should fill a wide monitor (e.g. the exam
  // constellation + feature strip), so the 90%-zoom side gutters don't read
  // as empty on large screens.
  wide: "max-w-[1800px]",
};

const tones: Record<Tone, string> = {
  default: "",
  stone: "bg-[#F0EBE5]/40",
  sand: "bg-[#E6DCCD]/40",
  moss: "bg-[#5D7052] text-[#F3F4F1]",
  clay: "bg-[#C18C5D] text-white",
};

// Mobile vertical rhythm is tightened so phone screens feel dense and
// intentional; the md: value is the desktop rhythm, deliberately loose (the
// page should read like a spacious, unhurried editorial layout rather than a
// tightly packed one — mobile values are untouched by that pass).
const spacings = {
  sm: "py-5 md:py-10",
  default: "py-6 md:py-20",
  lg: "py-10 md:py-28",
};

export function Section({
  className,
  maxWidth = "2xl",
  tone = "default",
  spacing = "default",
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn("relative px-4 sm:px-6 lg:px-8", spacings[spacing], tones[tone], className)}
      {...props}
    >
      <div className={cn("mx-auto w-full", widths[maxWidth])}>{children}</div>
    </section>
  );
}
