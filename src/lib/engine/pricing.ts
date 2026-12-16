import { CACHE_HIT_RATE, COMMITTED_DISCOUNT } from './assumptions';
import type { ModelPrice, Quality, TaskType, WorkloadLine } from './types';

const PER_MILLION = 1_000_000;

/** One slice of the traffic and the model that serves it. */
export interface Allocation {
  model: ModelPrice;
  share: number; // 0..1 of the line's requests
}

export interface StageCosts {
  afterModel: number;
  afterCaching: number;
  afterBatch: number;
  afterCommitted: number;
}

/** 1 = frontier quality, 2 = strong, 3 = good for simple work. Lower is better. */
export function tierNumber(model: ModelPrice): 1 | 2 | 3 {
  if (model.tier === 'flagship') return 1;
  if (model.tier === 'mid') return 2;
  return 3;
}

const EASY_TASKS: ReadonlySet<TaskType> = new Set(['classification', 'summarisation']);

/** Tasks where a small model can take most requests without hurting the result. */
export const ROUTABLE_TASKS: ReadonlySet<TaskType> = new Set([
  'chat',
  'classification',
  'summarisation',
  'rag',
]);

/** The worst (highest) tier number that still meets the user's quality requirement. */
export function maxTierAllowed(task: TaskType, quality: Quality): 1 | 2 | 3 {
  if (quality === 'frontier') return 1;
  if (quality === 'cheapest') return 3;
  return EASY_TASKS.has(task) ? 3 : 2;
}

/** Monthly cost at published list prices with no discounts. */
export function listCost(model: ModelPrice, line: WorkloadLine, share = 1): number {
  const requests = line.requestsPerMonth * share;
  return (
    (requests * (line.inputTokens * model.inputPerM + line.outputTokens * model.outputPerM)) /
    PER_MILLION
  );
}

/**
 * Monthly cost after prompt caching, priced on THIS model.
 * The repeated prefix pays the cache read rate on hits and the write rate on misses.
 * Models with no cache read price get no caching saving.
 */
export function cachedCost(model: ModelPrice, line: WorkloadLine, share = 1): number {
  const base = listCost(model, line, share);
  if (model.cacheReadPerM === undefined || line.cachedPrefixShare <= 0) return base;

  const requests = line.requestsPerMonth * share;
  const cachedTokens = line.inputTokens * line.cachedPrefixShare;
  const freshTokens = line.inputTokens - cachedTokens;
  const writeRate = model.cacheWritePerM ?? model.inputPerM;
  const cachedRate = CACHE_HIT_RATE * model.cacheReadPerM + (1 - CACHE_HIT_RATE) * writeRate;

  const cost =
    (requests *
      (freshTokens * model.inputPerM +
        cachedTokens * cachedRate +
        line.outputTokens * model.outputPerM)) /
    PER_MILLION;
  return Math.min(base, cost);
}

/** Batch discount on the batchable share of whatever is left after caching (the discounts stack). */
export function batchedCost(model: ModelPrice, line: WorkloadLine, afterCaching: number): number {
  if (!model.batchDiscount) return afterCaching;
  return afterCaching * (1 - line.batchableShare * model.batchDiscount);
}

/** Cost after each lever, applied in the fixed order: model, caching, batch, committed. */
export function stageCosts(allocations: Allocation[], line: WorkloadLine): StageCosts {
  let afterModel = 0;
  let afterCaching = 0;
  let afterBatch = 0;
  for (const { model, share } of allocations) {
    const base = listCost(model, line, share);
    const cached = cachedCost(model, line, share);
    afterModel += base;
    afterCaching += cached;
    afterBatch += batchedCost(model, line, cached);
  }
  return {
    afterModel,
    afterCaching,
    afterBatch,
    afterCommitted: afterBatch * (1 - COMMITTED_DISCOUNT),
  };
}
