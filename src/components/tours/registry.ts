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
    {
      target: '[data-tour="dash-readiness-after"]',
      spotlightTarget: '[data-tour="dash-readiness"]',
      key: "readiness",
    },
    { target: '[data-tour="dash-progress"]', key: "progress" },
    {
      target: '[data-tour="dash-papers-after"]',
      spotlightTarget: '[data-tour="dash-papers"]',
      key: "papers",
    },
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
  practice: [
    { target: "body", key: "intro", placement: "center" },
    {
      target: '[data-tour="practice-selector-heading"]',
      spotlightTarget: '[data-tour="practice-selector"]',
      key: "selector",
      // Without this, Joyride's overlay sits on top of the exam cards and
      // swallows real clicks (a click reaches the overlay, not the button).
      // A first-time visitor who tries to just pick an exam gets nothing,
      // and ends up clicking the tour's own Next button instead — which
      // scrolls down through realism/content/speaking, landing them deep in
      // the page for every exam they try to click. Let clicks pass through.
      spotlightClicks: true,
    },
    { target: '[data-tour="practice-realism"]', key: "realism", spotlightClicks: true },
    { target: '[data-tour="practice-content"]', key: "content", spotlightClicks: true },
    { target: '[data-tour="practice-speaking"]', key: "speaking", spotlightClicks: true },
  ],
  mistakes: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="mist-triage"]', key: "triage" },
    { target: '[data-tour="mist-library"]', key: "library" },
    { target: '[data-tour="mist-practice"]', key: "practice" },
    { target: '[data-tour="mist-drillsets"]', key: "drillsets" },
    { target: '[data-tour="mist-dismiss"]', key: "dismiss" },
    { target: '[data-tour="mist-review"]', key: "review" },
  ],
  learnFeed: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="learn-tabs"]', key: "tabs" },
    { target: '[data-tour="learn-search"]', key: "search", spotlightClicks: true, advanceOn: "learn:feedLoaded" },
    { target: '[data-tour="learn-feed"]', key: "open", spotlightClicks: true, advanceOn: "learn:articleOpened" },
  ],
  vocab: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="vocab-stats"]', key: "stats" },
    { target: '[data-tour="vocab-actions"]', key: "actions" },
    { target: '[data-tour="vocab-list"]', key: "list" },
  ],
  theory: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="theory-search"]', key: "search" },
    { target: '[data-tour="theory-topic"]', key: "topic" },
    { target: '[data-tour="theory-levels"]', key: "levels" },
  ],
  learnReader: [
    { target: '[data-tour="learn-article"]', key: "tap", spotlightClicks: true, advanceOn: "learn:glossOpened" },
    { target: '[data-tour="learn-save"]', key: "save" },
    { target: '[data-tour="learn-talk"]', key: "talk" },
  ],
  classesNeutral: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="cls-join"]', key: "join" },
    { target: '[data-tour="cls-assignments"]', key: "assignments" },
    { target: '[data-tour="cls-create"]', key: "create" },
  ],
  classesStudent: [
    { target: '[data-tour="cls-mycard"]', key: "card" },
    { target: '[data-tour="cls-assignments"]', key: "assignments" },
    { target: '[data-tour="cls-join"]', key: "another" },
  ],
  classesTeacher: [
    { target: '[data-tour="cls-teachcard"]', key: "card", placement: "bottom" },
    { target: '[data-tour="cls-teachcard"]', key: "assign", placement: "bottom" },
    { target: '[data-tour="cls-teachcard"]', key: "gradebook", placement: "bottom" },
  ],
};
