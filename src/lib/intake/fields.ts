/** The form fields the AI can mark as guessed. These are exactly the FormLine keys. */
export const INFERRABLE_FIELDS = [
  'modelId',
  'task',
  'quality',
  'requests',
  'inputTokens',
  'outputTokens',
  'cachedPct',
  'batchPct',
] as const;
export type InferrableField = (typeof INFERRABLE_FIELDS)[number];
