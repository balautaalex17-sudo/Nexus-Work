"use client";

import { useEffect } from "react";
import { useTours } from "./TourProvider";
import type { TourKey } from "./tourTypes";

// Server pages render this marker to declare which tour(s) fit their current
// state, in priority order. The provider runs the first not-yet-completed one.
export function StartTour({ tours }: { tours: TourKey[] }) {
  const { register, unregister } = useTours();
  useEffect(() => {
    register(tours);
    // Cleanup removes only OUR registration — during route transitions the
    // next page's register may already have replaced it (see unregister).
    return () => unregister(tours);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(tours)]);
  return null;
}
