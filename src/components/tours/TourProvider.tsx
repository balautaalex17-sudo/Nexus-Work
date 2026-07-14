"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ACTIONS, EVENTS, STATUS } from "react-joyride";
import type { ButtonType, EventData, Step } from "react-joyride";
import { useTranslations } from "next-intl";
import { getMyToursAction, markTourDoneAction } from "@/actions/tours";
import { TOURS } from "./registry";
import { onTourEvent } from "./tourBus";
import type { TourKey } from "./tourTypes";

// react-joyride has no default export (only the named `Joyride`), so the
// dynamic-import loader must resolve it explicitly.
const Joyride = dynamic(() => import("react-joyride").then((mod) => mod.Joyride), { ssr: false });

// Interactive (advanceOn) steps hide the Next button — the user must trigger
// the underlying app action instead — but keep Back/Skip reachable.
const INTERACTIVE_BUTTONS: ButtonType[] = ["back", "skip"];

const LS_KEY = "nexus.tours.done";

// Resolve a selector to the first VISIBLE matching element when several nodes
// share one anchor (mobile/desktop duplicate renders keep both in the DOM,
// CSS-hidden per viewport). Falls back to the raw selector when zero or one
// match exists so lazily-mounted targets keep Joyride's own resolution.
function visibleTarget(selector: string): string | HTMLElement {
  if (typeof document === "undefined") return selector;
  const matches = Array.from(document.querySelectorAll<HTMLElement>(selector));
  if (matches.length <= 1) return selector;
  return matches.find((el) => el.offsetParent !== null) ?? selector;
}

function readLocalDone(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(LS_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}
function writeLocalDone(done: Record<string, string>) {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(done));
  } catch {
    /* storage unavailable — tours just re-run */
  }
}

type TourContextValue = {
  /** Pages declare their applicable tours (priority order). */
  register: (tours: TourKey[]) => void;
  /**
   * Unmount cleanup for StartTour. Only removes the registration if it is
   * still the current one — during route transitions the NEW page's register
   * can run before the OLD page's cleanup, and that cleanup must not wipe or
   * cancel the tour the new page just started.
   */
  unregister: (tours: TourKey[]) => void;
  /** "?" button: replay the first registered tour for the current page. */
  replay: () => void;
  hasCurrentTour: boolean;
  /** The tour currently showing a tooltip, if any — lets a page suppress its
   * own competing UI (banners, nudges) while a tour is walking it through. */
  activeTour: TourKey | null;
};

const TourContext = createContext<TourContextValue | null>(null);
export function useTours(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTours must be used inside TourProvider");
  return ctx;
}

