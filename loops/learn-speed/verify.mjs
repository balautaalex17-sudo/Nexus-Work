#!/usr/bin/env node
// learn-speed loop verifier — deterministic, binary exit code. No AI, no opinions.
//
// Usage:
//   node loops/learn-speed/verify.mjs iteration   -> regression gate for ONE iteration
//        (tsc + i18n parity green; pins reported informationally). exit 0 = iteration clean.
//   node loops/learn-speed/verify.mjs goal        -> the loop's exit predicate (default)
//        (all pins + evidence flags + fresh metrics meeting targets + tsc + i18n).
//        exit 0 = LOOP DONE, stop iterating.
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const mode = process.argv[2] === "iteration" ? "iteration" : "goal";
const fails = [];
const info = [];

function readRel(rel) {
  const p = path.join(root, rel);
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

// --- 1. Seam pins (exact identifiers the workers must use) ---
const PINS = [
  ["F1a entryCache (module cache for translateWordEntry)", "src/lib/teaching/translate.ts", /entryCache/],
  ["F1b saveArticleEntries (durable per-article entry cache)", "src/lib/teaching/news/feed.ts", /saveArticleEntries/],
  ["F2a prewarmLearnLanguage wired in setLearnLanguageAction", "src/actions/teaching.ts", /prewarmLearnLanguage/],
  ["F2b prewarmLearnLanguage implemented in warm layer", "src/lib/teaching/news/warm.ts", /prewarmLearnLanguage/],
  ["F3 scheduleVocabGlossFill (gloss fill off the serve path)", "src/actions/teaching.ts", /scheduleVocabGlossFill/],
  ["F4 GLOSS_CHUNK_CONCURRENCY raised to a single wave (4-6)", "src/lib/teaching/translate.ts", /GLOSS_CHUNK_CONCURRENCY\s*=\s*[4-6]\b/],
];
for (const [label, rel, re] of PINS) {
  const src = readRel(rel);
  const ok = src !== null && re.test(src);
  if (ok) info.push(`PIN ok: ${label}`);
  else if (mode === "goal") fails.push(`PIN missing: ${label} (${rel})`);
  else info.push(`PIN pending: ${label}`);
}

// --- 2. Evidence flags in STATE.md (set by the orchestrator, goal mode only) ---
if (mode === "goal") {
  const state = readRel("loops/learn-speed/STATE.md") ?? "";
  for (const flag of ["BASELINE_DONE", "BUILD_GREEN", "CDP_VERIFIED"]) {
    if (!new RegExp(`${flag}:\\s*yes`).test(state)) fails.push(`Evidence flag not set: ${flag}`);
  }
}

// --- 3. Metrics vs targets (goal mode only) ---
if (mode === "goal") {
  const cfg = JSON.parse(readRel("loops/learn-speed/targets.json") ?? "{}");
  const metricsRaw = readRel("loops/learn-speed/metrics.json");
  if (!metricsRaw) {
    fails.push("metrics.json missing (run the probe first)");
  } else {
    const metrics = JSON.parse(metricsRaw);
    const maxAge = (cfg.freshnessHours ?? 24) * 3600 * 1000;
    for (const [key, target] of Object.entries(cfg.targets ?? {})) {
      const m = metrics[key];
      if (!m) { fails.push(`metric missing: ${key}`); continue; }
      if ((m.samples ?? 0) < (cfg.minSamples ?? 3)) fails.push(`metric ${key}: only ${m.samples} samples (need ${cfg.minSamples})`);
      if (!m.at || Date.now() - Date.parse(m.at) > maxAge) fails.push(`metric ${key}: stale (at=${m.at ?? "?"})`);
      if (typeof m.p50 !== "number" || m.p50 > target) fails.push(`metric ${key}: p50 ${m.p50}ms > target ${target}ms`);
      else info.push(`METRIC ok: ${key} p50 ${m.p50}ms <= ${target}ms`);
    }
  }
}

// --- 4. Whole-tree regression gates (both modes) ---
function run(label, cmd) {
  try {
    execSync(cmd, { cwd: root, stdio: "pipe", timeout: 600000 });
    info.push(`CMD ok: ${label}`);
  } catch (e) {
    const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.toString().split("\n").slice(0, 12).join("\n");
    fails.push(`CMD failed: ${label}\n${out}`);
  }
}
run("tsc --noEmit", "npx tsc --noEmit");
run("i18n parity", "node scripts/check-i18n-parity.mjs");

// --- Verdict ---
for (const line of info) console.log("  " + line);
if (fails.length) {
  console.error(`\n[verify:${mode}] FAIL (${fails.length})`);
  for (const f of fails) console.error("  - " + f);
  process.exit(1);
}
console.log(`\n[verify:${mode}] PASS${mode === "goal" ? " — LOOP DONE" : ""}`);
process.exit(0);
