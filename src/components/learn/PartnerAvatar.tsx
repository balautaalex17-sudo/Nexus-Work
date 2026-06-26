"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

// The conversation partner's avatar. Uses the Higgsfield-generated illustration at
// /learn/partner.png when present, and falls back gracefully to an on-brand SVG
// sprig-face if the asset is missing (so the shell never shows a broken image).

export function PartnerAvatar({ size = 44, className }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/learn/partner.png"
        alt=""
        aria-hidden
        width={size}
        height={size}
        onError={() => setFailed(true)}
        className={cn("flex-none rounded-full object-cover ring-2 ring-[#E6DCCD]", className)}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn("grid flex-none place-items-center rounded-full bg-[#5D7052] ring-2 ring-[#E6DCCD]", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none">
        <path d="M12 3c-3 4-5 5.5-5 9a5 5 0 0 0 10 0c0-3.5-2-5-5-9z" fill="#F3F4F1" />
        <path d="M9.6 14.4c.9.8 3.9.8 4.8 0" stroke="#5D7052" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}
