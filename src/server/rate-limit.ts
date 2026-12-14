const PRUNE_EVERY_N_CALLS = 256;

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private callsSincePrune = 0;

  constructor(
    private readonly maxRequests: number = 20,
    private readonly windowMs: number = 60_000,
    private readonly now: () => number = () => Date.now(),
  ) {}

  isLimited(key: string): boolean {
    const current = this.now();
    this.pruneIdleBucketsPeriodically(current);
    const existing = this.buckets.get(key) ?? [];
    const recent = existing.filter((ts) => current - ts < this.windowMs);
    recent.push(current);
    this.buckets.set(key, recent);
    return recent.length > this.maxRequests;
  }

  get trackedKeys(): number {
    return this.buckets.size;
  }

  // Without pruning, every IP that ever hit the server would stay in memory forever.
  private pruneIdleBucketsPeriodically(current: number): void {
    if (++this.callsSincePrune < PRUNE_EVERY_N_CALLS) return;
    this.callsSincePrune = 0;
    for (const [key, timestamps] of this.buckets) {
      const newest = timestamps[timestamps.length - 1] ?? 0;
      if (current - newest >= this.windowMs) this.buckets.delete(key);
    }
  }
}
