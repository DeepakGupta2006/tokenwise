/**
 * Every assumption the cost engine makes, in one place.
 * Each one is explained in ARCHITECTURE.md and logged in BUILD_LOG.md.
 */

/** Share of requests sent to a small model when the user must stay on a frontier model. */
export const ROUTING_SHARE = 0.6;

/** Share of the repeated prefix that is served from cache. The rest pays the cache write rate. */
export const CACHE_HIT_RATE = 0.9;

/** Meterline's flat discount on whatever cost is left (set by the assignment brief). */
export const COMMITTED_DISCOUNT = 0.2;

/** Under this monthly saving we say the setup is already efficient. */
export const ALREADY_EFFICIENT_BELOW_MONTHLY = 50;

/** Over this monthly saving we push the Meterline call. */
export const SUGGEST_CALL_ABOVE_MONTHLY = 1000;
