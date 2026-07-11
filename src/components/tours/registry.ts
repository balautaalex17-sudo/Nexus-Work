import type { TourKey, TourStepDef } from "./tourTypes";

export const TOURS: Record<TourKey, TourStepDef[]> = {
  settings: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="settings-profile"]', key: "profile" },
    { target: '[data-tour="settings-languages"]', key: "languages" },
    { target: '[data-tour="settings-learning"]', key: "learning" },
  ],
  dashboard: [], dashboardEmpty: [], placement: [], practice: [], mistakes: [],
  learnFeed: [], learnFeedTabs: [], learnReader: [],
  classesNeutral: [], classesStudent: [], classesTeacher: [],
};
