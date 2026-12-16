import type { FormLine } from './schema';

/** A realistic starting point, so a first-time visitor sees a result straight away. */
export function exampleLine(id: string): FormLine {
  return {
    id,
    modelId: 'openai-gpt-6-3-astra',
    requests: '50000',
    inputTokens: '1500',
    outputTokens: '400',
    task: 'chat',
    quality: 'good_enough',
    cachedPct: '50',
    batchPct: '0',
  };
}

/** A new empty-ish line for "Add another workload". */
export function newLine(id: string): FormLine {
  return {
    id,
    modelId: 'openai-gpt-6-3-astra',
    requests: '10000',
    inputTokens: '1000',
    outputTokens: '300',
    task: 'classification',
    quality: 'good_enough',
    cachedPct: '0',
    batchPct: '0',
  };
}
