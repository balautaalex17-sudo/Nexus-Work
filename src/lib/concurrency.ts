// Bounded-concurrency map. Plain server util (no "use server") so it can be
// imported by multiple action modules — a "use server" file may only export
// async server actions, and a generic helper that takes a callback isn't a
// valid action.
export async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const runners = new Array(Math.min(Math.max(limit, 1), items.length || 1))
    .fill(0)
    .map(async () => {
      while (true) {
        const current = cursor++;
        if (current >= items.length) return;
        results[current] = await worker(items[current], current);
      }
    });
  await Promise.all(runners);
  return results;
}
