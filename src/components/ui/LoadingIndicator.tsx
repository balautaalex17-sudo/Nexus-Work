import { cn } from "@/lib/utils";

/**
 * Shared loading indicator for every route that generates or grades exam
 * content (practice, mock exams, writing, review).
 *
 * Three rounded "ink" bars (moss / clay / moss) breathe in sequence — a
 * calm, editorial stand-in for "the app is composing your content," built
 * entirely from CSS (no image assets, no spinner, no shimmer/skeleton).
 * Each bar oscillates in place (scaleY only) rather than filling or
 * traveling, so there is no "position" that can look stuck or truncated if
 * the request resolves or errors mid-animation.
 *
 * The "loading" word below stays in the app's existing eyebrow voice
 * (uppercase, letter-spaced, clay) — the same role as the exam tag at the
 * top of the card — so the card is bracketed by one consistent type system.
 */
type LoadingIndicatorProps = {
  /** @deprecated no longer used. Kept so existing call sites compile without edits. */
  expectedMs?: number;
  /** Rendered width in px; height and bar sizing scale from it. */
  size?: number;
  /** Hide the "loading" label (bars only). */
  showLabel?: boolean;
  className?: string;
};

export function LoadingIndicator({
  size = 96,
  showLabel = true,
  className,
}: LoadingIndicatorProps) {
  return (
    <div
      className={cn("load-indicator", className)}
      role="status"
      aria-label="Loading"
    >
      <div className="load-bars" style={{ width: size, height: size * 0.5 }} aria-hidden="true">
        <span className="load-bar load-bar-a" />
        <span className="load-bar load-bar-b" />
        <span className="load-bar load-bar-c" />
      </div>
      {showLabel ? <span className="load-label">loading</span> : null}
    </div>
  );
}
