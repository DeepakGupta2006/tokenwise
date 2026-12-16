import type { LeverSavings } from '@/lib/engine/types';

export const LEVER_NAMES: Record<keyof LeverSavings, string> = {
  downgrade: 'Model change',
  caching: 'Caching',
  batch: 'Batch',
  committed: 'Committed discount',
};
