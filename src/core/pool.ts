// Reads several files at once without opening every request together: a bank's branch lists are
// up to 53 files, and a phone on a slow connection shares one thin line between them.

/** The most files a search reads at the same time. Picked by measurement, see docs/specs/search.md. */
export const READS_AT_ONCE = 6;

/**
 * Runs `task` on every item with at most `limit` running at once and returns the results in the
 * items' order. After a failure no new task starts, and the first failure is the one thrown.
 */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T, at: number) => Promise<R>,
): Promise<R[]> {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit must be 1 or more");
  const results: R[] = Array.from({ length: items.length });
  let next = 0;
  let failed = false;
  const worker = async (): Promise<void> => {
    while (!failed && next < items.length) {
      const at = next++;
      try {
        results[at] = await task(items[at] as T, at);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
