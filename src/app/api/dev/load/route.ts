import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Dev-only local load simulator. POST starts N virtual users (VUs) that hammer
// the app's own routes from inside the server process; GET returns a live
// stats snapshot; DELETE stops the run.
//
// Design notes (all deliberate):
// - The generator runs IN the target server. On one laptop the generator and
//   the server share CPU either way, and self-fetch keeps this zero-setup.
//   Numbers are a comparative "taste", not a datacenter benchmark.
// - The caller's own session cookie is replayed on every generated request, so
//   the whole stack runs authenticated (middleware -> Supabase auth -> RLS).
//   All VUs share one user; at high VU counts Supabase free-tier auth limits
//   will surface as errors — that is a REAL first-bottleneck finding, not noise.
// - Requests to the practice route carry `x-ai-mock: 1`, so exercise
//   "generation" replays stored fixtures (see src/lib/perf/aiMock.ts) — the
//   simulation never spends OpenRouter credits.
// - Fire-and-forget VU loops after the POST responds: fine locally (a
//   long-lived Node process), and the whole route 404s in production anyway.
//
// Gated like the rest of the perf tester: dev-only + test@nexuswork.app only.

export const dynamic = "force-dynamic";

const PERF_EMAIL = "test@nexuswork.app";
const MAX_VUS = 1500;
const MAX_DURATION_SEC = 120;
const RING_MAX = 100_000;

// The traffic mix: weighted toward the pages a real learner hits most. The
// practice part page triggers a (mocked) generation server-side on every hit.
// Article-read routes are appended per run from recent `leveled_articles` rows
// (see POST) so the reader page is exercised on its cache-hit path.
interface LoadRoute {
  path: string;
  weight: number;
  mock: boolean;
}
const BASE_ROUTES: LoadRoute[] = [
  { path: "/dashboard", weight: 3, mock: false },
  { path: "/learn", weight: 2, mock: false },
  { path: "/practice", weight: 1, mock: false },
  { path: "/practice/FCE/part5", weight: 2, mock: true },
  { path: "/dashboard/mistakes", weight: 1, mock: false },
];

interface RouteStat {
  count: number;
  errors: number;
  totalMs: number;
}

// Module-singleton run state — one run at a time, in-memory, dev-only.
const state = {
  running: false,
  stop: false,
  startedAt: 0,
  durationSec: 0,
  vus: 0,
  total: 0,
  errors: 0,
  // The mix actually used by the current run (BASE_ROUTES + article reads).
  routes: BASE_ROUTES as LoadRoute[],
  pick: [] as number[],
  // Latency ring buffer: keeps the most recent RING_MAX samples for
  // percentiles (recent-biased after wrap, which is what we want live).
  ring: new Float64Array(RING_MAX),
  ringCount: 0,
  ringIndex: 0,
  perRoute: [] as RouteStat[],
  // Completions per epoch-second for the live RPS readout.
  secCounts: new Map<number, number>(),
};

function record(routeIdx: number, ms: number, ok: boolean) {
  state.total++;
  if (!ok) state.errors++;
  const rs = state.perRoute[routeIdx];
  rs.count++;
  rs.totalMs += ms;
  if (!ok) rs.errors++;
  state.ring[state.ringIndex] = ms;
  state.ringIndex = (state.ringIndex + 1) % RING_MAX;
  if (state.ringCount < RING_MAX) state.ringCount++;
  const sec = Math.floor(Date.now() / 1000);
  state.secCounts.set(sec, (state.secCounts.get(sec) ?? 0) + 1);
  // Keep the map small.
  if (state.secCounts.size > 200) {
    for (const key of state.secCounts.keys()) {
      if (key < sec - 120) state.secCounts.delete(key);
    }
  }
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Math.round(sorted[idx]);
}

