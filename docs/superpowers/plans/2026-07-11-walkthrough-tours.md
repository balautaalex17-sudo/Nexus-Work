# Interactive Per-Tab Walkthrough Tours Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** First-run, per-tab guided walkthroughs (react-joyride) for every main surface, replayable from a new "?" nav button, with state-aware variants (empty dashboard → placement, classes neutral/student/teacher) and a hands-on interactive Learn tour.

**Architecture:** A client `TourProvider` wraps the `(app)` layout and owns a single Joyride instance in controlled mode. Pages declare which tour applies to their current state by rendering a tiny `<StartTour tours={[...]} />` marker; the provider runs the first tour in the list the user hasn't completed. Steps target `data-tour="..."` attributes. Interactive steps advance on real app events via a tiny client event bus. Completion persists in `profiles.preferences.tours` (server, cross-device) with a localStorage mirror for instant checks.

**Tech Stack:** react-joyride 3.2.0 (React 19-compatible), next-intl (`tours` namespace ×4 locales), zod (preferences schema), Supabase (existing `profiles.preferences` jsonb — NO migration).

## Global Constraints

- **This repo has NO test runner.** Every verification = `npx tsc --noEmit`, `npm run i18n:check`, `npm run build`, or a throwaway node/CDP probe. Never add a test framework.
- **Never run `npm run build` while `npm run dev` is serving** (corrupts `.next`). Check for a running dev server first; stop it or skip the build until the end of the task.
- **All user-facing copy goes through next-intl.** New namespace `tours` must be registered in `src/i18n/config.ts` NAMESPACES and exist in all 4 catalogs (`messages/{en,ro,es,fr}/tours.json`) in the SAME commit (parity check fails otherwise). Seed ro/es/fr with the EN values (placeholder-seeding pattern); Task 6 translates.
- **`preferences` three-wiring rule (documented repo trap):** any new `preferences` key needs (1) `preferencesSchema` in `src/lib/profile/types.ts`, (2) threading in `src/app/(app)/settings/page.tsx`'s hand-built profile prop, (3) inclusion in `src/components/SettingsForm.tsx`'s save payload — or every Settings save silently wipes it.
- This repo's zod requires **two-arg `z.record(z.string(), z.string())`**.
- Do not add `"use client"` to server components; new tour components are client, pages stay server and render the client markers.
- Anchors are `data-tour` attributes ONLY — never target CSS classes.
- Git: stage specific paths (never `git add -A`; the tree may have Alex's own edits), commit with the `Co-Authored-By: Claude` trailer, push `feat/item-bank` only. Use `git commit -F <file>` if the message has special chars.
- Desktop and mobile both get tours; Joyride overlay `zIndex: 10050` (above nav z-40 and the mobile tab bar).
- Decorative motion rules don't apply (tours are functional), but keep Joyride's default animations.

---

### Task 1: Foundation — dependency, persistence, provider, event bus, HelpButton, i18n namespace

**Files:**
- Modify: `package.json` (via `npm i react-joyride`)
- Modify: `src/lib/profile/types.ts` (preferencesSchema: add `tours`)
- Modify: `src/app/(app)/settings/page.tsx` (thread `tours` into the hand-built profile prop, next to the existing `learn: storedPrefs.learn` at ~line 45)
- Modify: `src/components/SettingsForm.tsx` (spread `tours` into the save payload's `preferences` object, next to the existing `learn` spread at ~line 47-49)
- Create: `src/actions/tours.ts` (server actions: `getMyToursAction`, `markTourDoneAction`)
- Create: `src/components/tours/tourTypes.ts` (client-safe types + tour keys)
- Create: `src/components/tours/tourBus.ts` (event bus)
- Create: `src/components/tours/registry.ts` (step registry — Task 1 ships it with ONLY the `settings` tour as proof; later tasks add the rest)
- Create: `src/components/tours/TourProvider.tsx` (client provider + Joyride)
- Create: `src/components/tours/StartTour.tsx` (page marker)
- Create: `src/components/tours/HelpButton.tsx` ("?" button)
- Modify: `src/app/(app)/layout.tsx` (wrap in provider; add HelpButton to rightSlot)
- Modify: `src/i18n/config.ts` (add `"tours"` to NAMESPACES)
- Create: `messages/en/tours.json` + copies at `messages/{ro,es,fr}/tours.json`

**Interfaces (later tasks rely on these exact names):**
- `type TourKey = "dashboard" | "dashboardEmpty" | "placement" | "practice" | "mistakes" | "learnFeed" | "learnFeedTabs" | "learnReader" | "classesNeutral" | "classesStudent" | "classesTeacher" | "settings"`
- `type TourStepDef = { target: string; key: string; placement?: Placement | "center"; spotlightClicks?: boolean; advanceOn?: string; disableBeacon?: boolean }` — `key` is the i18n leaf: title at `tours.<tourKey>.<key>.title`, body at `tours.<tourKey>.<key>.body`.
- `TOURS: Record<TourKey, TourStepDef[]>` in `registry.ts`.
- `<StartTour tours={["dashboardEmpty"]} />` — array = priority list; provider runs the first NOT-completed entry.
- `emitTourEvent(name: string)` / `onTourEvent(handler)` from `tourBus.ts`.
- `markTourDoneAction(tourKey: string)` — read-merges into `preferences.tours` (never overwrites the bag).

- [ ] **Step 1: Install the dependency**

```bash
npm i react-joyride
```
Expected: installs cleanly (peer range `react: 16.8 - 19` matches React 19). If npm errors on peers, STOP and report — do not `--force`.

- [ ] **Step 2: Schema + three-wiring**

In `src/lib/profile/types.ts`, inside `preferencesSchema`'s object (sibling of `learn`), add:

```ts
    // Walkthrough-tour completion: tour key -> ISO date completed. MUST be
    // declared here (zod strips undeclared keys on every Settings save) AND
    // threaded through settings/page.tsx + SettingsForm's payload, or any
    // Settings save wipes it (the preferences three-wiring rule).
    tours: z.record(z.string(), z.string()).optional(),
```

In `src/app/(app)/settings/page.tsx`, next to `learn: storedPrefs.learn`, add `tours: storedPrefs.tours,`.
In `src/components/SettingsForm.tsx`, in the save payload's `preferences` object next to the `learn` spread, add `tours: profile.preferences.tours,`.

- [ ] **Step 3: Server actions** — create `src/actions/tours.ts`:

```ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { preferencesSchema } from "@/lib/profile/types";

// Returns the caller's completed-tour map ({ tourKey: isoDate }).
export async function getMyToursAction(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return {};
  const { data } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", userId)
    .maybeSingle();
  const parsed = preferencesSchema.safeParse(data?.preferences ?? {});
  return parsed.success ? (parsed.data.tours ?? {}) : {};
}

// Read-merge write: never overwrites the rest of the preferences bag.
export async function markTourDoneAction(tourKey: string): Promise<void> {
  if (typeof tourKey !== "string" || tourKey.length > 40) return;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return;
  const { data } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", userId)
    .maybeSingle();
  const parsed = preferencesSchema.safeParse(data?.preferences ?? {});
  const prefs = parsed.success ? parsed.data : {};
  const tours = { ...(prefs.tours ?? {}), [tourKey]: new Date().toISOString() };
  await supabase
    .from("profiles")
    .update({ preferences: { ...prefs, tours } })
    .eq("id", userId);
}
```

(Match the actual supabase client import/auth pattern used by `src/actions/profile.ts` — read it first and mirror it exactly.)

- [ ] **Step 4: Types + bus + registry skeleton**

`src/components/tours/tourTypes.ts`:

```ts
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
};
```

`src/components/tours/tourBus.ts`:

```ts
type Handler = (name: string) => void;
const handlers = new Set<Handler>();
export function emitTourEvent(name: string): void {
  handlers.forEach((h) => h(name));
}
export function onTourEvent(handler: Handler): () => void {
  handlers.add(handler);
  return () => handlers.delete(handler);
}
```

`src/components/tours/registry.ts` — ships with the `settings` tour populated and empty arrays for the rest (later tasks fill them):

```ts
import type { TourKey, TourStepDef } from "./tourTypes";

export const TOURS: Record<TourKey, TourStepDef[]> = {
  settings: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="settings-languages"]', key: "languages" },
    { target: '[data-tour="settings-exam"]', key: "exam" },
    { target: '[data-tour="settings-learning"]', key: "learning" },
  ],
  dashboard: [], dashboardEmpty: [], placement: [], practice: [], mistakes: [],
  learnFeed: [], learnFeedTabs: [], learnReader: [],
  classesNeutral: [], classesStudent: [], classesTeacher: [],
};
```

- [ ] **Step 5: TourProvider** — create `src/components/tours/TourProvider.tsx`:

```tsx
"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { ACTIONS, EVENTS, STATUS, type CallBackProps } from "react-joyride";
import { useTranslations } from "next-intl";
import { getMyToursAction, markTourDoneAction } from "@/actions/tours";
import { TOURS } from "./registry";
import { onTourEvent } from "./tourBus";
import type { TourKey } from "./tourTypes";

const Joyride = dynamic(() => import("react-joyride"), { ssr: false });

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

  const handleCallback = useCallback(
    (data: CallBackProps) => {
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

  const steps = active
    ? TOURS[active].map((s) => ({
        target: s.target,
        title: t(`${active}.${s.key}.title`),
        content: t(`${active}.${s.key}.body`),
        placement: s.placement ?? "auto",
        disableBeacon: true,
        spotlightClicks: s.spotlightClicks ?? false,
        hideFooter: Boolean(s.advanceOn),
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
          showProgress
          showSkipButton
          disableScrolling={false}
          callback={handleCallback}
          locale={{
            back: t("nav.back"),
            next: t("nav.next"),
            skip: t("nav.skip"),
            last: t("nav.done"),
          }}
          styles={{
            options: {
              zIndex: 10050,
              primaryColor: "#5D7052",
              textColor: "#2C2C24",
              backgroundColor: "#FEFEFA",
              arrowColor: "#FEFEFA",
              overlayColor: "rgba(44, 44, 36, 0.55)",
            },
            tooltip: { borderRadius: 16, fontFamily: "inherit" },
            buttonNext: { borderRadius: 999, padding: "8px 18px", fontWeight: 700 },
            buttonBack: { color: "#676256" },
          }}
        />
      ) : null}
    </TourContext.Provider>
  );
}
```

Notes for the implementer: verify the exact exports of react-joyride v3 (`ACTIONS/EVENTS/STATUS`, `CallBackProps`, `Placement`) against `node_modules/react-joyride/dist/index.d.ts` — v3 renamed some v2 types; adapt imports, keep behavior. If `title` isn't a supported step field in v3, render title inside `content` as a heading node.

- [ ] **Step 6: StartTour + HelpButton**

`src/components/tours/StartTour.tsx`:

```tsx
"use client";

import { useEffect } from "react";
import { useTours } from "./TourProvider";
import type { TourKey } from "./tourTypes";

// Server pages render this marker to declare which tour(s) fit their current
// state, in priority order. The provider runs the first not-yet-completed one.
export function StartTour({ tours }: { tours: TourKey[] }) {
  const { register } = useTours();
  useEffect(() => {
    register(tours);
    return () => register([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(tours)]);
  return null;
}
```

`src/components/tours/HelpButton.tsx`:

```tsx
"use client";

import { Question } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import { useTours } from "./TourProvider";

export function HelpButton() {
  const t = useTranslations("tours");
  const { replay } = useTours();
  return (
    <button
      type="button"
      onClick={replay}
      aria-label={t("helpLabel")}
      title={t("helpLabel")}
      className="flex h-9 w-9 items-center justify-center rounded-full text-[#676256] transition-colors hover:bg-[#5D7052]/10 hover:text-[#2C2C24]"
    >
      <Question size={20} weight="bold" aria-hidden />
    </button>
  );
}
```

- [ ] **Step 7: Wire the layout** — in `src/app/(app)/layout.tsx`: wrap the returned `<PaperShell>` in `<TourProvider>` and add `<HelpButton />` as the FIRST element of the existing `rightSlot` fragment (before Log out). Read the file first; keep everything else byte-identical. PaperShell/NavPill are server components — that's fine, HelpButton/TourProvider are client leaves.

- [ ] **Step 8: i18n namespace** — add `"tours"` to `NAMESPACES` in `src/i18n/config.ts`. Create `messages/en/tours.json`:

```json
{
  "helpLabel": "Show me around this page",
  "nav": { "back": "Back", "next": "Next", "skip": "Skip", "done": "Got it" },
  "settings": {
    "intro": { "title": "Make Nexus yours", "body": "A quick look at the settings that matter most." },
    "languages": { "title": "Languages", "body": "Interface language changes the app; native language is what word translations and explanations use." },
    "exam": { "title": "Your exam", "body": "Set your exam and date — the study plan and dashboard build around them." },
    "learning": { "title": "Learning preferences", "body": "Control explanations in your language, daily word-save limits, and your account data." }
  }
}
```

Copy the SAME file to `messages/ro/tours.json`, `messages/es/tours.json`, `messages/fr/tours.json` (placeholder-seeding; Task 6 translates). Run `npm run i18n:check` — must pass.

- [ ] **Step 9: Prove it on Settings** — add `data-tour="settings-languages"`, `data-tour="settings-exam"`, `data-tour="settings-learning"` to the three matching section wrappers in `src/components/SettingsForm.tsx` (read the file; attach to the section `Card`/`div` that visually contains each group), and render `<StartTour tours={["settings"]} />` from `src/app/(app)/settings/page.tsx`.

- [ ] **Step 10: Verify**

```bash
npx tsc --noEmit
npm run i18n:check
```
Expected: both clean. Then (only if no dev server is running) `npm run build` — clean.

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json src/lib/profile/types.ts src/actions/tours.ts src/components/tours src/app/"(app)"/layout.tsx src/app/"(app)"/settings/page.tsx src/components/SettingsForm.tsx src/i18n/config.ts messages/en/tours.json messages/ro/tours.json messages/es/tours.json messages/fr/tours.json
git commit -m "feat(tours): walkthrough foundation - provider, persistence, help button, settings tour"
```

---

### Task 2: Dashboard (data + empty variants) and Placement tours

**Files:**
- Modify: `src/components/tours/registry.ts` (fill `dashboard`, `dashboardEmpty`, `placement`)
- Modify: `messages/{en,ro,es,fr}/tours.json` (add the three tours' copy — EN authored, ro/es/fr seeded with EN)
- Modify: `src/app/(app)/dashboard/page.tsx` (StartTour + data-tour anchors)
- Modify: `src/components/dashboard/ExamSwitcher.tsx`, `src/components/dashboard/DoThisNextCard.tsx` (root `data-tour` attrs)
- Modify: `src/app/(app)/placement/page.tsx` (StartTour + one anchor)

**Interfaces:**
- Consumes: `StartTour`, `TOURS`, `TourStepDef` from Task 1.
- Produces: nothing new — pure registry/content.

- [ ] **Step 1: Anchors.** In `dashboard/page.tsx`: the empty-state `Card` gets `data-tour="dash-empty"`; its placement `Link` gets `data-tour="dash-empty-placement"`; its practice `Link` gets `data-tour="dash-empty-practice"`; the `ReadinessPanel`'s wrapping `Card` gets `data-tour="dash-readiness"`; the progress-chart `Card` gets `data-tour="dash-progress"`; the completed-papers wrapper gets `data-tour="dash-papers"`. In `ExamSwitcher.tsx` root element: `data-tour="dash-exam"`. In `DoThisNextCard.tsx` root Card: `data-tour="dash-next"`. In `placement/page.tsx`: the main content wrapper gets `data-tour="placement-body"`.

- [ ] **Step 2: StartTour declarations.** In `dashboard/page.tsx` render (inside the returned tree, anywhere):
  - when `diag.hasData`: `<StartTour tours={["dashboard"]} />`
  - else: `<StartTour tours={["dashboardEmpty"]} />`
  This automatically implements the handoff rule: a user who finished `dashboardEmpty` gets the full `dashboard` tour the first time the page renders with data. In `placement/page.tsx`: `<StartTour tours={["placement"]} />`.

- [ ] **Step 3: Registry entries** (exact):

```ts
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
```

- [ ] **Step 4: Copy (EN, approved verbatim)** — add to `messages/en/tours.json` (and seed the other 3):

```json
"dashboard": {
  "intro": { "title": "Welcome to Nexus!", "body": "This is your Dashboard — everything here updates automatically as you practise. Let's take a quick look." },
  "exam": { "title": "Your exam", "body": "You're preparing for this exam. Switch it anytime — every number on this page rescopes to the exam you pick." },
  "next": { "title": "Do this next", "body": "Never wonder what to study. This card always shows your single best next action, based on your weakest skill and due reviews." },
  "readiness": { "title": "Exam readiness", "body": "Your readiness, per skill. Untested skills don't drag you down — practise each skill once to unlock the full picture." },
  "progress": { "title": "Your progress", "body": "Your score trend and totals over time. Every paper you complete lands here." },
  "papers": { "title": "Completed papers", "body": "Reopen any past paper from here to review answers and explanations. Tip: the ? button top-right replays this tour." }
},
"dashboardEmpty": {
  "intro": { "title": "Welcome to Nexus!", "body": "This dashboard will fill with your progress automatically — but right now it's empty because you haven't done anything yet. Let's fix that." },
  "exam": { "title": "Pick your exam", "body": "First, make sure this shows the exam you're actually preparing for — everything gets built around it." },
  "empty": { "title": "Two ways to start", "body": "Two ways to start, and one is smarter:" },
  "placement": { "title": "Find your level", "body": "Not sure of your level? Take the placement test — about 10 minutes, it adapts to your answers, estimates your level per skill, and seeds your study plan. Strongly recommended as your first step." },
  "practice": { "title": "Or dive right in", "body": "Already know your level? Jump straight into a real paper instead. Either way, come back here and this page will be alive." }
},
"placement": {
  "intro": { "title": "Find your level", "body": "This test finds your level so Nexus can meet you there. Questions adapt to your answers — it gets harder when you're right, easier when you're not. Answer honestly; there's no penalty and nothing here counts against your progress." },
  "finish": { "title": "What happens after", "body": "When you finish, your level is saved to your profile and your dashboard and study plan calibrate to it." }
}
```

- [ ] **Step 5: Verify** — `npx tsc --noEmit` + `npm run i18n:check` clean.

- [ ] **Step 6: Commit**

```bash
git add src/components/tours/registry.ts messages/en/tours.json messages/ro/tours.json messages/es/tours.json messages/fr/tours.json src/app/"(app)"/dashboard/page.tsx src/app/"(app)"/placement/page.tsx src/components/dashboard/ExamSwitcher.tsx src/components/dashboard/DoThisNextCard.tsx
git commit -m "feat(tours): dashboard (data + empty) and placement tours"
```

---

### Task 3: Practice and Mistakes tours

**Files:**
- Modify: `src/components/tours/registry.ts` (fill `practice`, `mistakes`)
- Modify: `messages/{en,ro,es,fr}/tours.json`
- Modify: `src/app/(app)/practice/page.tsx` (StartTour + section anchors: the three `<Section>`/header wrappers for exam-realism, your-content, speaking-lab)
- Modify: `src/components/PracticeSelectorForm.tsx` (`data-tour="practice-selector"` on the form root, `data-tour="practice-begin"` on the begin bar/button)
- Modify: `src/app/(app)/dashboard/mistakes/page.tsx` and/or `src/components/DashboardMistakesHub.tsx` (StartTour + anchors)

**Interfaces:** consumes Task 1 primitives only.

- [ ] **Step 1: Practice anchors + StartTour.** Read `practice/page.tsx`: anchor the exam-realism section header block `data-tour="practice-realism"`, your-content `data-tour="practice-content"`, speaking-lab `data-tour="practice-speaking"`. Anchor the selector form root and begin control in `PracticeSelectorForm.tsx`. Render `<StartTour tours={["practice"]} />` from the page.

- [ ] **Step 2: Practice registry entry:**

```ts
  practice: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="practice-selector"]', key: "selector" },
    { target: '[data-tour="practice-begin"]', key: "begin" },
    { target: '[data-tour="practice-realism"]', key: "realism" },
    { target: '[data-tour="practice-content"]', key: "content" },
    { target: '[data-tour="practice-speaking"]', key: "speaking" },
  ],
