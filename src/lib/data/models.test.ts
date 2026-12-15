import { describe, it, expect } from 'vitest';
import { MODELS } from './models';

describe('price table', () => {
  it('every model has positive prices, an https source and a date', () => {
    for (const m of MODELS) {
      expect(m.inputPerM, m.id).toBeGreaterThan(0);
      expect(m.outputPerM, m.id).toBeGreaterThan(0);
      expect(m.sourceUrl, m.id).toMatch(/^https:\/\//);
      expect(m.checkedOn, m.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('model ids are unique', () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cache and batch fields, when present, are sane', () => {
    for (const m of MODELS) {
      if (m.cacheReadPerM !== undefined) expect(m.cacheReadPerM, m.id).toBeLessThanOrEqual(m.inputPerM);
      if (m.batchDiscount !== undefined) {
        expect(m.batchDiscount, m.id).toBeGreaterThanOrEqual(0);
        expect(m.batchDiscount, m.id).toBeLessThan(1);
      }
    }
  });
});
