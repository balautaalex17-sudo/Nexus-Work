"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const LandingTailContent = dynamic(
  () => import("@/components/landing/LandingTailContent").then((module) => module.LandingTailContent),
  {
    ssr: false,
    loading: () => <div aria-hidden className="h-24" />,
  },
);

/**
 * Keeps the deep landing-page demos out of the first HTML and JavaScript
 * payload. The 700px margin starts downloading them before the visitor reaches
 * this point, so normal scrolling still feels continuous.
 */
export function DeferredLandingTail() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setShouldLoad(true);
        observer.disconnect();
      },
      { rootMargin: "700px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sentinelRef} data-testid="deferred-landing-tail">
      {shouldLoad ? <LandingTailContent /> : null}
    </div>
  );
}
