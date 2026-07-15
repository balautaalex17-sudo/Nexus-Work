// Structural gate for every curated placement bank. Semantic ambiguity still
// needs human review, but missing coverage, duplicate IDs, invalid answers, and
// coverage are caught before deployment. Runtime options are seeded-shuffled,
// so source answer positions are reported for review rather than rejected.
import { PLACEMENT_ITEMS } from "../src/lib/placement/bank.ts";
import { GERMAN_PLACEMENT_ITEMS } from "../src/lib/placement/bank.de.ts";
import { SPANISH_PLACEMENT_ITEMS } from "../src/lib/placement/bank.es.ts";
import { FRENCH_PLACEMENT_ITEMS } from "../src/lib/placement/bank.fr.ts";

const BANKS = {
  en: PLACEMENT_ITEMS,
  es: SPANISH_PLACEMENT_ITEMS,
  fr: FRENCH_PLACEMENT_ITEMS,
  de: GERMAN_PLACEMENT_ITEMS,
};
const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const SKILLS = ["reading", "use-of-english"];
const REQUIRED_PER_CELL = 5;
const REQUIRED_TOTAL = 60;

let failed = 0;
const fail = (message) => {
  console.error(`  FAIL ${message}`);
  failed += 1;
};

const globalIds = new Set();
for (const [language, items] of Object.entries(BANKS)) {
  const coverage = new Map();
  const answerPositions = [0, 0, 0, 0];

  if (items.length !== REQUIRED_TOTAL) {
    fail(`${language}: ${items.length} items, needs exactly ${REQUIRED_TOTAL}`);
  }

  for (const item of items) {
    const tag = item?.id ? `"${item.id}"` : "(no id)";
    if (!item?.id) fail(`${language} ${tag}: missing id`);
    else if (globalIds.has(item.id)) fail(`${language} ${tag}: duplicate global id`);
    else globalIds.add(item.id);
    if (!item?.id?.startsWith(`${language}-`) && language !== "en") {
      fail(`${language} ${tag}: id must start with ${language}-`);
    }
    if (!LEVELS.includes(item?.level)) fail(`${language} ${tag}: invalid level "${item?.level}"`);
    if (!SKILLS.includes(item?.skill)) fail(`${language} ${tag}: invalid skill "${item?.skill}"`);
    if (!item?.prompt?.trim()) fail(`${language} ${tag}: missing prompt`);
    if (!Array.isArray(item?.options) || item.options.length !== 4) {
      fail(`${language} ${tag}: needs exactly 4 options`);
    } else if (new Set(item.options).size !== item.options.length) {
      fail(`${language} ${tag}: duplicate options`);
    }
    const answerIndex = item?.options?.indexOf(item.answer) ?? -1;
    if (answerIndex < 0) fail(`${language} ${tag}: answer not among options`);
    else answerPositions[answerIndex] += 1;

    const cell = `${item.level}|${item.skill}`;
    coverage.set(cell, (coverage.get(cell) ?? 0) + 1);
  }

  for (const level of LEVELS) {
    for (const skill of SKILLS) {
      const count = coverage.get(`${level}|${skill}`) ?? 0;
      if (count < REQUIRED_PER_CELL) {
        fail(`${language} ${level}/${skill}: ${count}, needs ${REQUIRED_PER_CELL}`);
      }
    }
  }

  console.log(`${language}: ${items.length} items, answer positions ${answerPositions.join("/")}`);
}

if (failed) {
  console.error(`\nPlacement bank check FAILED with ${failed} problem(s).`);
  process.exit(1);
}
console.log(`\nPlacement bank check OK: ${globalIds.size} items across ${Object.keys(BANKS).length} languages.`);
