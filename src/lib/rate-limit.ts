type Bucket = { count: number; resetAt: number };

const globalBuckets = globalThis as unknown as { hooklabRateBuckets?: Map<string, Bucket> };
const buckets = globalBuckets.hooklabRateBuckets ?? new Map<string, Bucket>();
globalBuckets.hooklabRateBuckets = buckets;

export function consumeRateLimit(key: string, limit = 120, windowMs = 60_000): boolean {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}
