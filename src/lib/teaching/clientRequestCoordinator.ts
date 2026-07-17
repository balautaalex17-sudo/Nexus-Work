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

/** Recheck a newly-banked feed quickly, then stop. No indefinite polling. */
export const EMPTY_FEED_RETRY_DELAYS_MS = [750, 1_500, 3_000, 5_000, 8_000, 12_000] as const;

export function emptyFeedRetryDelay(attempt: number): number | null {
  if (!Number.isInteger(attempt) || attempt < 0) return null;
  return EMPTY_FEED_RETRY_DELAYS_MS[attempt] ?? null;
}

/** Only the first empty read may spend quota; later attempts are cache polls. */
export function shouldRequestFeedGeneration(attempt: number): boolean {
  return attempt === 0;
}
