// Verify every locale catalog has exactly the same key set as the English
// source of truth (messages/en/). Catalogs are split per namespace
// (messages/<locale>/<namespace>.json); this merges each locale's namespaces
// and diffs the flattened key set vs en. Catches drift (missing/extra keys)
// before it ships as a silent English fallback.
// Run: node scripts/check-i18n-parity.mjs
import { readFileSync, readdirSync, existsSync } from "node:fs";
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
  return keys;
}

function localeKeys(locale) {
  const dir = join(messagesDir, locale);
  const namespaces = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const keys = [];
  for (const file of namespaces) {
    const ns = file.replace(/\.json$/, "");
    const data = JSON.parse(readFileSync(join(dir, file), "utf8"));
    keys.push(...flatten(data, ns));
  }
  return new Set(keys);
}

const sourceKeys = localeKeys(SOURCE);
const locales = readdirSync(messagesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(messagesDir, d.name)))
  .map((d) => d.name)
  .filter((l) => l !== SOURCE);

let failed = false;
for (const locale of locales) {
  const keys = localeKeys(locale);
  const missing = [...sourceKeys].filter((k) => !keys.has(k)).sort();
  const extra = [...keys].filter((k) => !sourceKeys.has(k)).sort();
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
