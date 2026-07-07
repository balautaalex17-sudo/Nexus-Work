// Dev-only client-side performance store for the local perf tester.
//
// Collects timing samples for the flows Alex cares about while using the app:
//   - exercise generation (click a practice part -> exercise visible)
//   - news feed / article load (click a story -> article visible; in-page fetches)
//   - route switching (how fast tabs/pages respond to a click)
//
// Gated three ways so it never touches real users OR other accounts:
//   1. NODE_ENV !== production (DEV_PERF) — stripped from prod entirely.
//   2. An "enabled" flag flipped on only for the allowed account (the layout
//      mounts the tracker, which enables it, ONLY for test@nexuswork.app).
//   3. The /dev/perf page + pill are also server-gated on that email.
//
// Samples are tagged with the DEVICE (mobile/desktop) at record time so the
// dashboard can separate the two. Timings are client-perceived wall-clock
// (performance.now) — what "how fast does it feel" actually means. Nothing is
// persisted; it lives in memory for the session and resets on reload.

export const DEV_PERF =
  process.env.NODE_ENV !== "production" && typeof performance !== "undefined";

export type PerfCategory = "exercise" | "article" | "news" | "action" | "nav";
export type PerfDevice = "mobile" | "desktop";
export type VitalRating = "good" | "needs-improvement" | "poor";

export interface PerfSample {
  id: number;
  label: string;
  category: PerfCategory;
  device: PerfDevice;
  ms: number;
  at: number; // epoch ms, for display ordering
}

export type MetricUnit = "ms" | "score" | "MB" | "GB" | "Mbps" | "count" | "text" | "";

// A point-in-time gauge (latest value wins), as opposed to PerfSample which is
// an event stream. Covers Web Vitals, Next.js render metrics, the full
// navigation-timing waterfall, paint, resources, memory, and device/network.
export interface Metric {
  group: string; // "Web Vitals" | "Next.js render" | "Navigation" | ...
  name: string;
  value: number;
  unit: MetricUnit;
  text?: string; // for non-numeric gauges (effective type, viewport, ...)
  rating?: VitalRating;
  device: PerfDevice;
  at: number;
}

// Google's Core Web Vitals thresholds [good-max, needs-improvement-max]. CLS is
// unitless; the rest are milliseconds.
export const VITAL_THRESHOLDS: Record<string, [number, number]> = {
  LCP: [2500, 4000],
  INP: [200, 500],
  CLS: [0.1, 0.25],
  FCP: [1800, 3000],
  TTFB: [800, 1800],
  FID: [100, 300],
};

function vitalRating(name: string, value: number): VitalRating {
  const t = VITAL_THRESHOLDS[name];
  if (!t) return "good";
  return value <= t[0] ? "good" : value <= t[1] ? "needs-improvement" : "poor";
}

const MAX_SAMPLES = 400;
// The viewport width (px) below which we count a sample as "mobile". Matches the
// app's md: breakpoint, which is where the mobile/desktop layouts diverge.
const MOBILE_MAX = 768;

let samples: PerfSample[] = [];
let gauges: Record<string, Metric> = {}; // keyed `${group}|${name}|${device}`
// Stable snapshot of Object.values(gauges), reassigned only on change —
// getSnapshot must return the same reference between updates or React loops.
let metricsList: Metric[] = [];
let nextId = 1;
// Only the allowed account flips this on (see NavPerfTracker). Default false so
// nothing records until that account's session confirms it.
let enabled = false;
const listeners = new Set<() => void>();

// The moment of the user's last interaction (pointerdown/click). A client
// navigation is virtually always preceded by a click in the same gesture, so
// this is a reliable "when did the user act" start point for both <Link> clicks
// and router.push()-from-a-button (e.g. "Another like this").
let interactionAt: number | null = null;

function emit() {
  for (const cb of listeners) cb();
}

function on(): boolean {
  return DEV_PERF && enabled;
}

function currentDevice(): PerfDevice {
  return typeof window !== "undefined" && window.innerWidth < MOBILE_MAX ? "mobile" : "desktop";
}

/** Enable/disable recording. Only the allowed account calls this with `true`. */
export function setPerfEnabled(v: boolean): void {
  enabled = DEV_PERF && v;
  emit();
}

export function isPerfEnabled(): boolean {
  return on();
}

/** Stamp the start of a user gesture. Cheap; called on every click in dev. */
export function markInteraction(): void {
  if (!on()) return;
  interactionAt = performance.now();
}

export function getInteractionAt(): number | null {
  return interactionAt;
}

export function recordPerf(label: string, category: PerfCategory, ms: number): void {
  if (!on()) return;
  if (!Number.isFinite(ms) || ms < 0) return;
  samples = [
    { id: nextId++, label, category, device: currentDevice(), ms: Math.round(ms), at: Date.now() },
    ...samples,
  ].slice(0, MAX_SAMPLES);
  emit();
}

/** Time an async call and record it. Returns the wrapped promise's result. */
export async function measurePerf<T>(
  label: string,
  category: PerfCategory,
  fn: () => Promise<T>,
): Promise<T> {
  if (!on()) return fn();
  const t0 = performance.now();
  try {
    return await fn();
  } finally {
    recordPerf(label, category, performance.now() - t0);
  }
}

/**
 * Record the elapsed time from the last user interaction to *now*. Used by
 * content-ready markers mounted inside the generated content (exercise,
 * article) so the number reflects click -> content-visible, not just click ->
 * loading-skeleton.
 */
export function recordSinceInteraction(label: string, category: PerfCategory): void {
  if (!on() || interactionAt === null) return;
  recordPerf(label, category, performance.now() - interactionAt);
}

export function getSamples(): PerfSample[] {
  return samples;
}

// --- Gauges (point-in-time metrics) ---------------------------------------

// Gated on DEV_PERF only (not `enabled`): the collector is mounted solely for
// the allowed account, and early page-load metrics (nav timing, TTFB, FCP) can
// fire before the tracker's enable effect runs — we don't want to drop those.
export function recordMetric(m: {
  group: string;
  name: string;
  value: number;
  unit: MetricUnit;
  text?: string;
  rating?: VitalRating;
}): void {
  if (!DEV_PERF) return;
  const device = currentDevice();
  const key = `${m.group}|${m.name}|${device}`;
  gauges = { ...gauges, [key]: { ...m, device, at: Date.now() } };
  // Recompute the cached list ONLY on change: useSyncExternalStore requires
  // getSnapshot to return a stable reference between updates, so getMetrics
  // must never allocate per call (Object.values there = infinite render loop).
  metricsList = Object.values(gauges);
  emit();
}

/** Record a Core Web Vital by name; rating + unit derived automatically. */
export function recordWebVital(name: string, value: number): void {
  if (!VITAL_THRESHOLDS[name]) return; // only the core vitals
  recordMetric({
    group: "Web Vitals",
    name,
    value,
    unit: name === "CLS" ? "score" : "ms",
    rating: vitalRating(name, value),
  });
}

export function getMetrics(): Metric[] {
  return metricsList;
}

export function clearSamples(): void {
  samples = [];
  gauges = {};
  metricsList = [];
  emit();
}

export function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
