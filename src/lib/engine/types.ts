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
export type Strategy = 'downgrade' | 'route' | 'keep';

export interface ModelOption {
  modelId: string;
  monthly: number; // monthly cost after every lever, including the committed discount
  tier: 1 | 2 | 3;
}

export interface LeverSavings {
  downgrade: number; // model switch, or routing when strategy is 'route'
  caching: number;
  batch: number;
  committed: number;
}

export interface LineResult {
  line: WorkloadLine;
  strategy: Strategy;
  currentMonthly: number;
  afterDowngrade: number;
  afterCaching: number;
  afterBatch: number;
  afterCommitted: number;
  leverSavings: LeverSavings;
  recommendedModelId: string;
  routedToModelId?: string;
  topOptions: ModelOption[];
  reason: string;
}

export interface AnalysisTotals {
  currentMonthly: number;
  optimizedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  leverSavings: LeverSavings;
}

export interface AnalysisResult {
  lines: LineResult[];
  totals: AnalysisTotals;
  alreadyEfficient: boolean;      // monthly savings below the efficiency threshold
  suggestMeterlineCall: boolean;  // monthly savings above the call threshold
}
