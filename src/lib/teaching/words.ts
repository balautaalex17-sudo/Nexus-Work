import type { ArticleBlock } from "@/lib/teaching/feedTypes";

// Shared, CLIENT-SAFE word tokenization. The reader (client) and the gloss
// pipeline (server) must derive the SAME key for a word, or a tap would miss the
// pre-glossed map. Keep this pure and free of server-only imports.

// Compact function-word sets per Learn content language. We skip these when
// pre-glossing/harvesting an article (cheap, common words a learner rarely
// needs translated or tracked as vocabulary); they stay tappable in the
// reader (an on-demand lookup covers the rare tap).
const STOPWORDS_EN = new Set([
  "the", "a", "an", "and", "or", "but", "of", "to", "in", "on", "at", "for",
  "with", "by", "is", "are", "was", "were", "be", "been", "being", "am", "it",
  "its", "this", "that", "these", "those", "i", "you", "he", "she", "we", "they",
  "them", "his", "her", "their", "our", "your", "my", "me", "us", "him", "as",
  "from", "up", "out", "so", "if", "then", "than", "too", "very", "can", "will",
  "would", "could", "should", "may", "might", "must", "do", "does", "did", "not",
  "no", "yes", "there", "here", "when", "what", "which", "who", "whom", "how",
  "why", "all", "any", "some", "more", "most", "one", "two", "also", "about",
  "into", "over", "after", "before", "again", "just", "only", "now", "like",
  "have", "has", "had", "get", "got", "their", "they're",
]);

const STOPWORDS_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "y", "o", "pero",
  "de", "del", "al", "a", "en", "por", "para", "con", "sin", "sobre", "es",
  "son", "era", "eran", "fue", "fueron", "ser", "estar", "está", "están",
  "estaba", "estaban", "he", "ha", "han", "había", "esto", "eso", "esta",
  "ese", "esa", "estos", "esas", "yo", "tú", "él", "ella", "nosotros",
  "vosotros", "ellos", "ellas", "usted", "ustedes", "lo", "le", "les", "se",
  "su", "sus", "mi", "mis", "tu", "tus", "nuestro", "nuestra", "como", "que",
  "qué", "cual", "cuál", "quien", "quién", "cuando", "cuándo", "donde",
  "dónde", "porque", "si", "sí", "no", "muy", "más", "menos", "también",
  "solo", "sólo", "ya", "todo", "toda", "todos", "todas", "otro", "otra",
  "entre", "hasta", "desde", "hay", "este", "esta",
]);

const STOPWORDS_FR = new Set([
  "le", "la", "les", "un", "une", "des", "et", "ou", "mais", "de", "du",
  "des", "au", "aux", "à", "en", "par", "pour", "avec", "sans", "sur", "est",
  "sont", "était", "étaient", "fut", "furent", "être", "avoir", "a", "ai",
  "as", "ont", "avait", "avaient", "ce", "cet", "cette", "ces", "ceci",
  "cela", "je", "tu", "il", "elle", "nous", "vous", "ils", "elles", "on",
  "lui", "leur", "leurs", "son", "sa", "ses", "mon", "ma", "mes", "ton",
  "ta", "tes", "notre", "votre", "comme", "que", "qui", "quoi", "quand",
  "où", "pourquoi", "si", "non", "oui", "très", "plus", "moins", "aussi",
  "seulement", "déjà", "tout", "toute", "tous", "toutes", "autre", "autres",
  "entre", "jusqu", "depuis", "il y a", "dans", "y", "ne", "pas",
]);

const STOPWORDS_DE = new Set([
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem",
  "einer", "eines", "und", "oder", "aber", "von", "vom", "zu", "zum", "zur",
  "an", "am", "in", "im", "auf", "aus", "bei", "beim", "mit", "nach", "über",
  "unter", "für", "ohne", "um", "durch", "gegen", "ist", "sind", "war",
  "waren", "sein", "bin", "bist", "seid", "haben", "habe", "hat", "hatte",
  "hatten", "wird", "werden", "wurde", "wurden", "kann", "können", "muss",
  "müssen", "soll", "sollen", "will", "wollen", "ich", "du", "er", "sie",
  "es", "wir", "ihr", "mich", "dich", "sich", "uns", "euch", "ihm", "ihn",
  "ihnen", "mir", "dir", "mein", "meine", "dein", "deine", "ihre", "unser",
  "unsere", "euer", "eure", "dieser", "diese", "dieses", "jener", "wie",
  "was", "wer", "wann", "wo", "warum", "wenn", "dass", "weil", "denn",
  "doch", "nicht", "kein", "keine", "ja", "nein", "sehr", "mehr", "weniger",
  "auch", "nur", "schon", "noch", "alle", "alles", "andere", "zwischen",
  "seit", "bis", "da", "hier", "dort", "so", "dann", "als", "man",
]);

