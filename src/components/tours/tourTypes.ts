export type TourKey =
  | "dashboard" | "dashboardEmpty" | "placement" | "practice" | "mistakes"
  | "learnFeed" | "learnFeedTabs" | "learnReader"
  | "classesNeutral" | "classesStudent" | "classesTeacher" | "settings";

export type TourStepDef = {
  /** CSS selector — always a [data-tour="..."] attribute, or "body" for centered modals. */
  target: string;
  /** i18n leaf under tours.<tourKey>.<key>.{title,body} */
  key: string;
  placement?: "top" | "bottom" | "left" | "right" | "auto" | "center";
  /** Let the user click the spotlighted element (interactive steps). */
  spotlightClicks?: boolean;
  /** Tour-bus event that advances this step; when set the Next button is hidden. */
  advanceOn?: string;
  /** Reserved for step tuning by later tours. */
  disableBeacon?: boolean;
};
