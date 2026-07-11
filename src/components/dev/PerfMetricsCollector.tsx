"use client";

import { useEffect, useRef } from "react";
import { useReportWebVitals } from "next/web-vitals";
import { DEV_PERF, recordMetric, recordWebVital } from "@/lib/perf/store";

// Harvests every feasible browser performance signal into the dev perf store
// (Web Vitals, navigation waterfall, paint, long tasks/FPS, resources, memory,
// network, environment). Renders nothing. Only mounted in dev for the allowed
// account (see the (app) layout's `perfOn` gate) — but every effect still
// bails on !DEV_PERF and every browser API is feature-detected/try-caught, so
// an unsupported API (Firefox has no longtask/memory, Safari is missing most
// of this) degrades to "that gauge just never appears" instead of throwing.

/**
 * Runs `cb` once the page has fully loaded, then one more tick later so
 * late-populated navigation-timing fields (loadEventEnd, transferSize) are
 * actually there. If the page is already complete, just waits one tick.
 * Returns a disposer that removes the listener and cancels a pending timer,
 * so a fast unmount can never fire `cb` late.
 */
function afterLoad(cb: () => void): () => void {
  let cancelled = false;
  let timeoutId: number | undefined;
  const schedule = () => {
    timeoutId = window.setTimeout(() => {
      if (!cancelled) cb();
    }, 0);
  };
  if (document.readyState === "complete") {
    schedule();
    return () => {
      cancelled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }
  window.addEventListener("load", schedule);
  return () => {
    cancelled = true;
    window.removeEventListener("load", schedule);
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  };
}

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function getConnection(): NetworkInformationLike | undefined {
  try {
    return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  } catch {
    return undefined;
  }
}

export function PerfMetricsCollector() {
  // A. Web Vitals — the 6 core vitals plus any Next.js-* custom render
  // metrics (hydration/render/route-change-to-render). In practice the
  // Next.js-* names are a Pages Router artifact and rarely fire on an
  // App-Router-only app, so the "Next.js render" card will often just stay
  // empty (the dashboard already skips absent groups).
  useReportWebVitals((metric) => {
    if (!DEV_PERF) return;
    const name = metric.name;
    if (typeof name === "string" && name.startsWith("Next.js-")) {
      recordMetric({
        group: "Next.js render",
        name: name.slice("Next.js-".length),
        value: metric.value,
        unit: "ms",
      });
      return;
    }
    recordWebVital(name, metric.value); // no-ops for names it doesn't recognize
  });

  // B. Navigation timing — the full request/response/DOM waterfall from the
  // single "navigation" entry. Read after load so every field (loadEventEnd
  // especially) is populated.
  useEffect(() => {
    if (!DEV_PERF) return;
    return afterLoad(() => {
      try {
        const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
        if (!entry) return;

        const rows: { name: string; value: number; unit: "ms" | "MB" }[] = [
          { name: "Redirect", value: entry.redirectEnd - entry.redirectStart, unit: "ms" },
          { name: "DNS lookup", value: entry.domainLookupEnd - entry.domainLookupStart, unit: "ms" },
          { name: "TCP connect", value: entry.connectEnd - entry.connectStart, unit: "ms" },
          ...(entry.secureConnectionStart > 0
            ? [
                {
                  name: "TLS handshake",
                  value: entry.connectEnd - entry.secureConnectionStart,
                  unit: "ms" as const,
                },
              ]
            : []),
          { name: "Request (TTFB)", value: entry.responseStart - entry.requestStart, unit: "ms" },
          { name: "Response download", value: entry.responseEnd - entry.responseStart, unit: "ms" },
          { name: "DOM interactive", value: entry.domInteractive - entry.startTime, unit: "ms" },
          {
            name: "DOMContentLoaded",
            value: entry.domContentLoadedEventEnd - entry.startTime,
            unit: "ms",
          },
          { name: "Full page load", value: entry.loadEventEnd - entry.startTime, unit: "ms" },
          { name: "HTML transfer", value: entry.transferSize / 1024 / 1024, unit: "MB" },
        ];

        for (const row of rows) {
          if (!Number.isFinite(row.value) || row.value < 0) continue;
          recordMetric({ group: "Navigation timing", name: row.name, value: row.value, unit: row.unit });
        }

        recordMetric({
          group: "Navigation timing",
          name: "Protocol",
          value: 0,
          unit: "text",
          text: entry.nextHopProtocol || "?",
        });
      } catch {
        // Nav timing can be unavailable behind some privacy settings.
      }
    });
  }, []);

  // C. Paint — First Paint / First Contentful Paint from the static "paint"
  // entries, plus a buffered LargestContentfulPaint observer (gives an LCP
  // reading even before web-vitals finalizes it on tab hide).
  useEffect(() => {
    if (!DEV_PERF) return;
    try {
      for (const entry of performance.getEntriesByType("paint")) {
        if (entry.name === "first-paint") {
          recordMetric({ group: "Paint", name: "First Paint", value: entry.startTime, unit: "ms" });
        } else if (entry.name === "first-contentful-paint") {
          recordMetric({
            group: "Paint",
            name: "First Contentful Paint",
            value: entry.startTime,
            unit: "ms",
          });
        }
      }
    } catch {
      // ignore
    }

    let observer: PerformanceObserver | undefined;
    try {
      if (PerformanceObserver.supportedEntryTypes?.includes("largest-contentful-paint")) {
        observer = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) {
            recordMetric({
              group: "Paint",
              name: "Largest Contentful Paint",
              value: last.startTime,
              unit: "ms",
            });
          }
        });
        observer.observe({ type: "largest-contentful-paint", buffered: true });
      }
    } catch {
      // unsupported (Safari, Firefox)
    }
    return () => observer?.disconnect();
  }, []);

  // D1. Main thread — long tasks. Firefox/Safari don't support this entry
  // type at all, hence the supportedEntryTypes feature-detect.
  const longtaskCount = useRef(0);
  const longtaskTotalMs = useRef(0);
  const longtaskLongestMs = useRef(0);
  useEffect(() => {
    if (!DEV_PERF) return;
    let observer: PerformanceObserver | undefined;
    try {
      if (PerformanceObserver.supportedEntryTypes?.includes("longtask")) {
        observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            longtaskCount.current += 1;
            longtaskTotalMs.current += entry.duration;
            longtaskLongestMs.current = Math.max(longtaskLongestMs.current, entry.duration);
          }
          recordMetric({
            group: "Main thread",
            name: "Long tasks",
            value: longtaskCount.current,
            unit: "count",
          });
          recordMetric({
            group: "Main thread",
            name: "Long task time",
            value: longtaskTotalMs.current,
            unit: "ms",
          });
          recordMetric({
            group: "Main thread",
            name: "Longest task",
            value: longtaskLongestMs.current,
            unit: "ms",
          });
        });
        observer.observe({ type: "longtask", buffered: true });
      }
    } catch {
      // unsupported (Firefox, Safari)
    }
    return () => observer?.disconnect();
  }, []);

  // D2. Main thread — a simple FPS meter (frames counted per wall-clock
  // second via requestAnimationFrame). Universally supported, no feature
  // detection needed.
  useEffect(() => {
    if (!DEV_PERF) return;
    let raf = 0;
    let frames = 0;
    let windowStart = performance.now();
    const tick = () => {
      frames += 1;
      const now = performance.now();
      const elapsed = now - windowStart;
      if (elapsed >= 1000) {
        recordMetric({
          group: "Main thread",
          name: "FPS",
          value: Math.round((frames * 1000) / elapsed),
          unit: "count",
        });
        frames = 0;
        windowStart = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // E + F. Resources and Memory — sampled once after load and every 10s
  // thereafter (interval cleared on unmount). Device-level facts that never
  // change during a session (deviceMemory, hardwareConcurrency) are recorded
  // once up front instead of on every tick.
  useEffect(() => {
    if (!DEV_PERF) return;

    try {
      const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
      if (typeof deviceMemory === "number") {
        recordMetric({ group: "Memory", name: "Device memory", value: deviceMemory, unit: "GB" });
      }
      if (typeof navigator.hardwareConcurrency === "number") {
        recordMetric({
          group: "Memory",
          name: "CPU cores",
          value: navigator.hardwareConcurrency,
          unit: "count",
        });
      }
    } catch {
      // ignore
    }

    function sample() {
      try {
        const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
        let transferred = 0;
        let scripts = 0;
        let stylesheets = 0;
        let images = 0;
        let fetchXhr = 0;
        for (const entry of entries) {
          transferred += entry.transferSize || 0;
          switch (entry.initiatorType) {
            case "script":
              scripts += 1;
              break;
            case "link":
            case "css":
              stylesheets += 1;
              break;
            case "img":
              images += 1;
              break;
            case "fetch":
            case "xmlhttprequest":
              fetchXhr += 1;
              break;
            default:
              break;
          }
        }
        recordMetric({ group: "Resources", name: "Requests", value: entries.length, unit: "count" });
        recordMetric({
          group: "Resources",
          name: "Transferred",
          value: transferred / 1024 / 1024,
          unit: "MB",
        });
        recordMetric({ group: "Resources", name: "Scripts", value: scripts, unit: "count" });
        recordMetric({ group: "Resources", name: "Stylesheets", value: stylesheets, unit: "count" });
        recordMetric({ group: "Resources", name: "Images", value: images, unit: "count" });
        recordMetric({ group: "Resources", name: "Fetch/XHR", value: fetchXhr, unit: "count" });
      } catch {
        // ignore
      }

      try {
        const mem = (
          performance as unknown as {
            memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number };
          }
        ).memory;
        if (mem) {
          recordMetric({
            group: "Memory",
            name: "JS heap used",
            value: mem.usedJSHeapSize / 1024 / 1024,
            unit: "MB",
          });
          recordMetric({
            group: "Memory",
            name: "JS heap limit",
            value: mem.jsHeapSizeLimit / 1024 / 1024,
            unit: "MB",
          });
        }
      } catch {
        // non-Chrome: performance.memory doesn't exist
      }
    }

    const disposeLoad = afterLoad(sample);
    const interval = window.setInterval(sample, 10_000);
    return () => {
      disposeLoad();
      window.clearInterval(interval);
    };
  }, []);

  // G. Network — connection type/quality, re-read on the connection's own
  // "change" event. Unsupported outside Chromium, so it silently no-ops.
  useEffect(() => {
    if (!DEV_PERF) return;
    const conn = getConnection();
    if (!conn) return;

    const read = () => {
      try {
        if (typeof conn.effectiveType === "string") {
          recordMetric({ group: "Network", name: "Connection", value: 0, unit: "text", text: conn.effectiveType });
        }
        if (typeof conn.downlink === "number") {
          recordMetric({ group: "Network", name: "Downlink", value: conn.downlink, unit: "Mbps" });
        }
        if (typeof conn.rtt === "number") {
          recordMetric({ group: "Network", name: "RTT", value: conn.rtt, unit: "ms" });
        }
        if (typeof conn.saveData === "boolean") {
          recordMetric({
            group: "Network",
            name: "Save-Data",
            value: 0,
            unit: "text",
            text: conn.saveData ? "on" : "off",
          });
        }
      } catch {
        // ignore
      }
    };

    read();
    try {
      conn.addEventListener?.("change", read);
    } catch {
      // ignore
    }
    return () => {
      try {
        conn.removeEventListener?.("change", read);
      } catch {
        // ignore
      }
    };
  }, []);

  // H. Environment — static-for-the-session device/viewport facts, recorded
  // once on mount.
  useEffect(() => {
    if (!DEV_PERF) return;
    try {
      recordMetric({
        group: "Environment",
        name: "Viewport",
        value: 0,
        unit: "text",
        text: `${window.innerWidth}×${window.innerHeight}`,
      });
      recordMetric({
        group: "Environment",
        name: "Device pixel ratio",
        value: window.devicePixelRatio,
        unit: "score",
      });
      recordMetric({
        group: "Environment",
        name: "Touch",
        value: 0,
        unit: "text",
        text: window.matchMedia("(pointer: coarse)").matches ? "yes" : "no",
      });
    } catch {
      // ignore
    }
  }, []);

  return null;
}
