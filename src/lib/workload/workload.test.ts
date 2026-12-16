import { describe, expect, it } from 'vitest';
import { analyzeForm } from './analyzeForm';
import { exampleLine, newLine } from './defaults';
import { MAX_LINES, parseLine, parseStoredWorkload, serializeWorkload, type FormLine } from './schema';
import { usd } from '../format';

const base = (): FormLine => exampleLine('a');

describe('parseLine (form validation)', () => {
  it('turns typed text into engine input, with percentages as shares', () => {
    const parsed = parseLine(base());
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.line.requestsPerMonth).toBe(50000);
      expect(parsed.line.inputTokens).toBe(1500);
      expect(parsed.line.cachedPrefixShare).toBe(0.5);
      expect(parsed.line.batchableShare).toBe(0);
    }
  });

  it('accepts thousands separators and spaces', () => {
    const parsed = parseLine({ ...base(), requests: '50,000', inputTokens: ' 1 500 ' });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.line.requestsPerMonth).toBe(50000);
      expect(parsed.line.inputTokens).toBe(1500);
    }
  });

  it('rejects empty, text, negative and fractional counts with a message on the right field', () => {
    const parsed = parseLine({ ...base(), requests: '', inputTokens: 'lots', outputTokens: '-5' });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.errors.requests).toBe('Enter a number');
      expect(parsed.errors.inputTokens).toBe('Enter a number');
      expect(parsed.errors.outputTokens).toBe('Must be 0 or more');
      expect(parsed.errors.cachedPct).toBeUndefined();
    }
    const fractional = parseLine({ ...base(), requests: '10.5' });
    expect(fractional.ok).toBe(false);
  });

  it('rejects percentages outside 0 to 100 and absurdly large volumes', () => {
    const parsed = parseLine({ ...base(), cachedPct: '150', batchPct: '-1', requests: '99999999999999' });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) {
      expect(parsed.errors.cachedPct).toBe('Enter a percentage from 0 to 100');
      expect(parsed.errors.batchPct).toBe('Enter a percentage from 0 to 100');
      expect(parsed.errors.requests).toContain('or less');
    }
  });

  it('rejects a model that is not in the price table', () => {
    const parsed = parseLine({ ...base(), modelId: 'made-up-model' });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.errors.modelId).toBe('Choose a model from the list');
  });
});

describe('saved workload (localStorage text)', () => {
  it('round-trips what was saved', () => {
    const lines = [base(), { ...newLine('b'), requests: '' }];
    expect(parseStoredWorkload(serializeWorkload(lines))).toEqual(lines);
  });

  it('returns null for nothing, broken JSON or the wrong shape', () => {
    expect(parseStoredWorkload(null)).toBeNull();
    expect(parseStoredWorkload('')).toBeNull();
    expect(parseStoredWorkload('{not json')).toBeNull();
    expect(parseStoredWorkload('42')).toBeNull();
    expect(parseStoredWorkload(JSON.stringify({ version: 1, lines: 'nope' }))).toBeNull();
  });

  it('returns null for a wrong version, empty list or too many lines', () => {
    expect(parseStoredWorkload(JSON.stringify({ version: 2, lines: [base()] }))).toBeNull();
    expect(parseStoredWorkload(JSON.stringify({ version: 1, lines: [] }))).toBeNull();
    const tooMany = Array.from({ length: MAX_LINES + 1 }, (_, i) => exampleLine(`l${i}`));
    expect(parseStoredWorkload(serializeWorkload(tooMany))).toBeNull();
  });

  it('returns null for a bad task, an unknown model or repeated ids', () => {
    const badTask = { ...base(), task: 'poetry' };
    expect(parseStoredWorkload(JSON.stringify({ version: 1, lines: [badTask] }))).toBeNull();
    expect(parseStoredWorkload(serializeWorkload([{ ...base(), modelId: 'retired-model' }]))).toBeNull();
    expect(parseStoredWorkload(serializeWorkload([base(), base()]))).toBeNull();
  });
});

describe('analyzeForm (form to engine)', () => {
  it('runs the engine on valid lines', () => {
    const out = analyzeForm([base()]);
    expect(out.errors).toEqual([{}]);
    expect(out.result).not.toBeNull();
    // 50,000 requests x (1,500 in x $8 + 400 out x $40) per 1M tokens = $1,400, checked by hand.
    expect(out.result!.totals.currentMonthly).toBeCloseTo(1400, 6);
    expect(out.result!.totals.optimizedMonthly).toBeLessThan(1400);
  });

  it('gives no result, and points at the bad line, when any line is invalid', () => {
    const out = analyzeForm([base(), { ...newLine('b'), outputTokens: 'x' }]);
    expect(out.result).toBeNull();
    expect(out.errors[0]).toEqual({});
    expect(out.errors[1].outputTokens).toBe('Enter a number');
  });

  it('adds several valid lines together', () => {
    const one = analyzeForm([base()]).result!;
    const two = analyzeForm([base(), { ...base(), id: 'b' }]).result!;
    expect(two.totals.currentMonthly).toBeCloseTo(one.totals.currentMonthly * 2, 6);
  });
});

describe('usd', () => {
  it('shows whole dollars for big amounts and cents for small ones', () => {
    expect(usd(1234.5)).toBe('$1,235');
    expect(usd(12.3)).toBe('$12.30');
  });
  it('never shows -$0.00 or NaN', () => {
    expect(usd(-0.001)).toBe('$0.00');
    expect(usd(Number.NaN)).toBe('$0.00');
  });
});
