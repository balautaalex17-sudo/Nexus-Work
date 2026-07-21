export const INTERACTIVE_FEED_MAX_ATTEMPTS = 2;
export const INTERACTIVE_FEED_RETRY_DELAY_MS = 500;

const wait = (delay: number) => new Promise<void>((resolve) => setTimeout(resolve, delay));

/** Retry one transient empty/error result without charging the learner again. */
export async function runInteractiveFeedGeneration<T>(
  generate: () => Promise<T[]>,
  pause: (delay: number) => Promise<void> = wait,
): Promise<T[]> {
  for (let attempt = 0; attempt < INTERACTIVE_FEED_MAX_ATTEMPTS; attempt += 1) {
    try {
      const items = await generate();
      if (items.length > 0 || attempt === INTERACTIVE_FEED_MAX_ATTEMPTS - 1) return items;
    } catch (error) {
      if (attempt === INTERACTIVE_FEED_MAX_ATTEMPTS - 1) throw error;
    }
    await pause(INTERACTIVE_FEED_RETRY_DELAY_MS);
  }
  return [];
}
