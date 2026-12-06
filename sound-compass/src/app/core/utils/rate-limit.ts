/** Maximum number of Spotify requests in flight at once (kept low to avoid 429s). */
export const MAX_CONCURRENT_REQUESTS = 2;

const MAX_RETRIES = 5;
const BASE_DELAY_MS = 1000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Run a request, retrying with exponential backoff when Spotify answers 429.
 * Other errors are rethrown immediately.
 */
export async function withRetry<T>(request: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request();
    } catch (e: unknown) {
      const isRateLimit = /rate limit|429/i.test((e as Error)?.message ?? '');
      if (!isRateLimit || attempt >= MAX_RETRIES) {
        throw e;
      }
      await sleep(BASE_DELAY_MS * 2 ** attempt);
    }
  }
}

/**
 * Run `worker` on every item with at most `concurrency` running at the same time.
 * Results keep the order of `items`.
 */
export async function mapWithConcurrency<T, R>(
  items: T[],
  worker: (item: T, index: number) => Promise<R>,
  concurrency: number = MAX_CONCURRENT_REQUESTS,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}