```

- [ ] **Step 3: Mistakes anchors.** Read `DashboardMistakesHub.tsx` FIRST — it's large and mode-driven. Anchors, all in the default (`mistakes`) mode render path: the top triage/summary block `data-tour="mist-triage"` (VERIFY what actually renders at the top of the mistakes page today — if the daily-triage section was removed, anchor the page's summary header instead and keep the copy generic "Your daily priorities"); the first part-group card `data-tour="mist-library"`; the per-part practice-links row (the always-visible "practice similar"/"retry exact" pair) `data-tour="mist-practice"`; the drill-sets entry (the button/link that opens the drill-sets view — `navigateToDrillSets` trigger) `data-tour="mist-drillsets"`; a dismiss control on a mistake row `data-tour="mist-dismiss"` (find where dismiss renders — likely inside the expanded group; if it only exists when a group is expanded, keep the step — TARGET_NOT_FOUND auto-skips when collapsed); the review-queue card/CTA `data-tour="mist-review"`. Render `<StartTour tours={["mistakes"]} />` only in the default mode (not during drills).

- [ ] **Step 4: Mistakes registry entry:**

```ts
  mistakes: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="mist-triage"]', key: "triage" },
    { target: '[data-tour="mist-library"]', key: "library" },
    { target: '[data-tour="mist-practice"]', key: "practice" },
    { target: '[data-tour="mist-drillsets"]', key: "drillsets" },
    { target: '[data-tour="mist-dismiss"]', key: "dismiss" },
    { target: '[data-tour="mist-review"]', key: "review" },
  ],
