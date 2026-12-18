/**
 * Every limit that keeps the AI intake cheap and safe lives in this one file,
 * so it is easy to review. PROMPTS.md and ARCHITECTURE.md explain each choice.
 */

/** The Gemini model that reads the description. The price comes from the models table. */
export const INTAKE_API_MODEL = 'gemini-3.5-flash-lite';
export const INTAKE_PRICE_MODEL_ID = 'google-gemini-3-5-flash-lite';

export const MIN_INPUT_CHARS = 10;
export const MAX_INPUT_CHARS = 1000;
/** Requests bigger than this are refused before anything is parsed. */
export const MAX_BODY_BYTES = 4096;

/** Most tokens the model may write back. The JSON answer is normally a few hundred. */
export const MAX_OUTPUT_TOKENS = 1500;
/** Extra tokens we reserve for hidden "thinking", which Google bills as output. */
export const RESERVED_THINKING_TOKENS = 1000;
export const LLM_TIMEOUT_MS = 15_000;

/** The assignment's hard ceiling is $5 a day. We stop at $1. */
export const DAILY_SPEND_CAP_USD = 1;

export interface Limits {
  ipPer10Min: number;
  ipPerDay: number;
  globalCallsPerDay: number;
  dailyCapMicro: number; // micro-dollars: 1,000,000 = $1
}

export const PRODUCTION_LIMITS: Limits = {
  ipPer10Min: 5,
  ipPerDay: 15,
  globalCallsPerDay: 300,
  dailyCapMicro: Math.round(DAILY_SPEND_CAP_USD * 1_000_000),
};

/** Local development gets looser per-person limits so you can test many inputs. The spend cap stays. */
export function defaultLimits(nodeEnv: string | undefined = process.env.NODE_ENV): Limits {
  if (nodeEnv === 'production') return PRODUCTION_LIMITS;
  return { ...PRODUCTION_LIMITS, ipPer10Min: 100, ipPerDay: 500 };
}
