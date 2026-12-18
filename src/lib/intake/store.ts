/** The only thing the abuse guard needs from a database: an atomic counter that expires. */
export interface Store {
  /** Adds `amount` (may be negative) to a counter and returns the new value. */
  incrBy(key: string, amount: number, ttlSeconds: number): Promise<number>;
}

/** Counters in memory. Used for tests and local development only. */
export class MemoryStore implements Store {
  private values = new Map<string, { value: number; expiresAt: number }>();
  constructor(private now: () => number = Date.now) {}

  async incrBy(key: string, amount: number, ttlSeconds: number): Promise<number> {
    const current = this.values.get(key);
    const base = current && current.expiresAt > this.now() ? current.value : 0;
    const value = base + amount;
    this.values.set(key, { value, expiresAt: this.now() + ttlSeconds * 1000 });
    return value;
  }
}

/** Counters in Upstash Redis, over its REST API. One request does the add and the expiry together. */
export class UpstashStore implements Store {
  constructor(
    private url: string,
    private token: string,
    private fetchImpl: typeof fetch = fetch,
  ) {}

  async incrBy(key: string, amount: number, ttlSeconds: number): Promise<number> {
    const response = await this.fetchImpl(`${this.url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCRBY', key, String(amount)],
        ['EXPIRE', key, String(ttlSeconds)],
      ]),
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error(`Counter store answered ${response.status}`);
    const data = (await response.json()) as Array<{ result?: unknown; error?: string }>;
    const first = data[0];
    if (!first || first.error || typeof first.result !== 'number') throw new Error('Counter store sent a bad reply');
    return first.result;
  }
}

let devStore: MemoryStore | null = null;

/**
 * Production must use Redis, because serverless functions do not share memory.
 * With no Redis in production this returns null, and the AI intake switches itself off (fails closed).
 */
export function getStore(env: Record<string, string | undefined> = process.env): Store | null {
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  if (url && token) return new UpstashStore(url, token);
  if (env.NODE_ENV !== 'production') {
    devStore ??= new MemoryStore();
    return devStore;
  }
  return null;
}
