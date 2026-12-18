import { describe, expect, it, vi } from 'vitest';
import { costMicro, reserveMicro } from './cost';
import type { LlmClient, LlmResult } from './gemini';
import { PRODUCTION_LIMITS, type Limits } from './limits';
import { renderSystemPrompt } from './prompt';
import { runIntake, type IntakeDeps } from './run';
import { MemoryStore, UpstashStore, getStore, type Store } from './store';

const TEXT = 'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';
const NOW = new Date('2026-12-17T10:00:00Z');
const SPEND_KEY = 'intake:spend:2026-12-17';

const goodAnswer = JSON.stringify({
  workloads: [
    {
      label: 'Support chatbot',
      modelId: 'openai-gpt-6-3-astra',
      task: 'chat',
      quality: 'good_enough',
      requests: 40000,
      inputTokens: 2500,
      outputTokens: 400,
      cachedPct: 50,
      batchPct: 0,
      inferred: ['modelId', 'inputTokens', 'outputTokens', 'quality', 'cachedPct'],
      note: null,
    },
  ],
  unclear: null,
});

const answer = (text: string, usage: Partial<LlmResult> = { inputTokens: 900, outputTokens: 300 }): LlmResult => ({
  text,
  inputTokens: usage.inputTokens ?? null,
  outputTokens: usage.outputTokens ?? null,
});

function setup(over: Partial<IntakeDeps> = {}, llmImpl?: LlmClient) {
  const llm = vi.fn(llmImpl ?? (async () => answer(goodAnswer)));
  const store = new MemoryStore();
  let n = 0;
  const logs: Record<string, unknown>[] = [];
  const deps: IntakeDeps = {
    llm,
    store,
    enabled: true,
    newId: () => `line${++n}`,
    now: () => NOW,
    limits: PRODUCTION_LIMITS,
    log: (entry) => logs.push(entry),
    ...over,
  };
  const spent = () => store.incrBy(SPEND_KEY, 0, 60);
  return { llm, store, deps, logs, spent, run: (text: unknown = TEXT, ip = 'ip-a') => runIntake(text, ip, deps) };
}

describe('the happy path', () => {
  it('returns a draft, calls the model once, and records the real cost', async () => {
    const t = setup();
    const result = await t.run();
    expect(result.ok).toBe(true);
    expect(t.llm).toHaveBeenCalledTimes(1);
    expect(await t.spent()).toBe(costMicro(900, 300));
    if (result.ok) expect(result.draft.lines).toHaveLength(1);
  });

  it('wraps the visitor text in tags and sends the full instructions', async () => {
    const t = setup();
    await t.run();
    const call = t.llm.mock.calls[0][0];
    expect(call.user).toContain('<user_description>');
    expect(call.system).toBe(renderSystemPrompt());
  });

  it('never writes the visitor text into the logs', async () => {
    const t = setup();
    await t.run();
    expect(JSON.stringify(t.logs)).not.toContain('support bot');
  });
});

describe('text checks happen before any money is spent', () => {
  it.each([
    ['too short', 'hi', 'too_short'],
    ['too long', 'a '.repeat(600), 'too_long'],
    ['not text', 12345, 'bad_request'],
  ])('refuses text that is %s without calling the model', async (_name, text, code) => {
    const t = setup();
    const result = await t.run(text);
    expect(result).toMatchObject({ ok: false, code });
    expect(t.llm).not.toHaveBeenCalled();
    expect(await t.spent()).toBe(0);
  });
});

describe('AI off: the tool must still work', () => {
  it.each([
    ['switched off', { enabled: false }],
    ['no API key', { llm: null }],
    ['no counter store', { store: null }],
  ])('says it is unavailable when %s', async (_name, over) => {
    const t = setup(over as Partial<IntakeDeps>);
    const result = await t.run();
    expect(result).toMatchObject({ ok: false, code: 'disabled', status: 503 });
    if (!result.ok) expect(result.message).toContain('form below');
    expect(t.llm).not.toHaveBeenCalled();
  });

  it('fails closed when the counter store is down', async () => {
    const broken: Store = { incrBy: async () => { throw new Error('redis down'); } };
    const t = setup({ store: broken });
    const result = await t.run();
    expect(result).toMatchObject({ ok: false, code: 'disabled' });
    expect(t.llm).not.toHaveBeenCalled();
  });
});

