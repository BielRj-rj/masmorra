export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number = 20,
    private readonly windowMs: number = 60_000,
    private readonly now: () => number = () => Date.now(),
  ) {}

  isLimited(key: string): boolean {
    const current = this.now();
    const existing = this.buckets.get(key) ?? [];
    const recent = existing.filter((ts) => current - ts < this.windowMs);
    recent.push(current);
    this.buckets.set(key, recent);
    return recent.length > this.maxRequests;
  }
}
