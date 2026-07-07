// Pool configuration knobs. Client-safe (no server imports) so the constants
// can be referenced anywhere; the env reads are server-evaluated in practice
// because only server modules import them.

/**
 * Bump when a prompt change makes existing pool rows content-stale (the same
 * discipline as the audio cache's model key). Rows with an older version are
 * never served and get replaced by the background refill.
 */
export const POOL_PROMPT_VERSION = 1;

/** Target number of ready rows per (exam, part, genre) cell. */
export function poolDepth(): number {
  const raw = Number(process.env.POOL_DEPTH ?? "2");
  return Number.isFinite(raw) && raw > 0 ? Math.min(raw, 10) : 2;
}

/** Kill switch: POOL_DISABLED=1 bypasses the pool entirely (serve AND refill). */
export function poolDisabled(): boolean {
  return process.env.POOL_DISABLED === "1";
}

/** How many candidate rows the serve fetches before fit-ranking. */
export const POOL_SERVE_CANDIDATES = 12;
