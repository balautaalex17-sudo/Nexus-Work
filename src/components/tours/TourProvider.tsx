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
  /** "?" button: replay the first registered tour for the current page. */
  replay: () => void;
  hasCurrentTour: boolean;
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

  const startTour = useCallback((tour: TourKey) => {
    if (TOURS[tour].length === 0) return;
    setActive(tour);
    setStepIndex(0);
    setRun(true);
  }, []);

  const maybeAutoStart = useCallback(() => {
    if (!syncedRef.current || run) return;
    const next = registeredRef.current.find(
      (k) => !doneRef.current[k] && TOURS[k].length > 0,
    );
    if (next) startTour(next);
  }, [run, startTour]);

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
      maybeAutoStart();
    },
    [maybeAutoStart],
  );

  const replay = useCallback(() => {
    const first = registeredRef.current.find((k) => TOURS[k].length > 0);
    if (first) startTour(first);
  }, [startTour]);

  const finish = useCallback((tour: TourKey) => {
    setRun(false);
    setActive(null);
    doneRef.current = { ...doneRef.current, [tour]: new Date().toISOString() };
    writeLocalDone(doneRef.current);
    void markTourDoneAction(tour);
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
        target: s.target,
        title: t(`${active}.${s.key}.title`),
        content: t(`${active}.${s.key}.body`),
        placement: s.placement ?? "auto",
        // v3 inverts v2's spotlightClicks: blockTargetInteraction defaults to
        // false (clicks allowed), so "not opted in" must explicitly block.
        blockTargetInteraction: !(s.spotlightClicks ?? false),
        // advanceOn steps hide the Next button (the app event advances them).
        ...(s.advanceOn ? { buttons: INTERACTIVE_BUTTONS } : {}),
      }))
    : [];

  return (
    <TourContext.Provider value={{ register, replay, hasCurrentTour: registeredRef.current.length > 0 }}>
      {children}
      {active ? (
        <Joyride
          steps={steps}
          run={run}
          stepIndex={stepIndex}
          continuous
          onEvent={handleEvent}
          locale={{
            back: t("nav.back"),
            next: t("nav.next"),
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
            showProgress: true,
            skipBeacon: true,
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
