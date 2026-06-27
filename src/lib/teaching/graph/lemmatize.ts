import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { chatJson } from "@/lib/gemini/client";
import { normalizeWord } from "@/lib/teaching/words";

// AI lemmatization, batched + DURABLY cached (KTD5: one lemmatization per unique
// surface form, ever — shared across every learner via lemma_cache, the same
// shared-cache idea as leveled_articles). Returns a normalized-surface -> lemma
// map. Identity fallback (lemma = surface) on any failure so the graph never
// blocks on the model. Cache layers: warm-instance Map -> lemma_cache table -> AI.

const inMemory = new Map<string, string>(); // surface -> lemma

function lemmatizeSignal(): AbortSignal {
  const ms = Number(process.env.AI_LEMMATIZE_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

export async function lemmatize(surfaces: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const want: string[] = [];
  const seen = new Set<string>();
  for (const raw of surfaces) {
    const s = normalizeWord(raw);
    if (!s || seen.has(s)) continue;
    seen.add(s);
    const mem = inMemory.get(s);
    if (mem !== undefined) out[s] = mem;
    else want.push(s);
  }
  if (want.length === 0) return out;

  const admin = createAdminClient();

  // 1. Durable cache.
  const { data: cached } = await admin
    .from("lemma_cache")
    .select("surface, lemma")
    .in("surface", want)
    .returns<{ surface: string; lemma: string }[]>();
  const have = new Set<string>();
  for (const r of cached ?? []) {
    out[r.surface] = r.lemma;
    inMemory.set(r.surface, r.lemma);
    have.add(r.surface);
  }
  const missing = want.filter((s) => !have.has(s));
  if (missing.length === 0) return out;

  // 2. AI lemmatize the remainder (identity fallback on failure).
  const fresh: Record<string, string> = {};
  try {
    const list = missing.map((w, i) => `${i + 1}. ${w}`).join("\n");
    const prompt = `Give the dictionary base form (lemma) of each English word below. Lowercase. Examples: "running" -> "run", "studies" -> "study", "children" -> "child", "better" -> "good", "went" -> "go". If a word is already a base form, return it unchanged. Return JSON exactly: {"lemmas": {"<word>": "<lemma>", ...}} using the EXACT lowercase words below as keys.\n\n${list}`;
    const parsed = await chatJson<{ lemmas?: Record<string, unknown> }>({
      prompt,
      temperature: 0,
      maxTokens: 1500,
      signal: lemmatizeSignal(),
    });
    const m = parsed.lemmas ?? {};
    for (const s of missing) {
      const v = m[s];
      fresh[s] = typeof v === "string" && v.trim() ? normalizeWord(v) : s;
    }
  } catch (error) {
    console.error("[lemmatize] failed", error);
    for (const s of missing) fresh[s] = s;
  }

  for (const [s, l] of Object.entries(fresh)) {
    out[s] = l;
    inMemory.set(s, l);
  }

  // 3. Persist the fresh ones (best-effort, service role).
  const rows = Object.entries(fresh).map(([surface, lemma]) => ({ surface, lemma }));
  if (rows.length > 0) {
    await admin.from("lemma_cache").upsert(rows, { onConflict: "surface" });
  }

  return out;
}
