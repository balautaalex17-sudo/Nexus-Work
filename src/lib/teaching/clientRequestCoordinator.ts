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
