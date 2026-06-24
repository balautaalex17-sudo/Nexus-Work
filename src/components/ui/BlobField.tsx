import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

const blobShapes = [
  "60% 40% 30% 70% / 60% 30% 70% 40%",
  "30% 70% 70% 30% / 30% 30% 70% 70%",
  "50% 50% 20% 80% / 25% 80% 20% 75%",
  "40% 60% 70% 30% / 40% 50% 60% 50%",
  "70% 30% 50% 50% / 50% 70% 30% 50%",
  "80% 20% 40% 60% / 50% 60% 40% 50%",
];

export interface Blob {
  shape?: number;
  color: string;
  size: number;
  top?: string;
  left?: string;
  right?: string;
  bottom?: string;
  opacity?: number;
}

interface BlobFieldProps {
  blobs: Blob[];
  className?: string;
  /** Slowly drift + breathe each blob (decorative; off under reduced-motion). */
  animate?: boolean;
}

export function BlobField({ blobs, className, animate = false }: BlobFieldProps) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)} aria-hidden>
      {blobs.map((b, i) => (
        <div
          key={i}
          className={cn("absolute blur-3xl", animate && "blob-animate")}
          style={
            {
              width: b.size,
              height: b.size,
              top: b.top,
              left: b.left,
              right: b.right,
              bottom: b.bottom,
              background: b.color,
              opacity: b.opacity ?? 0.35,
              borderRadius: blobShapes[(b.shape ?? i) % blobShapes.length],
              // Varied per blob so they drift out of sync and the field never
              // looks like one rigid pulse.
              "--drift-dur": `${15 + (i % 3) * 4}s`,
              "--drift-delay": `${i * -2.5}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