function snapshot() {
  const lat = Array.from(state.ring.subarray(0, state.ringCount)).sort((a, b) => a - b);
  const nowSec = Math.floor(Date.now() / 1000);
  // Average completed requests over the last 5 FULL seconds (the current
  // second is still filling, so it would understate).
  let rpsSum = 0;
  for (let s = nowSec - 5; s < nowSec; s++) rpsSum += state.secCounts.get(s) ?? 0;
  return {
    running: state.running,
    vus: state.vus,
    durationSec: state.durationSec,
    elapsedSec: state.startedAt ? Math.min(state.durationSec, (Date.now() - state.startedAt) / 1000) : 0,
    total: state.total,
    errors: state.errors,
    rps: Math.round((rpsSum / 5) * 10) / 10,
    p50: percentile(lat, 50),
    p95: percentile(lat, 95),
    p99: percentile(lat, 99),
    avg: lat.length ? Math.round(lat.reduce((a, b) => a + b, 0) / lat.length) : 0,
    perRoute: state.routes.map((r, i) => ({
      path: r.path,
      count: state.perRoute[i]?.count ?? 0,
      errors: state.perRoute[i]?.errors ?? 0,
      avgMs: state.perRoute[i]?.count ? Math.round(state.perRoute[i].totalMs / state.perRoute[i].count) : 0,
    })),
  };
}

async function deny(): Promise<NextResponse | null> {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.email !== PERF_EMAIL) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  return null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: NextRequest) {
  const denied = await deny();
  if (denied) return denied;
  if (state.running) {
    return NextResponse.json({ error: "a run is already active" }, { status: 409 });
  }

  const body = (await req.json().catch(() => ({}))) as { vus?: number; durationSec?: number };
  const vus = Math.min(MAX_VUS, Math.max(1, Math.round(Number(body.vus) || 10)));
  const durationSec = Math.min(MAX_DURATION_SEC, Math.max(5, Math.round(Number(body.durationSec) || 30)));
  // Replay the caller's session on every generated request.
  const cookie = req.headers.get("cookie") ?? "";
  const origin = req.nextUrl.origin;

  // Include real article reads in the mix: the two most recent cached articles.
  // Already-leveled rows serve from the leveled_articles cache (no AI call); a
  // rare not-yet-leveled row levels ONCE on first hit, then every subsequent
  // hit is a cache read — matching how real traffic shares the article cache.
  const routes: LoadRoute[] = [...BASE_ROUTES];
  try {
    const supabase = await createClient();
    const { data: articles } = await supabase
      .from("leveled_articles")
      .select("id")
      .order("created_at", { ascending: false })
      .limit(2);
    for (const row of articles ?? []) {
      routes.push({ path: `/learn/read/${row.id}`, weight: 1, mock: false });
    }
  } catch {
    // No articles cached yet — the mix just runs without the reader routes.
  }

  state.running = true;
  state.stop = false;
  state.startedAt = Date.now();
  state.durationSec = durationSec;
  state.vus = vus;
  state.total = 0;
  state.errors = 0;
  state.ringCount = 0;
  state.ringIndex = 0;
  state.routes = routes;
  state.pick = routes.flatMap((r, i) => Array<number>(r.weight).fill(i));
  state.perRoute = routes.map(() => ({ count: 0, errors: 0, totalMs: 0 }));
  state.secCounts.clear();

  const deadline = state.startedAt + durationSec * 1000;
  // Ramp VUs in over up to 5s so the start isn't a thundering herd.
  const rampMs = Math.min(5000, vus * 10);

  const vuLoop = async (i: number) => {
    await sleep((i / vus) * rampMs);
    while (!state.stop && Date.now() < deadline) {
      const idx = state.pick[Math.floor(Math.random() * state.pick.length)];
      const route = state.routes[idx];
      const t0 = performance.now();
      let ok = false;
      try {
        const res = await fetch(origin + route.path, {
          headers: { cookie, ...(route.mock ? { "x-ai-mock": "1" } : {}) },
          redirect: "manual",
          cache: "no-store",
        });
        // Redirects (3xx) count as served; 4xx/5xx are errors.
        ok = res.status < 400;
        // Drain the body so the socket is released back to the pool.
        await res.arrayBuffer().catch(() => {});
      } catch {
        ok = false;
      }
      record(idx, performance.now() - t0, ok);
      // Think time — a real user doesn't fire requests back-to-back.
      await sleep(100 + Math.random() * 400);
    }
  };

  void Promise.all(Array.from({ length: vus }, (_, i) => vuLoop(i))).finally(() => {
    state.running = false;
    state.stop = false;
  });

  return NextResponse.json({ started: true, vus, durationSec });
}

export async function GET() {
  const denied = await deny();
  if (denied) return denied;
  return NextResponse.json(snapshot());
}

export async function DELETE() {
  const denied = await deny();
  if (denied) return denied;
  state.stop = true;
  return NextResponse.json({ stopping: true });
}
