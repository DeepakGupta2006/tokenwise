import type { Limits } from './limits';
import type { Store } from './store';

export type GuardFailure = 'ip_rate' | 'ip_daily' | 'global_calls' | 'daily_cap' | 'store_error';
export type GuardResult = { ok: true; spendKey: string } | { ok: false; reason: GuardFailure };

const DAY_SECONDS = 2 * 24 * 60 * 60;

function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10); // the day in UTC
}

/**
 * Runs every check before the LLM is called, in order from cheapest to most important.
 * The money is reserved up front (worst case) and corrected afterwards by `settle`, so
 * two requests that arrive at the same moment cannot both slip under the cap.
 * Any store error means "no": the guard fails closed.
 */
export async function reserve(args: {
  store: Store;
  ipHash: string;
  now: Date;
  reserveMicro: number;
  limits: Limits;
}): Promise<GuardResult> {
  const { store, ipHash, now, reserveMicro, limits } = args;
  const day = dayKey(now);
  const window = Math.floor(now.getTime() / (10 * 60 * 1000));
  const spendKey = `intake:spend:${day}`;

  try {
    const inWindow = await store.incrBy(`intake:ip:${ipHash}:w${window}`, 1, 15 * 60);
    if (inWindow > limits.ipPer10Min) return { ok: false, reason: 'ip_rate' };

    const ipToday = await store.incrBy(`intake:ip:${ipHash}:d${day}`, 1, DAY_SECONDS);
    if (ipToday > limits.ipPerDay) return { ok: false, reason: 'ip_daily' };

    const callsToday = await store.incrBy(`intake:calls:${day}`, 1, DAY_SECONDS);
    if (callsToday > limits.globalCallsPerDay) return { ok: false, reason: 'global_calls' };

    const spentToday = await store.incrBy(spendKey, reserveMicro, DAY_SECONDS);
    if (spentToday > limits.dailyCapMicro) {
      await store.incrBy(spendKey, -reserveMicro, DAY_SECONDS); // hand the reservation back
      return { ok: false, reason: 'daily_cap' };
    }
    return { ok: true, spendKey };
  } catch {
    return { ok: false, reason: 'store_error' };
  }
}

/** After the call, replace the reserved amount with what was really spent. Never throws. */
export async function settle(args: {
  store: Store;
  spendKey: string;
  reservedMicro: number;
  actualMicro: number;
}): Promise<void> {
  const difference = args.actualMicro - args.reservedMicro;
  if (difference === 0) return;
  try {
    await args.store.incrBy(args.spendKey, difference, DAY_SECONDS);
  } catch {
    // The reservation stays counted, which errs on the side of spending less.
  }
}
