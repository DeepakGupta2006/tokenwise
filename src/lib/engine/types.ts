export type Provider = 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'together';
export type Tier = 'flagship' | 'mid' | 'small';
export type TaskType = 'chat' | 'classification' | 'summarisation' | 'code' | 'rag' | 'agentic';
export type Quality = 'frontier' | 'good_enough' | 'cheapest';

export interface ModelPrice {
  id: string;
  provider: Provider;
  name: string;
  tier: Tier;
  inputPerM: number;        // USD per 1M input tokens
  outputPerM: number;       // USD per 1M output tokens
  cacheReadPerM?: number;   // USD per 1M cached input tokens
  cacheWritePerM?: number;
  batchDiscount?: number;   // 0.5 means 50% off
  sourceUrl: string;        // official pricing page
  checkedOn: string;        // YYYY-MM-DD
}

export interface WorkloadLine {
  modelId: string;
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  task: TaskType;
  quality: Quality;
  cachedPrefixShare: number; // 0..1
  batchableShare: number;    // 0..1
}