import type { TourKey, TourStepDef } from "./tourTypes";

export const TOURS: Record<TourKey, TourStepDef[]> = {
  settings: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="settings-profile"]', key: "profile" },
    { target: '[data-tour="settings-languages"]', key: "languages" },
    { target: '[data-tour="settings-learning"]', key: "learning" },
  ],
  dashboard: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="dash-exam"]', key: "exam" },
    { target: '[data-tour="dash-next"]', key: "next" },
    { target: '[data-tour="dash-readiness"]', key: "readiness" },
    { target: '[data-tour="dash-progress"]', key: "progress" },
    { target: '[data-tour="dash-papers"]', key: "papers" },
  ],
  dashboardEmpty: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="dash-exam"]', key: "exam" },
    { target: '[data-tour="dash-empty"]', key: "empty" },
    { target: '[data-tour="dash-empty-placement"]', key: "placement" },
    { target: '[data-tour="dash-empty-practice"]', key: "practice" },
  ],
  placement: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="placement-body"]', key: "finish" },
  ],
  practice: [], mistakes: [],
  learnFeed: [], learnFeedTabs: [], learnReader: [],
  classesNeutral: [], classesStudent: [], classesTeacher: [],
};
