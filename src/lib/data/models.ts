import type { ModelPrice } from '../engine/types';

/**
 * Price table for the cost engine.
 *
 * RULES
 * - Copy every number from the provider's OFFICIAL pricing page (open it yourself).
 * - Prices are USD per 1M tokens.
 * - Set sourceUrl to that page and checkedOn to the day you checked it.
 * - Add 3 models per provider: flagship, mid and small.
 *   Providers: openai, anthropic, google, mistral, deepseek, groq (or Llama on Together).
 * - Mirror every entry in PRICING_SOURCES.md.
 */
export const MODELS: ModelPrice[] = [
  // Example shape (replace with real values from the pricing page):
  // {
  //   id: 'anthropic-model-name',
  //   provider: 'anthropic',
  //   name: 'Model name exactly as written on the page',
  //   tier: 'flagship',
  //   inputPerM: 0,
  //   outputPerM: 0,
  //   cacheReadPerM: 0,
  //   cacheWritePerM: 0,
  //   batchDiscount: 0.5,
  //   sourceUrl: 'https://...',
  //   checkedOn: '2026-12-15',
  // },
];
