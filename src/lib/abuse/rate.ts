import type { Store } from '../intake/store';

export type RateResult = { ok: true } | { ok: false; reason: 'limited' | 'store_error' };

/** Counts one hit against a limit. Any store error means "no" (fails closed). */
export async function hit(store: Store, key: string, limit: number, ttlSeconds: number): Promise<RateResult> {
  try {
    const count = await store.incrBy(key, 1, ttlSeconds);
    return count > limit ? { ok: false, reason: 'limited' } : { ok: true };
  } catch {
    return { ok: false, reason: 'store_error' };
  }
}

export const HOUR = 60 * 60;
export const DAY = 2 * 24 * 60 * 60; // two days, so a counter never vanishes in the middle of its own day

export const dayKey = (now: Date) => now.toISOString().slice(0, 10);
export const hourKey = (now: Date) => now.toISOString().slice(0, 13);

/** Everything that limits saving reports and leads. One file, so it is easy to review. */
export const SAVE_LIMITS = {
  reportsPerIpPerHour: 10,
  reportsPerIpPerDay: 30,
  reportsPerDay: 500,
  leadsPerIpPerHour: 5,
  leadsPerIpPerDay: 10,
  leadsPerEmailPerDay: 3,
  /** Resend's free plan allows 100 emails a day. We stop at 80 and keep the rest as spare. */
  emailsPerDay: 80,
} as const;

export type SaveLimits = { [K in keyof typeof SAVE_LIMITS]: number };

/**
 * The limits to use. Outside production the per-address limits are loosened, so testing on your own
 * computer does not lock you out. The daily totals (reports, emails) stay the same everywhere.
 */
export function saveLimits(env: Record<string, string | undefined> = process.env): SaveLimits {
  if (env.NODE_ENV === 'production') return { ...SAVE_LIMITS };
  return {
    ...SAVE_LIMITS,
    reportsPerIpPerHour: 1000,
    reportsPerIpPerDay: 1000,
    leadsPerIpPerHour: 1000,
    leadsPerIpPerDay: 1000,
    leadsPerEmailPerDay: 1000,
  };
}
