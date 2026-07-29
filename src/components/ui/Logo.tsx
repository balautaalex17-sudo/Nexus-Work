import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  className?: string;
}

export function LogoMark({ size = 40, className }: LogoProps) {
  return (
    <span
      className={cn("flex shrink-0", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- small baked brand asset; no layout benefit from next/image */}
      <img
        src="/logo-emblem-v4-192.webp"
        alt=""
        width={size}
        height={size}
        className="h-full w-full object-contain"
      />
    </span>
  );
}
