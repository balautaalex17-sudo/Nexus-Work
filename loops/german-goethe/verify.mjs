#!/usr/bin/env node
// Deterministic verifier for the german-goethe loop. No AI calls — greps,
// exit codes, and STATE evidence flags only. The loop driver reads the exit
// code, never the prose.
//
// Usage: node loops/german-goethe/verify.mjs [--phase N] [--skip-build]
//   --phase N      check only phase N's predicate (0-8)
//   (no args)      full goal predicate (all phases + npm run build)
//   --skip-build   full predicate minus the production build
// Exit: 0 = holds · 1 = does not hold (iterate / gate) · 2 = misuse

import { spawnSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const STATE = path.join(HERE, "STATE.md");

const CODES = ["GOETHE_A1", "GOETHE_A2", "GOETHE_B1", "GOETHE_B2", "GOETHE_C1", "GOETHE_C2"];
const SLUGS = [
  "goethe_reading_mcq", "goethe_reading_matching",
  "goethe_listening_mcq", "goethe_listening_matching",
  "goethe_speaking_monolog", "goethe_speaking_interaction",
];
const LOCALES = ["en", "ro", "es", "fr"];

const read = (rel) => {
  const p = path.isAbsolute(rel) ? rel : path.join(ROOT, rel);
  try { return readFileSync(p, "utf8"); } catch { return ""; }
};
const has = (rel, needle) => read(rel).includes(needle);
const hasAny = (rels, needle) => rels.some((r) => has(r, needle));
const countIn = (rel, needle) => read(rel).split(needle).length - 1;

const sh = (cmd) => {
  const r = spawnSync(cmd, { shell: true, cwd: ROOT, encoding: "utf8" });
  return { ok: r.status === 0, out: `${r.stdout || ""}${r.stderr || ""}` };
};

// Expensive checks, memoized so multi-phase runs pay once.
let _tsc, _parity, _build;
const tscOk = () => (_tsc ??= sh("npx tsc --noEmit"));
const parityOk = () => (_parity ??= sh("node scripts/check-i18n-parity.mjs"));
const buildOk = () => (_build ??= sh("npm run build"));

const stateFlag = (name) => new RegExp(`${name}\\s*:\\s*yes`).test(read(STATE));
const stateNum = (name) => {
  const m = read(STATE).match(new RegExp(`${name}\\s*:\\s*([0-9.]+)`));
  return m ? Number(m[1]) : NaN;
};

const migrationWith = (...needles) => {
  const dir = path.join(ROOT, "supabase", "migrations");
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((f) => {
    if (!f.endsWith(".sql")) return false;
    const body = read(path.join(dir, f));
    return needles.every((n) => body.includes(n));
  });
};

const PHASES = {
  0: [
    ["on branch feat/german-goethe", () => sh("git rev-parse --abbrev-ref HEAD").out.trim() === "feat/german-goethe"],
    ["STATE.md exists", () => existsSync(STATE)],
  ],
  1: [
    ["LANGUAGE_PROFILES has a German entry (registry.ts mentions German)", () => has("src/lib/exams/registry.ts", "German")],
    ["genderBucket knows German gender words (voices.ts has frau)", () => /frau/i.test(read("src/lib/listening/voices.ts"))],
    ["de-DE voice pool exists", () => hasAny(["src/lib/listening/voices.ts", "src/lib/azure/voiceCatalog.ts", "src/actions/speaking.ts"], "de-DE-")],
    ["tsc green", () => tscOk().ok],
  ],
  2: [
    ...CODES.map((c) => [`${c} in EXAM_CODES`, () => has("src/lib/exercises/types.ts", c)]),
    ["all 6 codes in registry", () => CODES.every((c) => has("src/lib/exams/registry.ts", c))],
    ["all 6 codes in writing.ts", () => CODES.every((c) => has("src/lib/exercises/writing.ts", c))],
    ["all 6 codes in readiness.ts", () => CODES.every((c) => has("src/lib/diagnostics/readiness.ts", c))],
    ["all 6 codes in mock/timing.ts", () => CODES.every((c) => has("src/lib/mock/timing.ts", c))],
    ["3 inferred-return switches covered (>=18 GOETHE_ hits in prompts.ts)", () => countIn("src/lib/gemini/prompts.ts", "GOETHE_") >= 18],
    ["exam-check migration committed (history + profiles)", () => migrationWith("GOETHE_C2", "history_exam_check") && migrationWith("GOETHE_C2", "profiles_target_exam_check")],
    ["STATE: live_exam_check_verified", () => stateFlag("live_exam_check_verified")],
    ["tsc green", () => tscOk().ok],
  ],
  3: [
    ...SLUGS.map((s) => [`${s} in partSchema (types.ts)`, () => has("src/lib/exercises/types.ts", s)]),
    ["slugs.ts gates goethe_ prefixes (reading/listening/speaking)", () =>
      ["goethe_reading", "goethe_listening_", "goethe_speaking_"].every((p) => has("src/lib/exams/slugs.ts", p))],
    ["ExerciseRenderer routes goethe_", () => has("src/components/ExerciseRenderer.tsx", "goethe_")],
    ["PART_CATALOG has goethe_", () => has("src/lib/exams/partCatalog.ts", "goethe_")],
    ["itemDetails covers goethe_", () => has("src/lib/exercises/itemDetails.ts", "goethe_")],
    ["scoreExercise covers goethe_ (validators.ts)", () => has("src/lib/exercises/validators.ts", "goethe_")],
    ["listeningSegments covers goethe_listening (audioKeys.ts)", () => has("src/lib/listening/audioKeys.ts", "goethe_listening")],
    ["aiExplain sets cover goethe_", () => has("src/lib/exercises/aiExplain.ts", "goethe_")],
    ["German rubrics in all 4 parts.json", () => LOCALES.every((l) => has(`messages/${l}/parts.json`, "goethe"))],
    ["part-check migration committed", () => migrationWith("goethe_speaking_interaction", "history_part_check")],
    ["STATE: live_part_check_verified", () => stateFlag("live_part_check_verified")],
    ["i18n parity green", () => parityOk().ok],
    ["tsc green", () => tscOk().ok],
  ],
  4: [
    ["LEARN_LANGUAGES has Deutsch (teaching/language.ts)", () => has("src/lib/teaching/language.ts", "Deutsch")],
    ["contentLanguageForExam maps GOETHE", () => has("src/lib/teaching/language.ts", "GOETHE")],
    ["STOPWORDS_DE in words.ts", () => has("src/lib/teaching/words.ts", "STOPWORDS_DE")],
    ["tsc green", () => tscOk().ok],
  ],
  5: [
    ["goethe family in partCatalog EXAM_FAMILIES", () => /goethe/i.test(read("src/lib/exams/partCatalog.ts"))],
    ["Goethe label in all 4 practice.json", () => LOCALES.every((l) => has(`messages/${l}/practice.json`, "Goethe"))],
    ["i18n parity green", () => parityOk().ok],
  ],
  6: [
    ["goetheExemplars.ts exists", () => existsSync(path.join(ROOT, "src/lib/gemini/goetheExemplars.ts"))],
    ["buildPrompt wires goethe exemplars", () => has("src/lib/gemini/prompts.ts", "goetheExemplar")],
    ["tsc green", () => tscOk().ok],
  ],
  7: [
    ["STATE: bank_seeded", () => stateFlag("bank_seeded")],
    ["spend within $3.00 cap", () => stateNum("spent_usd") <= 3.0],
  ],
  8: [
    ["STATE: opus_review_done", () => stateFlag("opus_review_done")],
    ["STATE: pushed", () => stateFlag("pushed")],
  ],
};

// ---- main ----------------------------------------------------------------
const args = process.argv.slice(2);
const skipBuild = args.includes("--skip-build");
const phaseIdx = args.indexOf("--phase");
let phases;
if (phaseIdx !== -1) {
  const n = Number(args[phaseIdx + 1]);
  if (!Number.isInteger(n) || !(n in PHASES)) {
    console.error("usage: verify.mjs [--phase 0-8] [--skip-build]");
    process.exit(2);
  }
  phases = [n];
} else {
  phases = Object.keys(PHASES).map(Number);
}

let failed = 0;

// Budget guard runs in every mode (hard stop lives in HUMAN-GATES.md).
const budget = [
  ["budget: spent_usd <= 3.00", (stateNum("spent_usd") || 0) <= 3.0],
  ["budget: agents_used <= 5", (stateNum("agents_used") || 0) <= 5],
  ["budget: iteration <= 15", (stateNum("iteration") || 0) <= 15],
];
for (const [name, ok] of budget) {
  console.log(`${ok ? "PASS" : "FAIL (BUDGET-EXCEEDED)"}: ${name}`);
  if (!ok) failed++;
}

for (const p of phases) {
  for (const [name, fn] of PHASES[p]) {
    let ok = false;
    try { ok = !!fn(); } catch { ok = false; }
    console.log(`${ok ? "PASS" : "FAIL"}: [phase ${p}] ${name}`);
    if (!ok) failed++;
  }
}

if (phaseIdx === -1 && !skipBuild) {
  const b = buildOk();
  console.log(`${b.ok ? "PASS" : "FAIL"}: npm run build`);
  if (!b.ok) { failed++; console.error(b.out.slice(-2000)); }
}

if (failed && _tsc && !_tsc.ok) console.error(_tsc.out.slice(-2000));
if (failed && _parity && !_parity.ok) console.error(_parity.out.slice(-1500));

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks hold");
process.exit(failed ? 1 : 0);
