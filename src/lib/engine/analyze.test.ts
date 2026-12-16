import { describe, it, expect } from 'vitest';
import { analyze, analyzeLine } from './analyze';
import { MODELS } from '../data/models';
import type { ModelPrice, Quality, TaskType, WorkloadLine } from './types';

// Small made-up price table so every expected number can be checked by hand.
const TEST_MODELS: ModelPrice[] = [
  {
    id: 'big', provider: 'openai', name: 'Big', tier: 'flagship',
    inputPerM: 10, outputPerM: 40, cacheReadPerM: 1, cacheWritePerM: 12.5, batchDiscount: 0.5,
    sourceUrl: 'https://example.com', checkedOn: '2026-12-16',
  },
  {
    id: 'mid', provider: 'openai', name: 'Mid', tier: 'mid',
    inputPerM: 2, outputPerM: 10, cacheReadPerM: 0.2, cacheWritePerM: 2.5, batchDiscount: 0.5,
    sourceUrl: 'https://example.com', checkedOn: '2026-12-16',
  },
  {
    id: 'small', provider: 'anthropic', name: 'Small', tier: 'small',
    inputPerM: 0.5, outputPerM: 2, cacheReadPerM: 0.05, batchDiscount: 0.5,
    sourceUrl: 'https://example.com', checkedOn: '2026-12-16',
  },
  {
    id: 'tiny', provider: 'mistral', name: 'Tiny', tier: 'small',
    inputPerM: 0.1, outputPerM: 0.4,
    sourceUrl: 'https://example.com', checkedOn: '2026-12-16',
  },
];

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    modelId: 'big',
    requestsPerMonth: 1000,
    inputTokens: 1000,
    outputTokens: 500,
    task: 'chat',
    quality: 'good_enough',
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe('current cost', () => {
  it('matches a hand calculation', () => {
    // 1000 requests x (1000 x $10 + 500 x $40) / 1,000,000 = $30
    expect(analyzeLine(line(), TEST_MODELS).currentMonthly).toBeCloseTo(30, 6);
  });

  it('is zero, not NaN, when there are no requests', () => {
    const r = analyzeLine(line({ requestsPerMonth: 0 }), TEST_MODELS);
    expect(r.currentMonthly).toBe(0);
    expect(r.afterCommitted).toBe(0);
    expect(Object.values(r.leverSavings).every(Number.isFinite)).toBe(true);
  });
});

describe('model downgrade', () => {
  it('picks the cheapest model that meets the quality tier, not the cheapest overall', () => {
    // good_enough chat needs tier 2 or better, so Mid is chosen and the tiny models are not.
    const r = analyzeLine(line({ task: 'chat', quality: 'good_enough' }), TEST_MODELS);
    expect(r.strategy).toBe('downgrade');
    expect(r.recommendedModelId).toBe('mid');
    expect(r.afterDowngrade).toBeCloseTo(7, 6);
  });

  it('allows a small model for easy tasks such as classification', () => {
    const r = analyzeLine(line({ task: 'classification', quality: 'good_enough' }), TEST_MODELS);
    expect(r.recommendedModelId).toBe('tiny');
  });

  it('never changes the model when the user must stay frontier', () => {
    const r = analyzeLine(line({ task: 'code', quality: 'frontier' }), TEST_MODELS);
    expect(r.strategy).toBe('keep');
    expect(r.recommendedModelId).toBe('big');
    expect(r.afterDowngrade).toBeCloseTo(r.currentMonthly, 6);
  });

  it('routes 60% of easy requests to the cheapest small model for frontier chat', () => {
    // 40% x $30 on Big + 60% x $0.30 on Tiny = $12.18
    const r = analyzeLine(line({ task: 'chat', quality: 'frontier' }), TEST_MODELS);
    expect(r.strategy).toBe('route');
    expect(r.recommendedModelId).toBe('big');
    expect(r.routedToModelId).toBe('tiny');
    expect(r.afterDowngrade).toBeCloseTo(12.18, 6);
  });

  it('keeps the current model when it is already the cheapest that qualifies', () => {
    const r = analyzeLine(
      line({ modelId: 'tiny', task: 'classification', quality: 'good_enough' }),
      TEST_MODELS,
    );
    expect(r.strategy).toBe('keep');
    expect(r.recommendedModelId).toBe('tiny');
    expect(r.afterDowngrade).toBeCloseTo(r.currentMonthly, 6);
  });
});