```

- [ ] **Step 5: Copy (EN, approved verbatim; seed ro/es/fr):**

```json
"practice": {
  "intro": { "title": "Practise real papers", "body": "This is where you practise real exam papers — 20 exams across English, Spanish and French." },
  "selector": { "title": "Pick exam and part", "body": "Pick your exam and a paper part. Each part is a real task type from the actual exam." },
  "begin": { "title": "Begin", "body": "Hit Begin and a fresh, unique paper is generated for you — you'll never get the same one twice." },
  "realism": { "title": "The real thing", "body": "Ready for the real thing? Timed mocks simulate full exam conditions, and the test builder lets you assemble a custom paper. You can also print worksheets as PDF." },
  "content": { "title": "Your own content", "body": "Paste any text you're reading and turn it into exercises, or drill your own word list in context." },
  "speaking": { "title": "Speaking lab", "body": "Live speaking practice with an AI examiner — full interviews, shadowing, and word-stress drills. Just talk; it listens and grades." }
},
"mistakes": {
  "intro": { "title": "Your mistakes, collected", "body": "Every mistake you make is collected here so it never happens twice." },
  "triage": { "title": "Today's focus", "body": "Your daily priorities: what to review today, picked automatically." },
  "library": { "title": "The mistake library", "body": "Mistakes grouped by exam part. Expand a part to see each question you missed." },
  "practice": { "title": "Fix a weak part", "body": "Two ways to fix a weak part: 'Practice similar' generates new questions targeting the same skill; 'Retry exact' replays the original questions." },
  "drillsets": { "title": "Build your own drill set", "body": "Hand-pick specific mistakes from the library into a named drill set — your personal worksheet. Drill it as many times as you want; your sets live in the Drill sets view." },
  "dismiss": { "title": "Remove a mistake", "body": "Done with a mistake, or it was a one-off typo? Dismiss it and it leaves the library and stops counting against your stats. This is how you keep the library honest." },
  "review": { "title": "The review queue", "body": "Fixed mistakes come back for a check-up on a schedule — clear the queue and they're gone for good." }
},
```

- [ ] **Step 6: Verify** — `npx tsc --noEmit` + `npm run i18n:check` clean.

- [ ] **Step 7: Commit** — stage the touched files (registry, 4 catalogs, practice page, selector form, mistakes page/hub), message `feat(tours): practice and mistakes tours`.

---

### Task 4: Classes state-aware tours (neutral / student / teacher)

**Files:**
- Modify: `src/components/tours/registry.ts` (fill the three `classes*` tours)
- Modify: `messages/{en,ro,es,fr}/tours.json`
- Modify: `src/app/(app)/classes/page.tsx` (StartTour with computed state + anchors)
- Modify (anchors as needed): `src/components/classroom/ClassCard.tsx`, `src/components/classroom/AssignmentList.tsx`, the join-by-code form component, the create-class form component (read `classes/page.tsx` imports for exact names)

**Interfaces:** consumes Task 1 primitives.

- [ ] **Step 1: State + StartTour.** `classes/page.tsx` already computes `isTeacher`, `teacherClasses`, member classes, `myAssignments`. Declare:

```tsx
const classTour =
  isTeacher && teacherClasses.length > 0
    ? "classesTeacher"
    : memberClasses.length > 0
      ? "classesStudent"
      : "classesNeutral";