export function TourProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("tours");
  const [active, setActive] = useState<TourKey | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [run, setRun] = useState(false);
  const doneRef = useRef<Record<string, string>>({});
  const registeredRef = useRef<TourKey[]>([]);
  const syncedRef = useRef(false);
  // Ref mirrors of active/run: register() and the auto-start logic run inside
  // event/effect callbacks where the state values would be stale closures.
  const activeRef = useRef<TourKey | null>(null);
  const runRef = useRef(false);
  // Scroll position when the tour started. Joyride scrolls each below-the-fold
  // step into view, so a tour whose later steps sit low on the page (e.g. the
  // practice tour's features live under a tall exam selector) leaves the user
  // stranded at the bottom when it ends. Restoring this on finish returns them
  // to where they were before the tour hijacked their scroll (the top, for an
  // auto-started tour).
  const startScrollRef = useRef(0);

  const startTour = useCallback((tour: TourKey) => {
    if (TOURS[tour].length === 0) return;
    startScrollRef.current = typeof window !== "undefined" ? window.scrollY : 0;
    activeRef.current = tour;
    runRef.current = true;
    setActive(tour);
    setStepIndex(0);
    setRun(true);
  }, []);

  // Stop the current tour WITHOUT marking it done — it re-offers on the next
  // visit. Used when the user navigates away mid-tour: the old page's tour
  // must not keep rendering its tooltip over the new page. Mirrors finish()'s
  // scroll restore: joyride has already scrolled the (often bottom-of-page)
  // last step into view, and leaving that un-restored here stranded the user
  // at the bottom — e.g. landing on /practice whose tour ends on the Speaking
  // Lab cards at the page bottom.
  const cancelTour = useCallback(() => {
    activeRef.current = null;
    runRef.current = false;
    setRun(false);
    setActive(null);
    setStepIndex(0);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: startScrollRef.current, behavior: "smooth" });
    }
  }, []);

  const maybeAutoStart = useCallback(() => {
    if (!syncedRef.current || runRef.current) return;
    const next = registeredRef.current.find(
      (k) => !doneRef.current[k] && TOURS[k].length > 0,
    );
    if (next) startTour(next);
  }, [startTour]);

  // Background server sync (server wins for cross-device state).
  useEffect(() => {
    doneRef.current = readLocalDone();
    getMyToursAction()
      .then((server) => {
        doneRef.current = { ...doneRef.current, ...server };
        writeLocalDone(doneRef.current);
        syncedRef.current = true;
        maybeAutoStart();
      })
      .catch(() => {
        syncedRef.current = true;
        maybeAutoStart();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const register = useCallback(
    (tours: TourKey[]) => {
      registeredRef.current = tours;
      // A different page took over while another page's tour is still on
      // screen: cancel the stale tour so it can't float its tooltip over
      // unrelated pages, then let the new page's tour start.
      if (activeRef.current && !tours.includes(activeRef.current)) {
        cancelTour();
      }
      maybeAutoStart();
    },
    [maybeAutoStart, cancelTour],
  );

  const unregister = useCallback(
    (tours: TourKey[]) => {
      // Ignore stale cleanups: only the page whose list is still current may
      // clear it (and cancel its own still-running tour).
      if (JSON.stringify(registeredRef.current) !== JSON.stringify(tours)) return;
      registeredRef.current = [];
      if (activeRef.current && tours.includes(activeRef.current)) {
        cancelTour();
      }
    },
    [cancelTour],
  );

  const replay = useCallback(() => {
    const first = registeredRef.current.find((k) => TOURS[k].length > 0);
    if (first) startTour(first);
  }, [startTour]);

  const finish = useCallback((tour: TourKey) => {
    activeRef.current = null;
    runRef.current = false;
    setRun(false);
    setActive(null);
    doneRef.current = { ...doneRef.current, [tour]: new Date().toISOString() };
    writeLocalDone(doneRef.current);
    void markTourDoneAction(tour);
    // Return to where the tour started so the user isn't dumped at the bottom
    // of the page the tour scrolled through.
    if (typeof window !== "undefined") {
      window.scrollTo({ top: startScrollRef.current, behavior: "smooth" });
    }
  }, []);

  // advanceOn: app events advance interactive steps (and finish on the last one).
  useEffect(() => {
    if (!active) return;
    return onTourEvent((name) => {
      const steps = TOURS[active];
      const step = steps[stepIndex];
      if (!step || step.advanceOn !== name) return;
      if (stepIndex >= steps.length - 1) finish(active);
      else setStepIndex((i) => i + 1);
    });
  }, [active, stepIndex, finish]);

  const handleEvent = useCallback(
    (data: EventData) => {
      if (!active) return;
      const { status, type, index, action } = data;
      if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
        finish(active);
        return;
      }
      if (type === EVENTS.TARGET_NOT_FOUND) {
        // Anchor missing in this state — skip the step rather than stall.
        const nextIdx = index + (action === ACTIONS.PREV ? -1 : 1);
        if (nextIdx >= TOURS[active].length) finish(active);
        else setStepIndex(nextIdx);
        return;
      }
      if (type === EVENTS.STEP_AFTER) {
        setStepIndex(index + (action === ACTIONS.PREV ? -1 : 1));
      }
    },
    [active, finish],
  );

  const steps: Step[] = active
    ? TOURS[active].map((s) => ({
        target: visibleTarget(s.target),
        title: t(`${active}.${s.key}.title`),
        content: t(`${active}.${s.key}.body`),
        // "auto" resolves to floating-ui's autoPlacement, which computes
        // against the target's rect at that instant — if that instant lands
        // mid-scroll (we scroll to clear the sticky nav) it can pick "top"
        // for a target near the page top, rendering the tooltip clipped
        // above the viewport. "bottom" + the (non-auto) flip fallback below
        // is stable: it prefers below (always room, the page continues),
        // and flip only kicks in if bottom truly has none.
        placement: s.placement ?? "bottom",
        // v3 inverts v2's spotlightClicks: blockTargetInteraction defaults to
        // false (clicks allowed), so "not opted in" must explicitly block.
        blockTargetInteraction: !(s.spotlightClicks ?? false),
        // advanceOn steps hide the Next button (the app event advances them).
        ...(s.advanceOn ? { buttons: INTERACTIVE_BUTTONS } : {}),
        ...(s.spotlightTarget ? { spotlightTarget: visibleTarget(s.spotlightTarget) } : {}),
      }))
    : [];

  return (
    <TourContext.Provider
      value={{ register, unregister, replay, hasCurrentTour: registeredRef.current.length > 0, activeTour: active }}
    >
      {children}
      {active ? (
        <Joyride
          steps={steps}
          run={run}
          stepIndex={stepIndex}
          continuous
          onEvent={handleEvent}
          // Viewport-relative positioning for the tooltip (not "absolute",
          // which computes from the nearest positioned ancestor + that
          // ancestor's scroll — this app wraps most sections in
          // position:relative for its paper-grain z-layering, and combined
          // with the scroll-to-target that runs on every step change, that
          // math could go stale and clip the tooltip above the viewport).
          floatingOptions={{ strategy: "fixed" }}
          locale={{
            back: t("nav.back"),
            // Progress is baked into the label ourselves (controlled mode
            // knows the index) — Joyride's own nextWithProgress templating
            // proved unreliable, silently falling back to English.
            next: `${t("nav.next")} (${stepIndex + 1}/${steps.length})`,
            skip: t("nav.skip"),
            last: t("nav.done"),
          }}
          options={{
            zIndex: 10050,
            primaryColor: "#5D7052",
            textColor: "#2C2C24",
            backgroundColor: "#FEFEFA",
            arrowColor: "#FEFEFA",
            overlayColor: "rgba(44, 44, 36, 0.55)",
            showProgress: false,
            skipBeacon: true,
            // Soft rounded spotlight cutout so the highlighted feature reads
            // as a lifted card, matching the app's card radii.
            spotlightRadius: 16,
            spotlightPadding: 8,
            // Scroll targets clear of the floating sticky nav (~90px tall
            // incl. its top-4 offset) so the spotlight never lands under it.
            scrollOffset: 120,
            buttons: ["back", "primary", "skip"],
          }}
          styles={{
            tooltip: { borderRadius: 16, fontFamily: "inherit" },
            buttonPrimary: { borderRadius: 999, padding: "8px 18px", fontWeight: 700 },
            buttonBack: { color: "#676256" },
          }}
        />
      ) : null}
    </TourContext.Provider>
  );
}
