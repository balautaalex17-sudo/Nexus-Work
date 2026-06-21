// Fluency & pacing metrics derived from Azure assessment word timestamps — no
// extra API. Pure compute over a minimal word shape so it stays client-safe
// (no import from the server-only assessment module). Azure offsets/durations
// are in 100-ns ticks (1e7 ticks = 1 second).

export interface TimedWord {
  word: string;
  offsetTicks: number;
  durationTicks: number;
}

export interface FluencyMetrics {
  wpm: number;
  pauseRatio: number; // 0-1
  fillerRate: number; // 0-1 (fillers / words)
  fillerCount: number;
  wordCount: number;
}

const TICKS_PER_SECOND = 10_000_000;

const FILLERS = new Set(["um", "uh", "er", "erm", "ah", "uhm", "hmm", "mmm"]);

function isFiller(word: string): boolean {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  return FILLERS.has(clean);
}

export function computeFluency(words: TimedWord[]): FluencyMetrics {
  const wordCount = words.length;
  if (wordCount === 0) {
    return { wpm: 0, pauseRatio: 0, fillerRate: 0, fillerCount: 0, wordCount: 0 };
  }

  const firstOffset = words[0].offsetTicks;
  let lastEnd = firstOffset;
  let spokenTicks = 0;
  let fillerCount = 0;
  for (const w of words) {
    spokenTicks += Math.max(0, w.durationTicks);
    lastEnd = Math.max(lastEnd, w.offsetTicks + Math.max(0, w.durationTicks));
    if (isFiller(w.word)) fillerCount += 1;
  }

  const totalSpanSeconds = Math.max(0, lastEnd - firstOffset) / TICKS_PER_SECOND;
  const spokenSeconds = spokenTicks / TICKS_PER_SECOND;

  const wpm = totalSpanSeconds > 0 ? Math.round(wordCount / (totalSpanSeconds / 60)) : 0;
  const pauseRatio =
    totalSpanSeconds > 0
      ? Math.min(1, Math.max(0, (totalSpanSeconds - spokenSeconds) / totalSpanSeconds))
      : 0;
  const fillerRate = fillerCount / wordCount;

  return { wpm, pauseRatio, fillerRate, fillerCount, wordCount };
}

/**
 * True only when there is enough speech for the pacing numbers to be meaningful.
 * A sub-second clip with a couple of recognised words produces a mathematically
 * valid but absurd WPM (e.g. 3000), so the UI gates on this before showing it.
 */
export function fluencyIsMeaningful(m: FluencyMetrics): boolean {
  return m.wordCount >= 3 && m.wpm > 0 && m.wpm <= 320;
}

/** Short plain-English read of the pacing, for the UI. */
export function pacingRead(m: FluencyMetrics): string {
  if (!fluencyIsMeaningful(m)) return "Not enough clear speech to measure pacing.";
  const speed =
    m.wpm < 90 ? "a measured pace" : m.wpm > 170 ? "quite fast" : "a natural pace";
  const pauses =
    m.pauseRatio > 0.45 ? "with frequent long pauses" : m.pauseRatio > 0.28 ? "with some pauses" : "with smooth flow";
  const fillers = m.fillerRate > 0.08 ? "; watch the filler words" : "";
  return `You spoke at ${speed} (${m.wpm} wpm) ${pauses}${fillers}.`;
}