// ...inside the returned tree:
<StartTour tours={[classTour]} />
```

(Use the page's actual member-classes variable name.) Each variant fires once, at the moment it first becomes true — the neutral tour on day one, the student tour after the first join, the teacher tour after the first class is created.

- [ ] **Step 2: Anchors.** Neutral view: join-by-code form `data-tour="cls-join"`, assignments area `data-tour="cls-assignments"`, create-class form/card `data-tour="cls-create"`. Student view: first joined class card `data-tour="cls-mycard"` (reuses ClassCard — put the attr on the member-list wrapper in the page instead of inside ClassCard, to avoid teacher/student collision). Teacher view: first teacher class card wrapper `data-tour="cls-teachcard"`, and inside the class detail is out of scope — the teacher steps for join-code/assign/gradebook anchor the teacher card and describe what's inside (`placement: "bottom"`), EXCEPT if `classes/page.tsx` renders those controls directly (read it; if join code/assign/gradebook only exist on `/classes/[classId]`, then teacher steps 2-4 all target the teacher card wrapper and the copy already says "open a class to...", which reads correctly).

- [ ] **Step 3: Registry entries:**

```ts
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
    { target: '[data-tour="cls-teachcard"]', key: "card" },
    { target: '[data-tour="cls-teachcard"]', key: "assign" },
    { target: '[data-tour="cls-teachcard"]', key: "gradebook" },
  ],
