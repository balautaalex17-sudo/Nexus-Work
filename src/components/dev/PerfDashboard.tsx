"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { generateExerciseAction } from "@/actions/practice";
import { getFeedBundleAction } from "@/actions/teaching";
import type { Exam, PartId } from "@/lib/exercises/types";
import {
  catalogPartsForExam,
  EXAM_FAMILIES,
  type CatalogPart,
  type PartGroupKey,
} from "@/lib/exams/partCatalog";
import {
  clearSamples,
  getMetrics,
  getSamples,
  measurePerf,
  subscribe,
  type Metric,
  type PerfCategory,
  type PerfDevice,
  type PerfSample,
} from "@/lib/perf/store";

// The live perf dashboard body (/dev/perf). Subscribes to the in-memory store
// and re-renders on every new sample. Locked to test@nexuswork.app + dev by the
// page. Stats are split by device (mobile/desktop), tagged at record time from
// the viewport width — so the SAME dashboard opened on a phone tags samples
// "mobile", and the Run test button benchmarks whatever device it runs on.

const CATEGORIES: { key: PerfCategory; label: string }[] = [
  { key: "exercise", label: "Exercise gen" },
  { key: "article", label: "Article load" },
  { key: "news", label: "News feed" },
  { key: "nav", label: "Route switch" },
  { key: "action", label: "Other actions" },
];

// Rough "feels" thresholds (ms) per category for the green/amber/red dot.
const THRESHOLDS: Record<PerfCategory, [number, number]> = {
  exercise: [3000, 8000],
  article: [2500, 6000],
  news: [2500, 6000],
  nav: [400, 1200],
  action: [1000, 3000],
};

// English labels for the exam-family optgroups and part-group captions — the
// dev dashboard has no i18n, so the catalog's labelKeys are mapped by hand.
const FAMILY_LABELS: Record<string, string> = {
  "selector.familyCambridge": "Cambridge",
  "selector.familyIelts": "IELTS",
  "selector.familyDele": "DELE",
  "selector.familyDelf": "DELF / DALF",
  "selector.familyToefl": "TOEFL",
};
const GROUP_LABELS: Record<PartGroupKey, string> = {
  useOfEnglish: "Use of English",
  reading: "Reading",
  writing: "Writing",
  listening: "Listening",
  speaking: "Speaking",
};
const GROUP_ORDER: PartGroupKey[] = ["useOfEnglish", "reading", "writing", "listening", "speaking"];

function tone(category: PerfCategory, ms: number): string {
  const [good, warn] = THRESHOLDS[category];
  if (ms <= good) return "#5D7052";
  if (ms <= warn) return "#B8892B";
  return "#A85448";
}

