/** Share one in-flight promise per key, then release it for refresh or retry. */
export function createClientRequestCoordinator<T>() {
  const inFlight = new Map<string, Promise<T>>();

  return {
    has(key: string): boolean {
      return inFlight.has(key);
    },

    request(key: string, load: () => Promise<T>): Promise<T> {
      const existing = inFlight.get(key);
      if (existing) return existing;

      const request = load().finally(() => {
        inFlight.delete(key);
      });
      inFlight.set(key, request);
      return request;
    },
  };
}

/** Recheck a newly-banked feed quickly, then keep a cheap background watch. */
export const EMPTY_FEED_RETRY_DELAYS_MS = [
  500,
  750,
  1_000,
  1_500,
  2_000,
  2_500,
  3_500,
  5_000,
  8_000,
  12_000,
  15_000,
] as const;
export const EMPTY_FEED_STEADY_RETRY_DELAY_MS = 15_000;

export function emptyFeedRetryDelay(attempt: number): number | null {
  if (!Number.isInteger(attempt) || attempt < 0) return null;
  return EMPTY_FEED_RETRY_DELAYS_MS[attempt] ?? EMPTY_FEED_STEADY_RETRY_DELAY_MS;
}

/** Remember cells already generating so a language/level round trip cannot repay. */
export function createFeedGenerationRequestTracker() {
  const requested = new Set<string>();

  return {
    start(key: string): boolean {
      if (requested.has(key)) return false;
      requested.add(key);
      return true;
    },

    clear(key: string): void {
      requested.delete(key);
    },
  };
}

export function isEmptyFeedTakingLonger(attempt: number): boolean {
  return attempt >= EMPTY_FEED_RETRY_DELAYS_MS.length;
}

/** Only the first empty read may spend quota; later attempts are cache polls. */
export function shouldRequestFeedGeneration(attempt: number): boolean {
  return attempt === 0;
}
