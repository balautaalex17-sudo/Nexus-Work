// Structural gate for the Theory Notebook (K6). Validates every committed entry:
// unique id, valid CEFR level, valid topic, >=1 example, and NO HTML tag in any
// text field (XSS guard for scraped content). Reuses the app's own isSafeEntry so
// there is a single source of truth. Pure stdlib + Node type-stripping (the local
// .ts imports are type-only at runtime), so it runs in a bare worktree with no
// node_modules. Run: node scripts/check-theory.mjs
import { THEORY_ENTRIES as EN_ENTRIES } from "../src/lib/teaching/theory/entries/index.ts";
import { FR_THEORY_ENTRIES } from "../src/lib/teaching/theory/entries/fr.ts";
import { ES_THEORY_ENTRIES } from "../src/lib/teaching/theory/entries/es.ts";
import { DE_THEORY_ENTRIES } from "../src/lib/teaching/theory/entries/de.ts";
import { isSafeEntry, THEORY_TOPIC_IDS } from "../src/lib/teaching/theory/types.ts";

// Validate ALL language sets (the registry concatenates them). Each source file
// is import-free apart from `import type`, so Node type-stripping loads them in a
// bare worktree; the .ts extensions here are fine (this .mjs is not type-checked).
const THEORY_ENTRIES = [...EN_ENTRIES, ...FR_THEORY_ENTRIES, ...ES_THEORY_ENTRIES, ...DE_THEORY_ENTRIES];

const CEFR = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
const HTML_TAG = /<\/?[a-z][\s\S]*?>/i;

let failed = 0;
const fail = (msg) => {
  console.error("  FAIL " + msg);
  failed++;
};

const ids = new Set();
for (const e of THEORY_ENTRIES) {
  const tag = e?.id ? `"${e.id}"` : "(no id)";
  if (!e?.id) fail(`${tag}: missing id`);
  else if (ids.has(e.id)) fail(`${tag}: duplicate id`);
  else ids.add(e.id);

  if (!CEFR.has(e?.level)) fail(`${tag}: invalid level "${e?.level}"`);
  if (!THEORY_TOPIC_IDS.includes(e?.topic)) fail(`${tag}: invalid topic "${e?.topic}"`);
  if (!Array.isArray(e?.examples) || e.examples.length === 0) fail(`${tag}: needs >=1 example`);

  const text = [e?.title, e?.summary, e?.body, ...(e?.examples ?? [])].join("\n");
  if (HTML_TAG.test(text)) fail(`${tag}: contains an HTML tag (not allowed)`);

  // Dangling related ids are a soft warning (resolved/filtered at render time).
  for (const r of e?.related ?? []) {
    if (!THEORY_ENTRIES.some((x) => x.id === r)) console.warn(`  warn ${tag}: related "${r}" has no entry yet`);
  }

  // Belt-and-suspenders: the app's own validator must also accept it.
  if (e?.id && !isSafeEntry(e)) fail(`${tag}: rejected by isSafeEntry`);
}

if (failed) {
  console.error(`\nTheory check FAILED — ${failed} problem(s) across ${THEORY_ENTRIES.length} entries.`);
  process.exit(1);
}
console.log(`Theory check OK — ${THEORY_ENTRIES.length} entries, all valid, no HTML.`);
