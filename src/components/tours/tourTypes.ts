// Runtime source of truth for every valid tour key. Kept as a const array (not
// a bare union) so markTourDoneAction can validate an incoming key at runtime
// without drifting from the type — TourKey is DERIVED from this array below.
export const TOUR_KEYS = [
  "dashboard", "dashboardEmpty", "placement", "practice", "mistakes",
  "learnFeed", "vocab", "theory", "learnReader",
  "classesNeutral", "classesStudent", "classesTeacher", "settings",
] as const;

export type TourKey = (typeof TOUR_KEYS)[number];

export type TourStepDef = {
  /** CSS selector — always a [data-tour="..."] attribute, or "body" for centered modals. */
  target: string;
  /** i18n leaf under tours.<tourKey>.<key>.{title,body} */
  key: string;
  placement?: "top" | "bottom" | "left" | "right" | "auto" | "center";
  /**
   * Highlight (dim-cutout) a DIFFERENT element than the tooltip attaches to —
   * for a `target` that is tall enough to run past the viewport (a whole
   * multi-section card), attaching the tooltip to the target's own edges
   * makes floating-ui flip to an unusable placement. Anchor the tooltip to a
   * small fixed-height element instead, and spotlight the full feature here.
   */
  spotlightTarget?: string;
  /** Let the user click the spotlighted element (interactive steps). */
  spotlightClicks?: boolean;
  /** Tour-bus event that advances this step; when set the Next button is hidden. */
  advanceOn?: string;
  /** Reserved for step tuning by later tours. */
  disableBeacon?: boolean;
};