```

(If the page DOES render join-code/assign/gradebook controls at this level, split the teacher steps onto their real anchors instead — prefer real anchors whenever they exist.)

- [ ] **Step 4: Copy (EN, approved verbatim; seed ro/es/fr):**

```json
"classesNeutral": {
  "intro": { "title": "Classes", "body": "Classes connect learners with teachers. Right now you're neither — and you can become either, or both." },
  "join": { "title": "Join a class", "body": "Got a code from a teacher? Enter it here and their assignments will show up for you." },
  "assignments": { "title": "Your homework", "body": "Homework from your teachers will appear here with deadlines — empty until you join a class." },
  "create": { "title": "Or be the teacher", "body": "Create a class and you get teacher tools — roster, homework assignment, and a gradebook. Creating your first class upgrades your account automatically." }
},
"classesStudent": {
  "card": { "title": "You're in!", "body": "Open the class to see details." },
  "assignments": { "title": "Assignments", "body": "Homework and deadlines from your teacher live here — completed work grades itself." },
  "another": { "title": "More classes", "body": "You can be in several classes at once." }
},
"classesTeacher": {
  "card": { "title": "Your class", "body": "Open it for the roster and each student's live progress. Share the join code inside — students enter it to join." },
  "assign": { "title": "Assign homework", "body": "Inside the class you can assign any part of any exam, or a custom test, with a deadline." },
  "gradebook": { "title": "The gradebook", "body": "Submissions grade themselves — open any cell to see the student's actual paper." }
},
```

- [ ] **Step 5: Verify** — `npx tsc --noEmit` + `npm run i18n:check` clean.

- [ ] **Step 6: Commit** — stage touched files, message `feat(tours): state-aware classes tours (neutral/student/teacher)`.

---

### Task 5: Learn interactive tour (feed + reader + tabs follow-up)

**Files:**
- Modify: `src/components/tours/registry.ts` (fill `learnFeed`, `learnFeedTabs`, `learnReader`)
- Modify: `messages/{en,ro,es,fr}/tours.json`
- Modify: `src/app/(app)/learn/page.tsx` (StartTour priority list)
- Modify: `src/components/learn/ExploreFeed.tsx` (anchors + two `emitTourEvent` calls)
- Modify: `src/components/learn/NewsCard.tsx` (or wherever the article link renders — emit on click)
- Modify: the reader route page under `src/app/(app)/learn/read/[id]/` (StartTour)
- Modify: `src/components/learn/ArticleReader.tsx` + `src/components/learn/reader/GlossedText.tsx` (anchors + gloss-open emit)

**Interfaces:**
- Consumes: `emitTourEvent` from `tourBus.ts`; `StartTour`.
- Event names (exact): `"learn:feedLoaded"`, `"learn:articleOpened"`, `"learn:glossOpened"`.

- [ ] **Step 1: Feed anchors + events.** In `ExploreFeed.tsx`: the topic search input/form gets `data-tour="learn-search"` (with `spotlightClicks` the user can type while spotlighted); the section-tabs row gets `data-tour="learn-tabs"`; the feed grid/first card wrapper gets `data-tour="learn-feed"`. Emit `emitTourEvent("learn:feedLoaded")` where a USER-INITIATED search resolves successfully (the search submit handler's success path — not the initial load). In the article card's click/navigation handler (NewsCard link `onClick`), emit `emitTourEvent("learn:articleOpened")` — emitting just before navigation is fine; the provider finishes the tour synchronously.

- [ ] **Step 2: Reader anchors + events.** In `GlossedText.tsx` (or the gloss-bubble owner in `ArticleReader.tsx` — read both; the emit goes where the bubble OPENS): `emitTourEvent("learn:glossOpened")`. The gloss bubble's save button gets `data-tour="learn-save"` — NOTE the bubble mounts only when open, which is exactly when the save step shows (the step after `advanceOn: "learn:glossOpened"`), so the target exists by then. The article body wrapper gets `data-tour="learn-article"`. The "Talk about this" link/button gets `data-tour="learn-talk"`.

- [ ] **Step 3: StartTour declarations.** `learn/page.tsx`: `<StartTour tours={["learnFeed", "learnFeedTabs"]} />` — priority list: first visit runs the guided flow; the NEXT feed visit (learnFeed already done) runs the one-step tabs tour. Reader page: `<StartTour tours={["learnReader"]} />`.

- [ ] **Step 4: Registry entries:**

```ts
  learnFeed: [
    { target: "body", key: "intro", placement: "center" },
    { target: '[data-tour="learn-search"]', key: "search", spotlightClicks: true, advanceOn: "learn:feedLoaded" },
    { target: '[data-tour="learn-feed"]', key: "open", spotlightClicks: true, advanceOn: "learn:articleOpened" },
  ],
  learnFeedTabs: [
    { target: '[data-tour="learn-tabs"]', key: "tabs" },
  ],
  learnReader: [
    { target: '[data-tour="learn-article"]', key: "tap", spotlightClicks: true, advanceOn: "learn:glossOpened" },
    { target: '[data-tour="learn-save"]', key: "save" },
    { target: '[data-tour="learn-talk"]', key: "talk" },
  ],
