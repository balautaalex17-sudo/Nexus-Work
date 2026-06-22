// Verify every locale catalog has exactly the same key set as the English
// source of truth (messages/en.json). Catches drift (missing/extra keys) before
// it ships as a silent English fallback. Run: node scripts/check-i18n-parity.mjs
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const messagesDir = join(here, "..", "messages");
const SOURCE = "en";

function flatten(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) keys.push(...flatten(v, key));
    else keys.push(key);
  }
  return keys.sort();
}

function load(locale) {
  return JSON.parse(readFileSync(join(messagesDir, `${locale}.json`), "utf8"));
}

const sourceKeys = new Set(flatten(load(SOURCE)));
const locales = readdirSync(messagesDir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""))
  .filter((l) => l !== SOURCE);

let failed = false;
for (const locale of locales) {
  const keys = new Set(flatten(load(locale)));
  const missing = [...sourceKeys].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !sourceKeys.has(k));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`\n[${locale}] catalog drift vs ${SOURCE}:`);
    if (missing.length) console.error(`  missing: ${missing.join(", ")}`);
    if (extra.length) console.error(`  extra:   ${extra.join(", ")}`);
  }
}

if (failed) {
  console.error("\ni18n parity check FAILED.");
  process.exit(1);
}
console.log(`i18n parity OK — ${locales.length} locale(s) match ${SOURCE} (${sourceKeys.size} keys).`);
