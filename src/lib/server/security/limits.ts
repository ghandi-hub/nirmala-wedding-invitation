// One application process. Expired buckets are reclaimed before accepting new keys.
export function createLimiter(capacity: number, duration: number, maxKeys: number) {
  const buckets = new Map<string, { count: number; reset: number }>();
  return (key: string, now = Date.now()) => {
    const current = buckets.get(key);
    if (current && current.reset > now) {
      if (current.count >= capacity) return false;
      current.count++;
      return true;
    }
    if (buckets.size >= maxKeys) {
      for (const [name, bucket] of buckets) if (bucket.reset <= now) buckets.delete(name);
      if (buckets.size >= maxKeys) return false;
    }
    buckets.set(key, { count: 1, reset: now + duration });
    return true;
  };
}