```

- [ ] **Step 5: Copy (EN, approved verbatim; seed ro/es/fr):**

```json
"learnFeed": {
  "intro": { "title": "A different way to learn", "body": "Learn is different from exam practice: read real news about things you actually like, and build vocabulary while you read. Let's generate your first article — for real." },
  "search": { "title": "Pick any topic", "body": "Type any topic you're into — space, football, K-pop, anything — and hit search." },
  "open": { "title": "Your generated feed", "body": "These are real, current news stories rewritten at your level. Pick one that looks interesting and tap it." }
},
"learnFeedTabs": {
  "tabs": { "title": "The full loop", "body": "Your saved words live in Vocabulary; Theory is a full grammar notebook A1–C2. That's the loop: read → tap → save → talk." }
},
"learnReader": {
  "tap": { "title": "Here's the magic", "body": "Tap ANY word in the article." },
  "save": { "title": "Save it", "body": "That's an instant translation in your language. Tap save and this word enters your personal vocabulary — it'll come back for review at the right time." },
  "talk": { "title": "Talk about it", "body": "When you finish reading, talk about the story with an AI partner — it listens and gently corrects you after." }
},
```

- [ ] **Step 6: Verify interactively.** `npx tsc --noEmit` + `npm run i18n:check`. Then start the dev server, log in as `test@nexuswork.app`, clear the tour state (`localStorage.removeItem("nexus.tours.done")` + the profile prefs key via the app is fine to leave — localStorage empty is enough only if the server map is also empty for that key; simplest: use the HelpButton to replay), and walk the flow: search advances step 2, opening an article ends the feed tour, the reader tour waits for a word tap, the gloss bubble opens and the save step anchors to it. Fix what doesn't hold.

- [ ] **Step 7: Commit** — stage touched files, message `feat(tours): interactive learn walkthrough (search -> read -> tap -> save -> talk)`.

---

### Task 6: Translations (ro/es/fr) + final verification + push

**Files:**
- Modify: `messages/ro/tours.json`, `messages/es/tours.json`, `messages/fr/tours.json` (translate VALUES only — keys stay identical to EN)

**Interfaces:** none — content only.

- [ ] **Step 1: Translate** all three catalogs from `messages/en/tours.json`. Rules: match the app's existing register per language (read a sibling catalog like `messages/ro/dashboard.json` for tone); keep product nouns (Nexus, Learn, Theory tab names as used elsewhere — check `messages/ro/learn.json` for how tabs are already named and reuse those words); RO is Alex's native language — quality matters most there.

- [ ] **Step 2: Full verification**

```bash
npm run i18n:check
npx tsc --noEmit
npm run build
```
Expected: all clean (stop any dev server before building).

- [ ] **Step 3: Commit + push**

```bash
git add messages/ro/tours.json messages/es/tours.json messages/fr/tours.json
git commit -m "feat(tours): ro/es/fr translations for walkthrough tours"
git push
```
Push goes to `feat/item-bank` (the standing branch). Vercel builds the preview.

---

## Self-Review Notes

- **Spec coverage:** all approved tours present — Dashboard data (6) / empty (5), Placement (2), Practice (6), Mistakes (7 incl. drill sets + dismiss), Learn interactive (3 feed + 3 reader + 1 tabs follow-up = the approved 7), Classes ×3 state variants, Settings (4). "?" replay = HelpButton. First-run-per-tab = StartTour + completion map. Empty→data handoff = separate keys, StartTour picks by `diag.hasData`. Classes variant handoff = computed state key firing once each.
- **Known uncertainties the implementer must resolve by READING the file first:** react-joyride v3 type names (Step 5 note), whether the mistakes page still renders a triage section (Task 3 Step 3), where classes-page teacher controls actually live (Task 4 Step 2), exact gloss-bubble owner component (Task 5 Step 2). Each has an in-plan fallback.
- **Type consistency:** `TourKey`/`TourStepDef`/`TOURS`/`StartTour tours=[...]`/`emitTourEvent` names match across all tasks; event names are pinned in Task 5's Interfaces block.
