// learn-speed baseline/regression probe — measures the 7 Learn-latency metrics
// and merges them into loops/learn-speed/metrics.json.
//
// Run from the repo root:
//   NODE_PATH="$(pwd)/active/_stub" npx -y tsx active/learn-speed-probe.mts [--only=key1,key2]
//
// Imports LIB seams only (never "use server" action files — cookies()/after()
// are request-scoped). DISABLE_LEARN_WARM=1 keeps every background after() path
// unreachable outside Next (scheduleFeedRefresh returns before after()).
//
// Metrics (loops/learn-speed/targets.json):
//   wordEntryColdMs / wordEntryRepeatMs  — translateWordEntry, fresh + repeat call
//   articleGlossColdMs                   — one 40-word translateWords wave
//   articleGlossWarmMs                   — getArticleGlossSource (DB-only warm path)
//   feedBankedMs                         — getFeed on the best-banked topic cell
//   feedPrewarmedSwitchMs                — getFeed on a cold (topic, es) cell; until
//                                          F2 lands this measures today's cold switch
//   vocabServeMs                         — vocabulary read path WITHOUT the gloss fill
//
// Only *Cold / switch metrics spend AI money (~$0.02-0.06/run). ASCII output only.

import { readFileSync, existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

const root = process.cwd();

// --- env (before any seam import) ---
function loadEnv(file: string): void {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}
loadEnv(path.join(root, ".env.local"));
process.env.DISABLE_LEARN_WARM = "1";

const only = (() => {
  const arg = process.argv.find((a) => a.startsWith("--only="));
  return arg ? new Set(arg.slice(7).split(",").map((s) => s.trim())) : null;
})();
const want = (key: string) => !only || only.has(key);

// --- seams (dynamic, after env) ---
const { translateWords, translateWordEntry, languageName } = await import("../src/lib/teaching/translate");
const { getFeed, getArticleGlossSource, FEED_VIABLE_MS } = await import("../src/lib/teaching/news/feed");
const { getVocabulary, getGraphStats, getUnknownWords } = await import("../src/lib/teaching/graph/knownWords");
const { extractAllWords } = await import("../src/lib/teaching/words");
const { createAdminClient } = await import("../src/lib/supabase/admin");

const admin = createAdminClient();
const FEED_MIN_CACHED = 6; // mirror of feed.ts (not exported)

// --- helpers ---
async function timed(fn: () => Promise<unknown>): Promise<number> {
  const t0 = performance.now();
  await fn();
  return Math.round(performance.now() - t0);
}
function p50(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
const results: Record<string, { p50: number; samples: number; at: string; raw: number[] }> = {};
function record(key: string, samples: number[]): void {
  results[key] = { p50: p50(samples), samples: samples.length, at: new Date().toISOString(), raw: samples };
  console.log(`  ${key}: p50=${p50(samples)}ms  samples=[${samples.join(", ")}]`);
}
let aiCalls = 0;

// --- fixtures ---
console.log("discovering fixtures...");
type ArtRow = {
  id: string; topic: string; level: string; created_at: string;
  body: {
    language?: string;
    leveled?: { paragraphs?: string[] } | null;
    glosses?: Record<string, Record<string, string>>;
  } | null;
};
const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
const { data: artsRaw, error: artsErr } = await admin
  .from("leveled_articles")
  .select("id, topic, level, created_at, body")
  .order("created_at", { ascending: false })
  .limit(120);
if (artsErr) throw new Error(`fixture query failed: ${artsErr.message}`);
const arts = (artsRaw ?? []) as ArtRow[];

// warm-gloss fixture: an article with a stored gloss map
const glossArt = arts.find((a) => {
  const g = a.body?.glosses ?? {};
  return Object.keys(g).some((k) => Object.keys(g[k] ?? {}).length >= 10);
});
const glossLang = glossArt ? Object.keys(glossArt.body!.glosses!).find((k) => Object.keys(glossArt.body!.glosses![k]).length >= 10)! : "ro";

// banked-feed fixture: the (topic, level, lang) cell with the most viable rows
const cellCount = new Map<string, number>();
for (const a of arts) {
  if (a.created_at < since) continue;
  const key = `${a.topic}|${a.level}|${a.body?.language ?? "en"}`;
  cellCount.set(key, (cellCount.get(key) ?? 0) + 1);
}
const bestCell = [...cellCount.entries()].sort((x, y) => y[1] - x[1])[0];
const [cellTopic, cellLevel, cellLang] = bestCell ? bestCell[0].split("|") : ["technology", "C1", "en"];

// word-source fixture: paragraphs from English articles WITH leveled bodies.
// Dedicated query — the recency window above fills with headline-only rows
// whenever a probe run banks fresh non-English feeds, starving the word pool.
const { data: enArtsRaw, error: enArtsErr } = await admin
  .from("leveled_articles")
  .select("body")
  .eq("body->>language", "en")
  .order("created_at", { ascending: false })
  .limit(120);
if (enArtsErr) console.error("  word-source query error:", enArtsErr.message);
const enParas: string[] = [];
for (const a of (enArtsRaw ?? []) as ArtRow[]) {
  for (const p of a.body?.leveled?.paragraphs ?? []) enParas.push(p);
  if (enParas.length > 400) break;
}
const uniqueWords = [...new Set(extractAllWords(enParas.join(" ")))].filter((w: string) => w.length >= 3);

// vocab fixture: the user with the most word_knowledge rows
const { data: wkRows } = await admin.from("word_knowledge").select("user_id, language").limit(1000);
const byUser = new Map<string, number>();
for (const r of wkRows ?? []) byUser.set(r.user_id, (byUser.get(r.user_id) ?? 0) + 1);
const vocabUser = [...byUser.entries()].sort((x, y) => y[1] - x[1])[0]?.[0];
const vocabLang = (wkRows ?? []).find((r) => r.user_id === vocabUser)?.language as string | undefined;

console.log(`  articles=${arts.length}  glossArt=${glossArt?.id?.slice(0, 8) ?? "NONE"}(${glossLang})  bankedCell=${cellTopic}/${cellLevel}/${cellLang}(${bestCell?.[1] ?? 0} rows)  words=${uniqueWords.length}  vocabUser=${vocabUser?.slice(0, 8) ?? "NONE"}(${byUser.get(vocabUser ?? "") ?? 0} rows, lang=${vocabLang ?? "-"})`);

const failures: string[] = [];

// --- 1. articleGlossWarmMs (DB only) ---
if (want("articleGlossWarmMs")) {
  if (!glossArt) failures.push("articleGlossWarmMs: no article with stored glosses");
  else {
    const s: number[] = [];
    for (let i = 0; i < 3; i++) s.push(await timed(() => getArticleGlossSource(glossArt.id, glossLang)));
    record("articleGlossWarmMs", s);
  }
}

// --- 2. feedBankedMs (DB only; DISABLE_LEARN_WARM keeps after() unreachable) ---
if (want("feedBankedMs")) {
  if (!bestCell || bestCell[1] < FEED_MIN_CACHED) failures.push(`feedBankedMs: best cell has only ${bestCell?.[1] ?? 0} rows (< ${FEED_MIN_CACHED})`);
  else {
    const s: number[] = [];
    for (let i = 0; i < 3; i++) s.push(await timed(() => getFeed(cellTopic, cellLevel, cellLang)));
    record("feedBankedMs", s);
  }
}

// --- 3. vocabServeMs (read path minus the gloss fill) ---
if (want("vocabServeMs")) {
  if (!vocabUser) failures.push("vocabServeMs: no word_knowledge rows");
  else {
    const s: number[] = [];
    for (let i = 0; i < 3; i++) {
      s.push(await timed(() => Promise.all([
        getVocabulary(admin, vocabUser, vocabLang),
        getGraphStats(admin, vocabUser, vocabLang),
        getUnknownWords(admin, vocabUser, 24, vocabLang),
      ])));
    }
    record("vocabServeMs", s);
  }
}

// --- 4. wordEntryColdMs + wordEntryRepeatMs (AI) ---
if (want("wordEntryColdMs") || want("wordEntryRepeatMs")) {
  const sentences = enParas.join(" ").split(/(?<=[.!?])\s+/).filter((x) => x.length > 40 && x.length < 220);
  if (sentences.length < 3) failures.push("wordEntry: not enough source sentences");
  else {
    const toLang = languageName("ro");
    const cold: number[] = [];
    const repeat: number[] = [];
    for (let i = 0; i < 3; i++) {
      const sentence = sentences[i * 7 % sentences.length];
      const words = extractAllWords(sentence).filter((w: string) => w.length >= 5);
      const word = words[i % Math.max(words.length, 1)] ?? "language";
      cold.push(await timed(() => translateWordEntry(word, sentence, "English", toLang)));
      aiCalls++;
      repeat.push(await timed(() => translateWordEntry(word, sentence, "English", toLang)));
      aiCalls++; // today: no cache, repeat is a second AI call
    }
    if (want("wordEntryColdMs")) record("wordEntryColdMs", cold);
    if (want("wordEntryRepeatMs")) record("wordEntryRepeatMs", repeat);
  }
}

// --- 5. articleGlossColdMs (AI; one 40-word wave per sample, disjoint words) ---
if (want("articleGlossColdMs")) {
  if (uniqueWords.length < 120) failures.push(`articleGlossColdMs: only ${uniqueWords.length} unique source words (<120)`);
  else {
    const toLang = languageName("ro");
    const s: number[] = [];
    for (let i = 0; i < 3; i++) {
      const batch = uniqueWords.slice(i * 40, i * 40 + 40);
      s.push(await timed(() => translateWords(batch, "English", toLang)));
      aiCalls++;
    }
    record("articleGlossColdMs", s);
  }
}

// --- 6. feedPrewarmedSwitchMs (F2: getFeed right AFTER prewarmLearnLanguage
// completed for a previously-cold es cell — the banked serve a switching user
// gets once the prewarm hooks have run; the prewarm itself is the AI cost) ---
if (want("feedPrewarmedSwitchMs")) {
  const { prewarmLearnLanguage } = await import("../src/lib/teaching/news/warm");
  const candidates = ["gardening", "volcanoes", "chess", "beekeeping", "origami", "cycling"];
  const s: number[] = [];
  for (const topic of candidates) {
    if (s.length >= 3) break;
    const { count } = await admin
      .from("leveled_articles")
      .select("id", { count: "exact", head: true })
      .eq("topic", topic)
      .eq("body->>language", "es")
      .gte("created_at", since);
    if ((count ?? 0) > 0) { console.log(`  (skip banked es topic: ${topic})`); continue; }
    // Warm layer is env-gated; enable it just for the prewarm (the cold cell
    // path inside never reaches after()), then re-disable for everything else.
    delete process.env.DISABLE_LEARN_WARM;
    const warmMs = await timed(() => prewarmLearnLanguage("es", [topic], cellLevel, null));
    process.env.DISABLE_LEARN_WARM = "1";
    aiCalls += 2; // prewarm's cold fetch: expandQueries + levelHeadlines
    const t = await timed(() => getFeed(topic, cellLevel, "es"));
    console.log(`  es "${topic}": prewarm ${warmMs}ms, post-prewarm serve ${t}ms`);
    s.push(t);
  }
  if (s.length < 3) failures.push(`feedPrewarmedSwitchMs: only ${s.length} samples`);
  else record("feedPrewarmedSwitchMs", s);
}

// --- merge into metrics.json ---
const metricsPath = path.join(root, "loops", "learn-speed", "metrics.json");
const existing = existsSync(metricsPath) ? JSON.parse(readFileSync(metricsPath, "utf8")) : {};
for (const [k, v] of Object.entries(results)) existing[k] = { p50: v.p50, samples: v.samples, at: v.at };
writeFileSync(metricsPath, JSON.stringify(existing, null, 2) + "\n");
console.log(`\nwrote ${Object.keys(results).length} metric(s) to loops/learn-speed/metrics.json`);
console.log(`ai calls this run: ~${aiCalls} (est spend ~$${(aiCalls * 0.003).toFixed(3)})`);
if (failures.length) {
  console.error("FAILURES:");
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}
console.log("probe complete");
