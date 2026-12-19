import type { AnalysisResult } from '../engine/types';

/**
 * What we offer next to the saved report, chosen only from the engine's own flags:
 * - call:   savings over $1,000 a month, so Meterline is shown prominently
 * - alerts: already efficient or under $50 a month, so we say so and offer a price-drop signup instead
 * - save:   everything in between
 */
export type Offer = 'call' | 'alerts' | 'save';

export function offerFor(result: AnalysisResult): Offer {
  if (result.suggestMeterlineCall) return 'call';
  if (result.alreadyEfficient || result.totals.monthlySavings < 0.005) return 'alerts';
  return 'save';
}
