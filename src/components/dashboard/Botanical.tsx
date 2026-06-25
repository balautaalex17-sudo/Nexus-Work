import { cn } from "@/lib/utils";

// Hand-drawn botanical line-art for the dashboard's "warm-paper + nature" mood.
// Deliberately SVG (not raster): it stays crisp at any size, inherits the brand
// sage via `currentColor`, weighs nothing, and never reads as AI clip-art — the
// counterpart to the one soft misty-ridge photo-panel that SVG can't replicate.
// All decorative: aria-hidden, no semantics.

/** A delicate leafed sprig — a gently curving stem with alternating leaves. */
export function LeafSprig({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 150"
      fill="none"
      aria-hidden
      className={cn("pointer-events-none select-none", className)}
    >
      <g
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* stem */}
        <path d="M50 148 C47 126 53 116 50 96 C47 76 55 64 51 44 C49 30 51 22 52 8" />
        {/* leaves (fill is a faint wash of the same sage) */}
        <g fill="currentColor" fillOpacity={0.13} strokeOpacity={0.85}>
          <path d="M49 128 C38 130 30 124 24 116 C35 117 44 121 49 128 Z" />
          <path d="M51 106 C62 108 70 102 76 95 C65 96 56 99 51 106 Z" />
          <path d="M50 86 C39 88 31 82 26 74 C37 75 45 79 50 86 Z" />
          <path d="M52 64 C63 66 70 60 75 53 C64 54 57 57 52 64 Z" />
          <path d="M51 46 C41 48 33 42 29 35 C39 36 46 40 51 46 Z" />
          <path d="M52 26 C62 28 68 23 72 17 C63 18 57 20 52 26 Z" />
        </g>
        {/* bud */}
        <circle cx={52} cy={8} r={2.1} fill="currentColor" fillOpacity={0.25} />
      </g>
    </svg>
  );
}

/** A small four-point sparkle/seed for inline heading flourishes. */
export function LeafSpark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn("pointer-events-none select-none", className)}
    >
      <path
        d="M12 1 C12.8 6.5 17.5 11.2 23 12 C17.5 12.8 12.8 17.5 12 23 C11.2 17.5 6.5 12.8 1 12 C6.5 11.2 11.2 6.5 12 1 Z"
        fill="currentColor"
      />
    </svg>
  );
}