const STOPWORDS_BY_LANG: Record<string, Set<string>> = {
  en: STOPWORDS_EN,
  es: STOPWORDS_ES,
  fr: STOPWORDS_FR,
  de: STOPWORDS_DE,
};

function stopwordsFor(lang: string): Set<string> {
  return STOPWORDS_BY_LANG[lang] ?? STOPWORDS_EN;
}

/** Lowercase + normalize curly/back apostrophes so server and client keys match. */
export function normalizeWord(s: string): string {
  return s.toLowerCase().replace(/[`'‘’]/g, "'").trim();
}

// A "word" = a letter run that may contain internal apostrophes/hyphens.
const WORD_RE = /[\p{L}][\p{L}'‘’-]*/gu;

/**
 * Extract content words worth pre-glossing from a block of text: alphabetic,
 * length >= 3, not a stopword for the given Learn content language ("en" |
 * "es" | "fr", defaults to "en"). Lowercased + deduped, in first-seen order.
 */
export function extractWords(text: string, lang = "en"): string[] {
  const stop = stopwordsFor(lang);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(WORD_RE)) {
    const w = normalizeWord(m[0]);
    if (w.length < 3 || stop.has(w) || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out;
}

/**
 * Same tokenize/dedup rules as `extractWords`, but WITHOUT the stopword filter —
 * used only for the pre-gloss batch, so function words ("how", "of", "because")
 * get pre-translated too. Deliberately separate from `extractWords`/`STOPWORDS`,
 * which also feeds Personal Language Graph harvesting and must keep excluding
 * function words there.
 */
export function extractAllWords(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(WORD_RE)) {
    const w = normalizeWord(m[0]);
    if (seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out;
}

/**
 * Flatten exactly the article text rendered through GlossedText. Structured
 * articles include tappable headings, list items, and quotes that are absent
 * from the legacy paragraphs array, so browser and server must share this view.
 */
export function articleGlossText(
  paragraphs: string[],
  blocks?: ArticleBlock[] | null,
): string {
  if (!blocks) return paragraphs.join("\n");
  return blocks
    .flatMap((block) => (block.t === "ul" ? block.items : [block.text]))
    .join("\n");
}

/** First real sentence for each normalized word. Quick-gloss generation sends
 * these in a deduplicated sentence table, so ambiguous function words get one
 * useful article sense without a separate request when the learner taps. */
export function firstSentenceByWord(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const paragraph of text.split(/\n+/)) {
    for (const sentence of splitSentences(paragraph)) {
      const boundedSentence = sentence.slice(0, 500);
      for (const match of sentence.matchAll(WORD_RE)) {
        const word = normalizeWord(match[0]);
        if (!(word in out)) out[word] = boundedSentence;
      }
    }
  }
  return out;
}

export interface DisplayToken {
  /** Literal text to render (may include leading/trailing punctuation + spaces). */
  text: string;
  /** The tappable word core, normalized (the gloss/status lookup key), or null. */
  word: string | null;
}

/**
 * Split a sentence into display tokens, preserving spacing and punctuation, while
 * exposing each word's normalized lookup key. The reader renders `text`; a token
 * with a non-null `word` is tappable.
 */
export function tokenizeForDisplay(sentence: string): DisplayToken[] {
  const tokens: DisplayToken[] = [];
  for (const chunk of sentence.split(/(\s+)/)) {
    if (chunk.length === 0) continue;
    if (/^\s+$/.test(chunk)) {
      tokens.push({ text: chunk, word: null });
      continue;
    }
    // Split a chunk like "Mars," into prefix / word / suffix so punctuation stays
    // outside the tappable span.
    const m = chunk.match(/^([^\p{L}]*)([\p{L}][\p{L}'‘’-]*)?([^\p{L}]*)$/u);
    if (!m || !m[2]) {
      tokens.push({ text: chunk, word: null });
      continue;
    }
    const [, prefix, core, suffix] = m;
    if (prefix) tokens.push({ text: prefix, word: null });
    tokens.push({ text: core, word: normalizeWord(core) });
    if (suffix) tokens.push({ text: suffix, word: null });
  }
  return tokens;
}

/** Split a paragraph into sentences (each carries its terminal punctuation). */
export function splitSentences(paragraph: string): string[] {
  return paragraph
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