function fmt(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

function useSamples(): PerfSample[] {
  return useSyncExternalStore(subscribe, getSamples, () => getSamples());
}

function useMetrics(): Metric[] {
  return useSyncExternalStore(subscribe, getMetrics, () => getMetrics());
}

// --- Browser metrics (Web Vitals, navigation, paint, resources, ...) ------

// Fixed card order; groups with no data yet are simply skipped.
const METRIC_GROUP_ORDER = [
  "Web Vitals",
  "Next.js render",
  "Navigation timing",
  "Paint",
  "Main thread",
  "Resources",
  "Memory",
  "Network",
  "Environment",
];

// Deterministic row order for the two groups that read like a story
// (a waterfall / a fixed vitals lineup); everything else falls back to
// insertion order, which is fine since those groups have no natural sequence.
const VITALS_ROW_ORDER = ["LCP", "INP", "CLS", "FCP", "TTFB", "FID"];
const NAV_ROW_ORDER = [
  "Redirect",
  "DNS lookup",
  "TCP connect",
  "TLS handshake",
  "Request (TTFB)",
  "Response download",
  "DOM interactive",
  "DOMContentLoaded",
  "Full page load",
  "HTML transfer",
  "Protocol",
];

function rowOrderFor(group: string): string[] | null {
  if (group === "Web Vitals") return VITALS_ROW_ORDER;
  if (group === "Navigation timing") return NAV_ROW_ORDER;
  return null;
}

function ratingColor(rating: Metric["rating"]): string {
  if (rating === "good") return "#5D7052";
  if (rating === "needs-improvement") return "#B8892B";
  if (rating === "poor") return "#A85448";
  return "#2C2C24";
}

function formatMetricValue(m: Metric): string {
  switch (m.unit) {
    case "ms":
      return m.value >= 1000 ? `${(m.value / 1000).toFixed(2)}s` : `${Math.round(m.value)}ms`;
    case "score":
      // Round to 3 decimals then let JS's own number->string drop trailing
      // zeros (0.1000... -> "0.1", 2 -> "2").
      return String(Math.round(m.value * 1000) / 1000);
    case "MB":
      return `${m.value.toFixed(1)} MB`;
    case "GB":
      return `${Math.round(m.value * 10) / 10} GB`;
    case "Mbps":
      return `${Math.round(m.value * 100) / 100} Mbps`;
    case "count":
      return String(Math.round(m.value));
    case "text":
      return m.text ?? "";
    default:
      return String(m.value);
  }
}

function MetricValue({ metric }: { metric: Metric }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-bold tabular-nums"
      style={{ color: ratingColor(metric.rating) }}
    >
      <span aria-hidden>{metric.device === "mobile" ? "📱" : "🖥"}</span>
      {formatMetricValue(metric)}
    </span>
  );
}

// group -> name -> per-device latest reading.
type MetricsByGroup = Map<string, Map<string, Partial<Record<PerfDevice, Metric>>>>;

function groupMetrics(metrics: Metric[]): MetricsByGroup {
  const byGroup: MetricsByGroup = new Map();
  for (const m of metrics) {
    if (!byGroup.has(m.group)) byGroup.set(m.group, new Map());
    const names = byGroup.get(m.group)!;
    if (!names.has(m.name)) names.set(m.name, {});
    names.get(m.name)![m.device] = m;
  }
  return byGroup;
}