describe('caching, batch and committed discount', () => {
  it('prices caching on the recommended model, not the old one', () => {
    // On Mid: cached rate = 0.9 x 0.2 + 0.1 x 2.5 = 0.43. Half of 1000 input tokens are cached.
    // 1000 x (500 x 2 + 500 x 0.43 + 500 x 10) / 1,000,000 = 6.215
    const r = analyzeLine(line({ cachedPrefixShare: 0.5 }), TEST_MODELS);
    expect(r.recommendedModelId).toBe('mid');
    expect(r.afterCaching).toBeCloseTo(6.215, 6);
    expect(r.leverSavings.caching).toBeCloseTo(7 - 6.215, 6);
  });

  it('gives no batch saving when nothing is batchable', () => {
    const r = analyzeLine(line({ batchableShare: 0 }), TEST_MODELS);
    expect(r.leverSavings.batch).toBe(0);
    expect(r.afterBatch).toBeCloseTo(r.afterCaching, 9);
  });

  it('applies the batch discount to the batchable share only', () => {
    // Mid costs $7. Half is batchable at 50% off: 7 x (1 - 0.5 x 0.5) = 5.25
    const r = analyzeLine(line({ batchableShare: 0.5 }), TEST_MODELS);
    expect(r.afterBatch).toBeCloseTo(5.25, 6);
  });

  it('takes exactly 20% off whatever cost is left', () => {
    const r = analyzeLine(line({ batchableShare: 0.5 }), TEST_MODELS);
    expect(r.afterCommitted).toBeCloseTo(r.afterBatch * 0.8, 9);
    expect(r.afterCommitted).toBeCloseTo(4.2, 6);
  });
});

describe('no double counting', () => {
  const tasks: TaskType[] = ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'];
  const qualities: Quality[] = ['frontier', 'good_enough', 'cheapest'];

  it('lever savings add up exactly to current cost minus final cost, and costs only go down', () => {
    for (const task of tasks) {
      for (const quality of qualities) {
        const r = analyzeLine(
          line({ task, quality, cachedPrefixShare: 0.6, batchableShare: 0.3 }),
          TEST_MODELS,
        );
        const sum =
          r.leverSavings.downgrade +
          r.leverSavings.caching +
          r.leverSavings.batch +
          r.leverSavings.committed;
        expect(sum).toBeCloseTo(r.currentMonthly - r.afterCommitted, 9);
        expect(r.afterDowngrade).toBeLessThanOrEqual(r.currentMonthly + 1e-9);
        expect(r.afterCaching).toBeLessThanOrEqual(r.afterDowngrade + 1e-9);
        expect(r.afterBatch).toBeLessThanOrEqual(r.afterCaching + 1e-9);
        expect(r.afterCommitted).toBeLessThanOrEqual(r.afterBatch + 1e-9);
      }
    }
  });
});

describe('whole workload and flags', () => {
  it('adds up several lines and gives the annual saving as 12 months', () => {
    const result = analyze([line(), line({ modelId: 'mid', task: 'chat' })], TEST_MODELS);
    const sumCurrent = result.lines.reduce((s, l) => s + l.currentMonthly, 0);
    expect(result.totals.currentMonthly).toBeCloseTo(sumCurrent, 9);
    expect(result.totals.annualSavings).toBeCloseTo(result.totals.monthlySavings * 12, 9);
  });

  it('says the setup is already efficient when the saving is under $50 a month', () => {
    const result = analyze([line({ modelId: 'tiny', requestsPerMonth: 100 })], TEST_MODELS);
    expect(result.alreadyEfficient).toBe(true);
    expect(result.suggestMeterlineCall).toBe(false);
  });

  it('suggests the Meterline call when the saving is over $1,000 a month', () => {
    const result = analyze([line({ requestsPerMonth: 1_000_000 })], TEST_MODELS);
    expect(result.totals.monthlySavings).toBeGreaterThan(1000);
    expect(result.suggestMeterlineCall).toBe(true);
    expect(result.alreadyEfficient).toBe(false);
  });
});

describe('bad input', () => {
  it('rejects an unknown model', () => {
    expect(() => analyzeLine(line({ modelId: 'nope' }), TEST_MODELS)).toThrow('Unknown model');
  });

  it('rejects shares outside 0 to 1 and negative numbers', () => {
    expect(() => analyzeLine(line({ cachedPrefixShare: 1.4 }), TEST_MODELS)).toThrow(RangeError);
    expect(() => analyzeLine(line({ batchableShare: -0.1 }), TEST_MODELS)).toThrow(RangeError);
    expect(() => analyzeLine(line({ requestsPerMonth: -5 }), TEST_MODELS)).toThrow(RangeError);
  });
});

describe('real price table', () => {
  it('gives finite, never-higher costs for every model, task and quality', () => {
    const tasks: TaskType[] = ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'];
    const qualities: Quality[] = ['frontier', 'good_enough', 'cheapest'];
    for (const m of MODELS) {
      for (const task of tasks) {
        for (const quality of qualities) {
          const r = analyzeLine(
            line({ modelId: m.id, task, quality, cachedPrefixShare: 0.5, batchableShare: 0.4 }),
          );
          expect(Number.isFinite(r.afterCommitted), `${m.id} ${task} ${quality}`).toBe(true);
          expect(r.afterCommitted).toBeLessThanOrEqual(r.currentMonthly + 1e-9);
        }
      }
    }
  });
});
