"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// The app shell (TourProvider + PaperShell) stays mounted across tab/route
// changes, so the viewport keeps the scroll position from the page you just
// left. On a tall page — the /practice selector sits well below the fold by the
// time you scroll down to "Begin paper" — that scroll offset carries over to a
// shorter destination and leaves you stranded at its bottom. Jump to the top
// whenever the pathname changes so every in-app navigation opens at the top.
// Renders nothing. (The landing page has its own ScrollTop for the reload /
// entrance-reveal case; this one covers client navigations within the signed-in
// app, where the shell never remounts.)
export function ScrollTopOnNav() {
  const pathname = usePathname();
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