function BrowserMetricsSection({ metrics }: { metrics: Metric[] }) {
  const byGroup = groupMetrics(metrics);
  const groups = METRIC_GROUP_ORDER.filter((g) => byGroup.has(g));

  return (
    <div>
      <p className="text-sm font-bold text-[#2C2C24]">Browser metrics</p>
      <p className="mt-0.5 text-xs text-[#6E6A5B]">
        Web Vitals finalize as you interact / navigate; some values are Chrome-only.
      </p>

      {groups.length > 0 && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => {
            const names = byGroup.get(group)!;
            const order = rowOrderFor(group);
            const nameKeys = order
              ? [
                  ...order.filter((n) => names.has(n)),
                  ...[...names.keys()].filter((n) => !order.includes(n)),
                ]
              : [...names.keys()];
            return (
              <div
                key={group}
                className="rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 shadow-soft"
              >
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#6E6A5B]">{group}</p>
                <div className="mt-2 space-y-1.5">
                  {nameKeys.map((name) => {
                    const devices = names.get(name)!;
                    return (
                      <div key={name} className="flex items-baseline justify-between gap-2">
                        <span className="min-w-0 flex-1 truncate text-xs text-[#676256]">{name}</span>
                        <span className="flex flex-none items-center gap-2">
                          {devices.desktop && <MetricValue metric={devices.desktop} />}
                          {devices.mobile && <MetricValue metric={devices.mobile} />}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// One device's stats for a category (rendered as a row inside the card).
function DeviceStat({
  device,
  rows,
  category,
}: {
  device: PerfDevice;
  rows: PerfSample[];
  category: PerfCategory;
}) {
  const ms = rows.map((r) => r.ms);
  const last = rows[0]?.ms ?? null;
  return (
    <div className="flex items-baseline gap-2">
      <span className="w-14 flex-none text-xs font-semibold text-[#6E6A5B]">
        {device === "mobile" ? "📱 Mob" : "🖥 Desk"}
      </span>
      {last !== null ? (
        <span className="font-display text-lg font-bold" style={{ color: tone(category, last) }}>
          {fmt(last)}
        </span>
      ) : (
        <span className="font-display text-lg font-bold text-[#C9C3B6]">—</span>
      )}
      <span className="text-[11px] text-[#676256]">
        n {rows.length}
        {ms.length > 0 && ` · med ${fmt(median(ms))} · max ${fmt(Math.max(...ms))}`}
      </span>
    </div>
  );
}

function RunTestPanel() {
  const [exam, setExam] = useState<Exam>("FCE");
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(catalogPartsForExam("FCE").map((p) => p.id)),
  );
  const [runs, setRuns] = useState(3);
  const [topic, setTopic] = useState("Space");
  const [force, setForce] = useState(true);
  const [articles, setArticles] = useState(true);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [device, setDevice] = useState<string>("");
  // Stop is checked BEFORE each generation starts — it cannot abort the call
  // already in flight (server actions aren't cancellable), it just prevents
  // the next one from firing.
  const stopRef = useRef(false);

  useEffect(() => {
    setDevice(window.innerWidth < 768 ? "mobile 📱" : "desktop 🖥");
  }, []);

  const parts = catalogPartsForExam(exam);
  const chosen = parts.filter((p) => selected.has(p.id));
  const totalCalls = chosen.length * runs + runs + (articles ? runs : 0);

  const changeExam = (next: Exam) => {
    setExam(next);
    // Reset to all-selected for the new exam's roster.
    setSelected(new Set(catalogPartsForExam(next).map((p) => p.id)));
  };
  const togglePart = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runTest = async () => {
    if (running || chosen.length === 0) return;
    setRunning(true);
    setNote(null);
    stopRef.current = false;
    let fails = 0;
    let done = 0;
    let stopped = false;
    try {
      outer: for (let pi = 0; pi < chosen.length; pi++) {
        const part = chosen[pi];
        for (let i = 0; i < runs; i++) {
          if (stopRef.current) {
            stopped = true;
            break outer;
          }
          setProgress(`Part ${pi + 1}/${chosen.length} · run ${i + 1}/${runs} — ${exam}/${part.id}`);
          const r = await measurePerf(`test: gen ${exam}/${part.id}`, "exercise", () =>
            generateExerciseAction(exam, part.id as PartId),
          );
          done++;
          if (r && "error" in r) fails++;
        }
      }
      // News phase — keep the last bundle's article ids for the article phase.
      let feedIds: string[] = [];
      if (!stopped) {
        for (let i = 0; i < runs; i++) {
          if (stopRef.current) {
            stopped = true;
            break;
          }
          setProgress(`News ${i + 1}/${runs} — ${topic}`);
          const r = await measurePerf(`test: feed ${topic}`, "news", () =>
            getFeedBundleAction(topic, "B1", "en", force ? { force: true } : undefined),
          );
          done++;
          if (r && "error" in r) fails++;
          else if (r && "bundle" in r) feedIds = r.bundle.feed.map((f) => f.id);
        }
      }
      // Article phase — open a FRESH article from the feed we just fetched.
      // First open triggers the real AI body-leveling (that IS the article-gen
      // timing), so each run here is a real AI call; repeats of the same id
      // are cache hits.
      if (!stopped && articles) {
        if (feedIds.length === 0) {
          fails++;
        } else {
          for (let i = 0; i < runs; i++) {
            if (stopRef.current) {
              stopped = true;
              break;
            }
            setProgress(`Article ${i + 1}/${runs}`);
            const status = await measurePerf("test: article open", "article", async () => {
              try {
                const res = await fetch(`/learn/read/${feedIds[i % feedIds.length]}`, {
                  cache: "no-store",
                });
                await res.arrayBuffer().catch(() => {});
                return res.status;
              } catch {
                return 0;
              }
            });
            done++;
            if (status >= 400 || status === 0) fails++;
          }
        }
      }
      setNote(
        stopped
          ? `Stopped early — ${done} run(s) recorded${fails > 0 ? `, ${fails} error(s)` : ""}`
          : fails > 0
            ? `Done with ${fails} error(s) — check the log`
            : `Done — ${done} runs tagged ${device}`,
      );
    } finally {
      setRunning(false);
      setProgress(null);
    }
  };

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FBFAF4] p-5 shadow-soft">
      <div>
        <p className="text-sm font-bold text-[#2C2C24]">Run test</p>
        <p className="text-xs text-[#676256]">
          Benchmarks generation for the selected parts + a fresh news feed. Tags the current
          viewport{device && <span className="font-semibold"> ({device})</span>}. Each run is a
          real AI/API call; listening gens take up to ~90s each, and some speaking parts generate
          an image per run. Listening audio synthesis is not included (no Azure spend).
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-semibold text-[#45403A]">
          Exam
          <select
            value={exam}
            onChange={(e) => changeExam(e.target.value as Exam)}
            disabled={running}
            className="rounded-full border border-[#DED8CF] bg-[#FEFEFA] py-2 pl-3 pr-7 text-sm font-semibold text-[#45403A] outline-none focus:border-[#5D7052] disabled:opacity-50"
          >
            {EXAM_FAMILIES.map((family) => (
              <optgroup key={family.labelKey} label={FAMILY_LABELS[family.labelKey] ?? family.labelKey}>
                {family.exams.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-[#45403A]">
          News topic
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            disabled={running}
            className="w-36 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-sm text-[#2C2C24] outline-none focus:border-[#5D7052] disabled:opacity-50"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-[#45403A]">
          Runs each
          <input
            type="number"
            min={1}
            max={10}
            value={runs}
            onChange={(e) => setRuns(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
            disabled={running}
            className="w-20 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-sm text-[#2C2C24] outline-none focus:border-[#5D7052] disabled:opacity-50"
          />
        </label>

        <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-[#45403A]">
          <input
            type="checkbox"
            checked={force}
            onChange={(e) => setForce(e.target.checked)}
            disabled={running}
            className="accent-[#5D7052]"
          />
          Force fresh feed
        </label>

        <label className="flex items-center gap-2 pb-2 text-xs font-semibold text-[#45403A]">
          <input
            type="checkbox"
            checked={articles}
            onChange={(e) => setArticles(e.target.checked)}
            disabled={running}
            className="accent-[#5D7052]"
          />
          Article gen (opens fresh stories)
        </label>
      </div>

      {/* Part multi-select, grouped by paper. */}
      <div className="mt-3 rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#6E6A5B]">
            Parts ({chosen.length}/{parts.length})
          </p>
          <div className="flex gap-3 text-xs font-bold">
            <button
              type="button"
              disabled={running}
              onClick={() => setSelected(new Set(parts.map((p) => p.id)))}
              className="text-[#5D7052] transition-colors hover:text-[#4A5A41] disabled:opacity-50"
            >
              All
            </button>
            <button
              type="button"
              disabled={running}
              onClick={() => setSelected(new Set())}
              className="text-[#676256] transition-colors hover:text-[#45403A] disabled:opacity-50"
            >
              None
            </button>
          </div>
        </div>
        <div className="mt-2 space-y-2">
          {GROUP_ORDER.filter((g) => parts.some((p) => p.group === g)).map((group) => (
            <div key={group} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="w-28 flex-none text-xs font-semibold text-[#676256]">
                {GROUP_LABELS[group]}
              </span>
              {parts
                .filter((p) => p.group === group)
                .map((p: CatalogPart) => (
                  <label
                    key={p.id}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#45403A]"
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      onChange={() => togglePart(p.id)}
                      disabled={running}
                      className="accent-[#5D7052]"
                    />
                    {p.label}
                  </label>
                ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={runTest}
          disabled={running || chosen.length === 0}
          className="rounded-full bg-[#5D7052] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#4A5A41] active:scale-[0.98] disabled:opacity-50"
        >
          {running ? "Running…" : "Run test"}
        </button>
        {running && (
          <button
            type="button"
            onClick={() => {
              stopRef.current = true;
            }}
            className="rounded-full border border-[#A85448]/50 bg-[#FEFEFA] px-5 py-2.5 text-sm font-bold text-[#A85448] transition-colors hover:bg-[#A85448]/10"
          >
            Stop
          </button>
        )}
        <span className="text-xs font-semibold text-[#676256]">
          {chosen.length} part{chosen.length === 1 ? "" : "s"} × {runs} run
          {runs === 1 ? "" : "s"} + {runs} feed{articles ? ` + ${runs} article` : ""} ={" "}
          {totalCalls} AI calls
        </span>
      </div>

      {(progress || note) && (
        <p className="mt-3 text-xs font-semibold text-[#5D7052]">{progress ?? note}</p>
      )}
    </div>
  );
}

// --- Load simulator (virtual users against the local server) ---------------

interface LoadSnapshot {
  running: boolean;
  vus: number;
  durationSec: number;
  elapsedSec: number;
  total: number;
  errors: number;
  rps: number;
  p50: number;
  p95: number;
  p99: number;
  avg: number;
  perRoute: { path: string; count: number; errors: number; avgMs: number }[];
}

// users ≈ daily actives; VUs = the ~1% of them hitting the server at once.
const LOAD_PRESETS = [
  { label: "~1,000 users", vus: 10 },
  { label: "~10,000 users", vus: 100 },
  { label: "~100,000 users", vus: 1000 },
];

function feelVerdict(p95: number): { text: string; color: string } {
  if (p95 <= 600) return { text: "snappy — pages respond like a quiet day", color: "#5D7052" };
  if (p95 <= 1500) return { text: "usable — noticeable but fine", color: "#5D7052" };
  if (p95 <= 3000) return { text: "sluggish — users feel the strain", color: "#B8892B" };
  return { text: "painful — this scale needs infra upgrades", color: "#A85448" };
}

function LoadSimPanel() {
  const [vus, setVus] = useState(10);
  const [duration, setDuration] = useState(30);
  const [snap, setSnap] = useState<LoadSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = snap?.running ?? false;

  // Poll live stats while a run is active (+1 final snapshot after it ends).
  useEffect(() => {
    if (!busy && !running) return;
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/dev/load");
        if (res.ok) {
          const s = (await res.json()) as LoadSnapshot;
          setSnap(s);
          if (!s.running) setBusy(false);
        }
      } catch {
        /* poll failure is non-fatal */
      }
    }, 1000);
    return () => clearInterval(id);
  }, [busy, running]);

  const start = async (nVus: number) => {
    if (busy || running) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/dev/load", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ vus: nVus, durationSec: duration }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? `Failed to start (${res.status})`);
        setBusy(false);
      }
    } catch {
      setError("Failed to reach the load endpoint");
      setBusy(false);
    }
  };

  const stop = async () => {
    try {
      await fetch("/api/dev/load", { method: "DELETE" });
    } catch {
      /* ignore */
    }
  };

  const verdict = snap && snap.total > 20 ? feelVerdict(snap.p95) : null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FBFAF4] p-5 shadow-soft">
      <p className="text-sm font-bold text-[#2C2C24]">Simulate load</p>
      <p className="text-xs text-[#676256]">
        Fires virtual users at this server (dashboard, learn, practice with MOCKED exercise
        generation — zero OpenRouter/Azure spend). All VUs replay your session, so auth + DB +
        rendering run for real. One laptop generates and serves, and the dev server is slower
        than a prod build — read results as relative feel, not datacenter numbers. Errors at
        high VU counts usually mean Supabase free-tier limits: that IS the first real bottleneck.
      </p>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        {LOAD_PRESETS.map((p) => (
          <button
            key={p.vus}
            type="button"
            disabled={busy || running}
            onClick={() => {
              setVus(p.vus);
              void start(p.vus);
            }}
            className="rounded-full border border-[#5D7052]/40 bg-[#FEFEFA] px-4 py-2.5 text-sm font-bold text-[#5D7052] transition-colors hover:bg-[#5D7052] hover:text-white active:scale-[0.98] disabled:opacity-50"
          >
            {p.label}
            <span className="ml-1.5 text-xs font-semibold opacity-70">({p.vus} VU)</span>
          </button>
        ))}

        <label className="flex flex-col gap-1 text-xs font-semibold text-[#45403A]">
          Custom VUs
          <input
            type="number"
            min={1}
            max={1500}
            value={vus}
            onChange={(e) => setVus(Math.min(1500, Math.max(1, Number(e.target.value) || 1)))}
            disabled={busy || running}
            className="w-24 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-sm text-[#2C2C24] outline-none focus:border-[#5D7052] disabled:opacity-50"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-[#45403A]">
          Seconds
          <input
            type="number"
            min={5}
            max={120}
            value={duration}
            onChange={(e) => setDuration(Math.min(120, Math.max(5, Number(e.target.value) || 30)))}
            disabled={busy || running}
            className="w-20 rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-sm text-[#2C2C24] outline-none focus:border-[#5D7052] disabled:opacity-50"
          />
        </label>

        <button
          type="button"
          onClick={() => void start(vus)}
          disabled={busy || running}
          className="rounded-full bg-[#5D7052] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#4A5A41] active:scale-[0.98] disabled:opacity-50"
        >
          {busy || running ? "Running…" : "Start"}
        </button>
        {(busy || running) && (
          <button
            type="button"
            onClick={() => void stop()}
            className="rounded-full border border-[#A85448]/50 bg-[#FEFEFA] px-5 py-2.5 text-sm font-bold text-[#A85448] transition-colors hover:bg-[#A85448]/10"
          >
            Stop
          </button>
        )}
      </div>

      {error && <p className="mt-3 text-xs font-bold text-[#A85448]">{error}</p>}

      {snap && snap.total > 0 && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "VUs", value: String(snap.vus) },
              { label: "Req/s", value: String(snap.rps) },
              { label: "p50", value: `${snap.p50}ms` },
              { label: "p95", value: `${snap.p95}ms` },
              { label: "p99", value: `${snap.p99}ms` },
              {
                label: "Errors",
                value: `${snap.errors} (${snap.total ? Math.round((snap.errors / snap.total) * 100) : 0}%)`,
              },
            ].map((cell) => (
              <div key={cell.label} className="rounded-[1rem] border border-[#DED8CF] bg-[#FEFEFA] p-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#6E6A5B]">
                  {cell.label}
                </p>
                <p className="font-display text-lg font-bold text-[#2C2C24] tabular-nums">{cell.value}</p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-[1rem] border border-[#DED8CF] bg-[#FEFEFA]">
            {snap.perRoute
              .filter((r) => r.count > 0)
              .map((r) => (
                <div
                  key={r.path}
                  className="flex items-center justify-between gap-3 border-b border-[#EDE8E1] px-4 py-2 text-xs last:border-b-0"
                >
                  <span className="min-w-0 flex-1 truncate font-semibold text-[#45403A]">{r.path}</span>
                  <span className="flex-none text-[#676256]">×{r.count}</span>
                  <span className="flex-none font-bold tabular-nums text-[#2C2C24]">{r.avgMs}ms avg</span>
                  <span className={`flex-none tabular-nums ${r.errors > 0 ? "font-bold text-[#A85448]" : "text-[#6E6A5B]"}`}>
                    {r.errors} err
                  </span>
                </div>
              ))}
          </div>

          <p className="text-xs font-semibold text-[#676256]">
            {running
              ? `Running — ${Math.round(snap.elapsedSec)}s / ${snap.durationSec}s, ${snap.total} requests so far`
              : `Finished — ${snap.total} requests`}
            {verdict && (
              <>
                {" · "}
                <span style={{ color: verdict.color }}>{verdict.text}</span>
              </>
            )}
          </p>
        </div>
      )}

      {/* What each scale really needs beyond this laptop — the caps are known,
          so this is arithmetic, not measurement. */}
      <div className="mt-4 rounded-[1rem] border border-dashed border-[#DED8CF] bg-[#FEFEFA]/60 p-3 text-xs text-[#676256]">
        <p className="font-bold text-[#45403A]">At real scale you would also need:</p>
        <p className="mt-1">
          <span className="font-semibold">~1k users:</span> current free tiers mostly hold; AI ≈
          $50-100/day on haiku. <span className="font-semibold">~10k:</span> Supabase Pro +
          Azure S0 + Vercel Pro; AI ≈ $500-1k/day. <span className="font-semibold">~100k:</span>{" "}
          all of the above + a real rate limiter (consumeAiQuota is currently a no-op) + CDN
          caching of generated content; AI cost dominates everything.
        </p>
      </div>
    </div>
  );
}

export function PerfDashboard() {
  const samples = useSamples();
  const metrics = useMetrics();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow text-[#5D7052]">Local perf tester · test@nexuswork.app</p>
          <h1 className="font-display text-2xl font-bold text-[#2C2C24]">Speed dashboard</h1>
          <p className="mt-1 text-sm text-[#676256]">
            Live client-perceived timings, split by device. Use the app in another tab, or hit
            Run test. Dev-only, in-memory, resets on reload.
          </p>
        </div>
        <button
          type="button"
          onClick={clearSamples}
          className="rounded-full border border-[#DED8CF] bg-[#FEFEFA] px-4 py-2 text-sm font-bold text-[#45403A] transition-colors hover:border-[#A85448]/50 hover:text-[#A85448]"
        >
          Clear
        </button>
      </div>

      <RunTestPanel />

      <LoadSimPanel />

      <BrowserMetricsSection metrics={metrics} />

      {/* Summary cards per category, each split into desktop + mobile rows */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map(({ key, label }) => {
          const rows = samples.filter((s) => s.category === key);
          const desktop = rows.filter((s) => s.device === "desktop");
          const mobile = rows.filter((s) => s.device === "mobile");
          return (
            <div
              key={key}
              className="rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 shadow-soft"
            >
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#6E6A5B]">{label}</p>
              <div className="mt-2 space-y-1.5">
                <DeviceStat device="desktop" rows={desktop} category={key} />
                <DeviceStat device="mobile" rows={mobile} category={key} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Live log */}
      <div className="overflow-hidden rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] shadow-soft">
        <div className="border-b border-[#EDE8E1] px-5 py-3">
          <p className="text-sm font-bold text-[#2C2C24]">Recent ({samples.length})</p>
        </div>
        {samples.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#6E6A5B]">
            No samples yet. Hit Run test, or generate an exercise / open a story / switch tabs.
          </p>
        ) : (
          <div className="max-h-[55vh] divide-y divide-[#EDE8E1] overflow-y-auto">
            {samples.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-5 py-2.5">
                <span
                  className="h-2 w-2 flex-none rounded-full"
                  style={{ backgroundColor: tone(s.category, s.ms) }}
                  aria-hidden
                />
                <span className="w-6 flex-none text-center text-sm" title={s.device} aria-hidden>
                  {s.device === "mobile" ? "📱" : "🖥"}
                </span>
                <span className="w-24 flex-none text-xs font-bold uppercase tracking-wide text-[#6E6A5B]">
                  {s.category}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-[#45403A]">{s.label}</span>
                <span
                  className="flex-none font-mono text-sm font-bold tabular-nums"
                  style={{ color: tone(s.category, s.ms) }}
                >
                  {fmt(s.ms)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
