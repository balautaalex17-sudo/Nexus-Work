// Pure, import-free structured-body helpers (type-only import is erased, so the
// node probe loads this .ts directly via type-stripping). leveling.ts (server)
// uses these to normalize the model's block output and derive the canonical
// flat `paragraphs` every existing seam (gloss/harvest/conversation) reads.

import type { ArticleBlock } from "@/lib/teaching/feedTypes";

// Coerce whatever the model returned into clean blocks; anything malformed
// degrades to a "p". Returns [] only when nothing usable came back.
export function normalizeBlocks(raw: unknown): ArticleBlock[] {
  if (!Array.isArray(raw)) return [];
  const out: ArticleBlock[] = [];
  for (const b of raw) {
    if (typeof b === "string") {
      const text = b.trim();
      if (text) out.push({ t: "p", text });
      continue;
    }
    if (!b || typeof b !== "object") continue;
    const o = b as Record<string, unknown>;
    const t = String(o.t ?? o.type ?? "p");
    if (t === "ul") {
      const items = Array.isArray(o.items)
        ? o.items.map((x) => String(x ?? "").trim()).filter(Boolean)
        : [];
      if (items.length > 0) out.push({ t: "ul", items });
      continue;
    }
    const text = String(o.text ?? "").trim();
    if (!text) continue;
    if (t === "h2") out.push({ t: "h2", text });
    else if (t === "quote") {
      const by = String(o.by ?? "").trim();
      out.push(by ? { t: "quote", text, by } : { t: "quote", text });
    } else out.push({ t: "p", text });
  }
  return out;
}

/** Flatten blocks to the canonical text lines (quote attribution excluded). */
export function blocksToParagraphs(blocks: ArticleBlock[]): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.t === "ul") out.push(...b.items);
    else out.push(b.text);
  }
  return out.filter(Boolean);
}

/** Trim/dedup/cap a model string array (keyPoints, tags). */
export function cleanStrings(raw: unknown, max: number, maxLen: number): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of raw) {
    const s = String(x ?? "").trim();
    if (!s || s.length > maxLen) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}
