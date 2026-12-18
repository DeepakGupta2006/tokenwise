import { MODELS } from '../data/models';
import { INTAKE_PRICE_MODEL_ID, MAX_OUTPUT_TOKENS, RESERVED_THINKING_TOKENS } from './limits';

export interface TokenPrice {
  inputPerM: number;
  outputPerM: number;
}

/** The intake model's price, read from the same sourced table as everything else. */
export function intakePrice(): TokenPrice {
  const model = MODELS.find((m) => m.id === INTAKE_PRICE_MODEL_ID);
  if (!model) throw new Error(`Intake model ${INTAKE_PRICE_MODEL_ID} is missing from the price table`);
  return { inputPerM: model.inputPerM, outputPerM: model.outputPerM };
}

/**
 * Cost in micro-dollars (1,000,000 = $1). A price of $X per million tokens is exactly
 * X micro-dollars per token, so no rounding errors build up. Rounded up, never down.
 */
export function costMicro(inputTokens: number, outputTokens: number, price: TokenPrice = intakePrice()): number {
  return Math.ceil(inputTokens * price.inputPerM + outputTokens * price.outputPerM);
}

/**
 * The most one call could cost, reserved before the call is made. Input is estimated
 * generously at 1 token per 3 characters, and output is the maximum plus a thinking allowance.
 */
export function reserveMicro(promptChars: number, price: TokenPrice = intakePrice()): number {
  const inputEstimate = Math.ceil(promptChars / 3) + 50;
  return costMicro(inputEstimate, MAX_OUTPUT_TOKENS + RESERVED_THINKING_TOKENS, price);
}
