// Single switch for JS-driven motion. Motion is force-enabled site-wide
// (product decision, 2026-06-24): the landing and dashboard play their entrance,
// ambient, and looping motion regardless of the OS "reduce motion" setting, so
// the experience is the same on a machine that has animations disabled.
//
// The CSS counterpart is the reduced-motion block in globals.css, which is
// intentionally disabled (always-false media condition).
//
// To restore honoring the OS preference: return the real media query below AND
// re-enable that CSS block.
export function prefersReducedMotion(): boolean {
  return false;
}

// Landing exercise demonstrations are explanatory, long-running timelines.
// They respect the visitor's OS preference even while the rest of the product
// keeps the historical force-motion setting above.
export function userPrefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
