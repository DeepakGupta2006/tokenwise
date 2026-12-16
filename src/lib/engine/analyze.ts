import { MODELS } from '../data/models';
import {
  ALREADY_EFFICIENT_BELOW_MONTHLY,
  ROUTING_SHARE,
  SUGGEST_CALL_ABOVE_MONTHLY,
} from './assumptions';
import {
  ROUTABLE_TASKS,
  listCost,
  maxTierAllowed,
  stageCosts,
  tierNumber,
  type Allocation,
} from './pricing';
import type {
  AnalysisResult,
  LeverSavings,
  LineResult,
  ModelOption,
  ModelPrice,
  Strategy,
  WorkloadLine,
} from './types';

const EPSILON = 1e-9;

function validate(line: WorkloadLine): void {
  const counts: [string, number][] = [
    ['requestsPerMonth', line.requestsPerMonth],
    ['inputTokens', line.inputTokens],
    ['outputTokens', line.outputTokens],
  ];
  for (const [name, value] of counts) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError(`${name} must be a number that is 0 or more`);
    }
  }
  const shares: [string, number][] = [
    ['cachedPrefixShare', line.cachedPrefixShare],
    ['batchableShare', line.batchableShare],
  ];
  for (const [name, value] of shares) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError(`${name} must be between 0 and 1`);
    }
  }
}

function cheapest(models: ModelPrice[], line: WorkloadLine): ModelPrice | undefined {
  return [...models].sort((a, b) => listCost(a, line) - listCost(b, line))[0];
}

/** Analyse one workload line: current cost, then each lever in a fixed order. */
export function analyzeLine(line: WorkloadLine, models: ModelPrice[] = MODELS): LineResult {
  validate(line);

  const current = models.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  const currentMonthly = listCost(current, line);
  const maxTier = maxTierAllowed(line.task, line.quality);

  let strategy: Strategy = 'keep';
  let allocations: Allocation[] = [{ model: current, share: 1 }];
  let routedTo: ModelPrice | undefined;
  let topOptions: ModelOption[] = [];
  let reason = '';

  if (line.quality === 'frontier') {
    // The user must stay on a frontier model, so we never switch. We only route easy requests.
    const small = cheapest(
      models.filter((m) => tierNumber(m) === 3),
      line,
    );
    if (
      ROUTABLE_TASKS.has(line.task) &&
      small &&
      small.id !== current.id &&
      listCost(small, line) < currentMonthly
    ) {
      strategy = 'route';
      routedTo = small;
      allocations = [
        { model: current, share: 1 - ROUTING_SHARE },
        { model: small, share: ROUTING_SHARE },
      ];
      reason =
        `Keep ${current.name} for the hard requests and route ${Math.round(ROUTING_SHARE * 100)}% ` +
        `of easy ${line.task} requests to ${small.name}.`;
    } else {
      reason =
        `${current.name} is the right choice for ${line.task} at frontier quality, ` +
        `so only caching, batch and the committed discount apply.`;
    }
    topOptions = models
      .filter((m) => tierNumber(m) === 1)
      .map((m) => ({
        modelId: m.id,
        monthly: stageCosts([{ model: m, share: 1 }], line).afterCommitted,
        tier: 1 as const,
      }));
  } else {
    // Downgrade: pick the model that meets the quality tier at the lowest cost after every lever.
    const candidates = models
      .filter((m) => tierNumber(m) <= maxTier && listCost(m, line) <= currentMonthly + EPSILON)
      .map((m) => ({
        model: m,
        final: stageCosts([{ model: m, share: 1 }], line).afterCommitted,
      }))
      .sort((a, b) => a.final - b.final);

    topOptions = candidates.map((c) => ({
      modelId: c.model.id,
      monthly: c.final,
      tier: tierNumber(c.model),
    }));

    const currentFinal = stageCosts(allocations, line).afterCommitted;
    const best = candidates[0];
    if (best && best.model.id !== current.id && best.final < currentFinal - EPSILON) {
      strategy = 'downgrade';
      allocations = [{ model: best.model, share: 1 }];
      reason =
        `Switch from ${current.name} to ${best.model.name}: it meets your ` +
        `${line.quality.replace('_', ' ')} requirement for ${line.task} at a lower price.`;
    } else {
      reason =
        `${current.name} is already the cheapest model that meets your ` +
        `${line.quality.replace('_', ' ')} requirement for ${line.task}.`;
    }
  }

  topOptions = topOptions.sort((a, b) => a.monthly - b.monthly).slice(0, 3);
  if (topOptions.length === 0) {
    topOptions = [
      {
        modelId: current.id,
        monthly: stageCosts([{ model: current, share: 1 }], line).afterCommitted,
        tier: tierNumber(current),
      },
    ];
  }

  const stages = stageCosts(allocations, line);
  const recommended = allocations[0].model;

  return {
    line,
    strategy,
    currentMonthly,
    afterDowngrade: stages.afterModel,
    afterCaching: stages.afterCaching,
    afterBatch: stages.afterBatch,
    afterCommitted: stages.afterCommitted,
    leverSavings: {
      downgrade: currentMonthly - stages.afterModel,
      caching: stages.afterModel - stages.afterCaching,
      batch: stages.afterCaching - stages.afterBatch,
      committed: stages.afterBatch - stages.afterCommitted,
    },
    recommendedModelId: recommended.id,
    routedToModelId: routedTo?.id,
    topOptions,
    reason,
  };
}

/** Analyse a whole workload (several lines) and add up the totals. */
export function analyze(lines: WorkloadLine[], models: ModelPrice[] = MODELS): AnalysisResult {
  const results = lines.map((line) => analyzeLine(line, models));

  const lever: LeverSavings = { downgrade: 0, caching: 0, batch: 0, committed: 0 };
  let currentMonthly = 0;
  let optimizedMonthly = 0;
  for (const r of results) {
    currentMonthly += r.currentMonthly;
    optimizedMonthly += r.afterCommitted;
    lever.downgrade += r.leverSavings.downgrade;
    lever.caching += r.leverSavings.caching;
    lever.batch += r.leverSavings.batch;
    lever.committed += r.leverSavings.committed;
  }
  const monthlySavings = currentMonthly - optimizedMonthly;

  return {
    lines: results,
    totals: {
      currentMonthly,
      optimizedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      leverSavings: lever,
    },
    alreadyEfficient: monthlySavings < ALREADY_EFFICIENT_BELOW_MONTHLY,
    suggestMeterlineCall: monthlySavings > SUGGEST_CALL_ABOVE_MONTHLY,
  };
}
