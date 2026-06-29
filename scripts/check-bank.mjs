// Structural gate for the placement bank (C1). Validates every item: unique id,
// valid CEFR level, valid skill, an answer that is one of its options, and 3-5
// options. Reports per-(level x skill) coverage so the adaptive engine always has
// >=2 items at each visited cell. Pure stdlib + Node type-stripping (bank.ts's
// only import is type-only), so it runs in a bare worktree. The single-answer
// AMBIGUITY check is a separate AI pass (active/probe-bank.mjs) run at author time.
// Run: node scripts/check-bank.mjs
import { PLACEMENT_ITEMS } from "../src/lib/placement/bank.ts";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const SKILLS = ["reading", "use-of-english"];

let failed = 0;
const fail = (m) => {
  console.error("  FAIL " + m);
  failed++;
};

const ids = new Set();
for (const it of PLACEMENT_ITEMS) {
  const tag = it?.id ? `"${it.id}"` : "(no id)";
  if (!it?.id) fail(`${tag}: missing id`);
  else if (ids.has(it.id)) fail(`${tag}: duplicate id`);
  else ids.add(it.id);
  if (!LEVELS.includes(it?.level)) fail(`${tag}: invalid level "${it?.level}"`);
  if (!SKILLS.includes(it?.skill)) fail(`${tag}: invalid skill "${it?.skill}"`);
  if (!Array.isArray(it?.options) || it.options.length < 3 || it.options.length > 5)
    fail(`${tag}: needs 3-5 options`);
  else if (new Set(it.options).size !== it.options.length) fail(`${tag}: duplicate options`);
  if (!it?.options?.includes(it?.answer)) fail(`${tag}: answer not among options`);
}

// Coverage report (warn, not fail) — the engine prefers >=2 per visited cell.
const cell = new Map();
for (const it of PLACEMENT_ITEMS) cell.set(`${it.level}|${it.skill}`, (cell.get(`${it.level}|${it.skill}`) ?? 0) + 1);
console.log("Coverage (level x skill):");
for (const level of LEVELS) {
  const r = cell.get(`${level}|reading`) ?? 0;
  const u = cell.get(`${level}|use-of-english`) ?? 0;
  const mark = r >= 2 && u >= 2 ? "ok " : "low";
  console.log(`  ${level}: reading ${r}, use-of-english ${u}  [${mark}]`);
}

if (failed) {
  console.error(`\nBank check FAILED — ${failed} problem(s) across ${PLACEMENT_ITEMS.length} items.`);
  process.exit(1);
}
console.log(`\nBank check OK — ${PLACEMENT_ITEMS.length} items, all structurally valid.`);
