// Best-effort audit of un-translated (hardcoded) UI chrome on the surfaces this
// project localizes. It is a COMPLETENESS DRIVER, not a blocking CI gate:
// - It flags JSX text nodes and localizable string attributes that are NOT
//   wrapped in a t()/translation call.
// - Text wrapped as {t("...")} / {variable} is skipped naturally (it contains
//   braces, which the JSX-text matcher excludes).
// - It WILL flag genuine learning/exam CONTENT that stays English by design
//   (article titles, exercise text, proper nouns). Those hits are the
//   reviewer's cue to CONFIRM the chrome-vs-content boundary, not to wrap them.
//
// Run: node scripts/check-hardcoded-ui.mjs [--all]
//   (no arg) audits the swept surfaces below.
//   --all    audits every .tsx under src/ (noisier).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, relative } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const all = process.argv.includes("--all");

// Surfaces this plan sweeps. Each entry is a dir (walked recursively) or a file.
const TARGETS = [
  "src/components/learn",
  "src/components/landing",
  "src/app/(app)/learn",
  "src/app/page.tsx",
  "src/components/DashboardMistakesHub.tsx",
  "src/components/MistakeLibrary.tsx",
  "src/components/MiniDrillPanel.tsx",
  "src/components/MistakePracticeSession.tsx",
  "src/components/SimilarMistakePracticeSession.tsx",
  "src/components/MistakeDismissButton.tsx",
  "src/components/AttemptDeleteButton.tsx",
  "src/components/DrillSetDeleteButton.tsx",
  "src/components/DrillSourceText.tsx",
  "src/components/AnswerExplanations.tsx",
  "src/components/ScoreSummary.tsx",
  "src/components/AccountDataControls.tsx",
  "src/components/AccountSecurity.tsx",
  "src/components/placement/PlacementRunner.tsx",
];

// Attributes whose string-literal values are user-facing chrome.
const ATTR_RE = /\b(placeholder|aria-label|title|alt)\s*=\s*"([^"]*[A-Za-z]{2}[^"]*)"/g;
// JSX text between tags: no braces (skips {t(...)}/{var}), must carry 2+ letters.
const TEXT_RE = />\s*([^<>{}]*?[A-Za-z]{2}[^<>{}]*?)\s*</g;
// Lines we never care about.
const SKIP_LINE = /^\s*(\/\/|\*|import |export type|export interface)/;
// Text that is not real UI copy (single tokens, code-y fragments).
function looksLikeCopy(s) {
  const t = s.trim();
  if (t.length < 3) return false;
  if (!/[A-Za-z]{2,}/.test(t)) return false;
  if (/^[A-Za-z0-9_.]+$/.test(t) && !t.includes(" ")) return false; // single identifier
  if (/^(px|rem|em|vh|vw|fr|deg|ms)\b/.test(t)) return false;
  return true;
}

function walk(abs, out) {
  let st;
  try {
    st = statSync(abs);
  } catch {
    return;
  }
  if (st.isDirectory()) {
    for (const e of readdirSync(abs)) walk(join(abs, e), out);
  } else if (abs.endsWith(".tsx")) {
    out.push(abs);
  }
}

const files = [];
if (all) walk(join(root, "src"), files);
else for (const t of TARGETS) walk(join(root, t), files);

let total = 0;
for (const abs of files.sort()) {
  const rel = relative(root, abs).replace(/\\/g, "/");
  const lines = readFileSync(abs, "utf8").split("\n");
  const hits = [];
  lines.forEach((line, i) => {
    if (SKIP_LINE.test(line)) return;
    for (const m of line.matchAll(TEXT_RE)) {
      if (looksLikeCopy(m[1])) hits.push([i + 1, m[1].trim()]);
    }
    for (const m of line.matchAll(ATTR_RE)) {
      if (looksLikeCopy(m[2])) hits.push([i + 1, `${m[1]}="${m[2].trim()}"`]);
    }
  });
  if (hits.length) {
    total += hits.length;
    console.log(`\n${rel}  (${hits.length})`);
    for (const [ln, txt] of hits) console.log(`  ${ln}: ${txt.slice(0, 80)}`);
  }
}

console.log(
  `\n${total} candidate hardcoded UI string(s) across ${files.length} file(s).` +
    ` Confirm each is chrome (wrap it) or content (leave it).`,
);
