import type { ModelPrice } from '../engine/types';

/**
 * Price table for the cost engine. USD per 1M tokens.
 * Every entry is mirrored in PRICING_SOURCES.md with the same URL and date.
 *
 * Assumptions (also logged in BUILD_LOG.md):
 * - "flagship / mid / small" is our own grouping within each provider (see MODEL_TIERS.md).
 * - DeepSeek bills peak and off-peak rates; we use PEAK (worst case, conservative).
 * - Anthropic Haiku 5.5 and Google Pro use the standard short-prompt rate
 *   (Haiku up to 100k tokens, Gemini Pro up to 200k tokens).
 * - cacheWritePerM is only set where the provider charges extra to write the cache.
 * - batchDiscount is only set where the provider's page states it.
 */
export const MODELS: ModelPrice[] = [
  // ---------- Anthropic ----------
  {
    id: 'anthropic-fable-5-2',
    provider: 'anthropic',
    name: 'Claude Fable 5.2',
    tier: 'flagship',
    inputPerM: 8,
    outputPerM: 40,
    cacheWritePerM: 10,
    cacheReadPerM: 0.2,
    batchDiscount: 0.5,
    sourceUrl: 'https://platform.claude.com/docs/about-claude/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'anthropic-sonnet-5-5',
    provider: 'anthropic',
    name: 'Claude Sonnet 5.5',
    tier: 'mid',
    inputPerM: 2,
    outputPerM: 10,
    cacheWritePerM: 2.5,
    cacheReadPerM: 0.1,
    batchDiscount: 0.5,
    sourceUrl: 'https://platform.claude.com/docs/about-claude/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'anthropic-haiku-5-5',
    provider: 'anthropic',
    name: 'Claude Haiku 5.5',
    tier: 'small',
    inputPerM: 0.1,
    outputPerM: 0.5,
    cacheWritePerM: 0.125,
    cacheReadPerM: 0.01,
    batchDiscount: 0.5,
    sourceUrl: 'https://platform.claude.com/docs/about-claude/pricing',
    checkedOn: '2026-12-16',
  },

  // ---------- OpenAI ----------
  {
    id: 'openai-gpt-6-3-astra',
    provider: 'openai',
    name: 'gpt-6.3-astra',
    tier: 'flagship',
    inputPerM: 8,
    outputPerM: 40,
    cacheReadPerM: 0.4,
    cacheWritePerM: 10,
    batchDiscount: 0.5,
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'openai-gpt-6-1-terra',
    provider: 'openai',
    name: 'gpt-6.1-terra',
    tier: 'mid',
    inputPerM: 1,
    outputPerM: 5,
    cacheReadPerM: 0.05,
    cacheWritePerM: 1.25,
    batchDiscount: 0.5,
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'openai-gpt-6-luna',
    provider: 'openai',
    name: 'gpt-6-luna',
    tier: 'small',
    inputPerM: 0.1,
    outputPerM: 0.5,
    cacheReadPerM: 0.01,
    cacheWritePerM: 0.125,
    batchDiscount: 0.5,
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: '2026-12-16',
  },

  // ---------- Google (Gemini API, paid tier, standard) ----------
  {
    id: 'google-gemini-4-carbon',
    provider: 'google',
    name: 'Gemini 4 Carbon',
    tier: 'flagship',
    inputPerM: 4,
    outputPerM: 20,
    cacheReadPerM: 0.2,
    batchDiscount: 0.5,
    sourceUrl: 'https://aistudio.google.com/docs/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'google-gemini-4-hydrogen',
    provider: 'google',
    name: 'Gemini 4 Hydrogen',
    tier: 'mid',
    inputPerM: 1.5,
    outputPerM: 7.5,
    cacheReadPerM: 0.075,
    batchDiscount: 0.5,
    sourceUrl: 'https://aistudio.google.com/docs/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'google-gemini-3-5-flash-lite',
    provider: 'google',
    name: 'Gemini 3.5 Flash-Lite',
    tier: 'small',
    inputPerM: 0.3,
    outputPerM: 2.5,
    cacheReadPerM: 0.03,
    batchDiscount: 0.5,
    sourceUrl: 'https://aistudio.google.com/docs/pricing',
    checkedOn: '2026-12-16',
  },

  // ---------- Mistral (prices: docs.mistral.ai/inference/pricing; batch: mistral.ai/en/pricing) ----------
  {
    id: 'mistral-large-4',
    provider: 'mistral',
    name: 'Mistral Large 4',
    tier: 'flagship',
    inputPerM: 0.7,
    outputPerM: 2.1,
    cacheReadPerM: 0.07,
    batchDiscount: 0.5,
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'mistral-small-4',
    provider: 'mistral',
    name: 'Mistral Small 4',
    tier: 'mid',
    inputPerM: 0.15,
    outputPerM: 0.6,
    batchDiscount: 0.5,
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'mistral-ministral-3-3b',
    provider: 'mistral',
    name: 'Ministral 3 (3B)',
    tier: 'small',
    inputPerM: 0.1,
    outputPerM: 0.1,
    batchDiscount: 0.5,
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: '2026-12-16',
  },

  // ---------- DeepSeek (PEAK rates; off-peak is half) ----------
  {
    id: 'deepseek-v4-pro',
    provider: 'deepseek',
    name: 'deepseek-v4-pro',
    tier: 'flagship',
    inputPerM: 1.32,
    outputPerM: 3.96,
    cacheReadPerM: 0.044,
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    checkedOn: '2026-12-16',
  },
  {
    id: 'deepseek-flash',
    provider: 'deepseek',
    name: 'deepseek-flash',
    tier: 'small',
    inputPerM: 0.3,
    outputPerM: 1.2,
    cacheReadPerM: 0.006,
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    checkedOn: '2026-12-16',
  },

  // ---------- Open-weight model on a hosted provider (Together AI, Meta models) ----------
  {
    id: 'together-muse-spark-open-816b',
    provider: 'together',
    name: 'Meta Muse Spark Open 816B A42B (Together)',
    tier: 'flagship',
    inputPerM: 1.25,
    outputPerM: 4.25,
    cacheReadPerM: 0.15,
    sourceUrl: 'https://docs.together.ai/docs/serverless/models',
    checkedOn: '2026-12-16',
  },
  {
    id: 'together-muse-glimmer-30b',
    provider: 'together',
    name: 'Meta Muse Glimmer 30B (Together)',
    tier: 'small',
    inputPerM: 0.35,
    outputPerM: 1.5,
    cacheReadPerM: 0.04,
    sourceUrl: 'https://docs.together.ai/docs/serverless/models',
    checkedOn: '2026-12-16',
  },
];