describe('abuse limits', () => {
  const limits = (over: Partial<Limits>): Limits => ({ ...PRODUCTION_LIMITS, ...over });

  it('limits each address, and does not affect other addresses', async () => {
    const t = setup({ limits: limits({ ipPer10Min: 2 }) });
    expect((await t.run(TEXT, 'ip-a')).ok).toBe(true);
    expect((await t.run(TEXT, 'ip-a')).ok).toBe(true);
    expect(await t.run(TEXT, 'ip-a')).toMatchObject({ ok: false, code: 'rate_limited', status: 429 });
    expect((await t.run(TEXT, 'ip-b')).ok).toBe(true);
    expect(t.llm).toHaveBeenCalledTimes(3);
  });

  it('limits each address per day', async () => {
    const t = setup({ limits: limits({ ipPerDay: 1 }) });
    expect((await t.run()).ok).toBe(true);
    expect(await t.run()).toMatchObject({ ok: false, code: 'rate_limited' });
  });

  it('stops everyone once the daily call count is reached', async () => {
    const t = setup({ limits: limits({ globalCallsPerDay: 1 }) });
    expect((await t.run(TEXT, 'ip-a')).ok).toBe(true);
    expect(await t.run(TEXT, 'ip-b')).toMatchObject({ ok: false, code: 'daily_cap' });
  });

  it('stops everyone at the daily spend cap, and hands the reservation back', async () => {
    const reservation = reserveMicro(renderSystemPrompt().length + 200);
    // When the model gives no usage figures, the full reservation counts as spent.
    const t = setup({ limits: limits({ dailyCapMicro: Math.round(reservation * 1.5) }) }, async () =>
      answer(goodAnswer, {}),
    );
    const first = await t.run();
    expect(first.ok).toBe(true);
    const spentAfterFirst = await t.spent();
    expect(await t.run()).toMatchObject({ ok: false, code: 'daily_cap', status: 503 });
    expect(await t.spent()).toBe(spentAfterFirst); // the refused call left no charge behind
    expect(t.llm).toHaveBeenCalledTimes(1);
  });

  it('keeps the production cap under the assignment ceiling of $5 a day', () => {
    expect(PRODUCTION_LIMITS.dailyCapMicro).toBeLessThanOrEqual(5_000_000);
  });
});

describe('when the model misbehaves', () => {
  it('ignores an answer that is not valid JSON, but still counts the cost', async () => {
    const t = setup({}, async () => answer('Sorry, I cannot help with that.'));
    expect(await t.run()).toMatchObject({ ok: false, code: 'bad_output', status: 502 });
    expect(await t.spent()).toBe(costMicro(900, 300));
  });

  it('ignores an answer with a model id we do not list', async () => {
    const bad = goodAnswer.replace('openai-gpt-6-3-astra', 'gpt-4-turbo');
    const t = setup({}, async () => answer(bad));
    expect(await t.run()).toMatchObject({ ok: false, code: 'bad_output' });
  });

  it('says so when the text contains no LLM workload', async () => {
    const t = setup({}, async () => answer(JSON.stringify({ workloads: [], unclear: 'This is a recipe.' })));
    expect(await t.run('I would like a recipe for banana bread please.')).toMatchObject({
      ok: false,
      code: 'no_workload',
    });
  });

  it('reports an error from the model and keeps the full reservation counted', async () => {
    const t = setup({}, async () => { throw new Error('503 overloaded'); });
    expect(await t.run()).toMatchObject({ ok: false, code: 'llm_error', status: 502 });
    expect(await t.spent()).toBeGreaterThan(costMicro(900, 300));
  });

  it('keeps the technical reason in the log, but not in the visitor message', async () => {
    const t = setup({}, async () => { throw new Error('400 Invalid JSON payload'); });
    const result = await t.run();
    if (result.ok) throw new Error('expected a failure');
    expect(result.message).not.toContain('Invalid JSON payload');
    expect(JSON.stringify(t.logs)).toContain('Invalid JSON payload');
  });

  it('stops waiting after the timeout', async () => {
    const hang: LlmClient = ({ signal }) =>
      new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const t = setup({ timeoutMs: 20 }, hang);
    expect(await t.run()).toMatchObject({ ok: false, code: 'timeout', status: 504 });
  });
});

describe('cost maths', () => {
  it('prices tokens in micro-dollars with no rounding drift', () => {
    expect(costMicro(1000, 500, { inputPerM: 0.3, outputPerM: 2.5 })).toBe(1550);
  });
  it('reserves more than a normal call would cost', () => {
    expect(reserveMicro(3500)).toBeGreaterThan(costMicro(1200, 600));
  });
});

describe('counter stores', () => {
  it('memory store adds, subtracts and forgets after the expiry', async () => {
    let clock = 0;
    const store = new MemoryStore(() => clock);
    expect(await store.incrBy('k', 5, 10)).toBe(5);
    expect(await store.incrBy('k', -2, 10)).toBe(3);
    clock = 11_000;
    expect(await store.incrBy('k', 1, 10)).toBe(1);
  });

  it('upstash store sends one authenticated pipeline request and reads the counter', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([{ result: 7 }, { result: 1 }])));
    const store = new UpstashStore('https://example.upstash.io/', 'secret-token', fetchMock as unknown as typeof fetch);
    expect(await store.incrBy('k', 3, 60)).toBe(7);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://example.upstash.io/pipeline');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-token');
    expect(JSON.parse(init.body as string)).toEqual([['INCRBY', 'k', '3'], ['EXPIRE', 'k', '60']]);
  });

  it('upstash store throws on an error reply, so the guard fails closed', async () => {
    const bad = vi.fn(async () => new Response('nope', { status: 500 }));
    const store = new UpstashStore('https://x.upstash.io', 't', bad as unknown as typeof fetch);
    await expect(store.incrBy('k', 1, 60)).rejects.toThrow();
  });

  it('production without Redis settings gets no store, so the AI switches off', () => {
    expect(getStore({ NODE_ENV: 'production' })).toBeNull();
    expect(getStore({ NODE_ENV: 'production', UPSTASH_REDIS_REST_URL: 'https://x', UPSTASH_REDIS_REST_TOKEN: 't' })).toBeInstanceOf(UpstashStore);
    expect(getStore({ NODE_ENV: 'development' })).toBeInstanceOf(MemoryStore);
  });
});
