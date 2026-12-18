import { costMicro, reserveMicro } from './cost';
import { reserve, settle, type GuardFailure } from './guard';
import type { LlmClient } from './gemini';
import { LLM_TIMEOUT_MS, MAX_INPUT_CHARS, MIN_INPUT_CHARS, defaultLimits, type Limits } from './limits';
import { buildUserContent, renderSystemPrompt, sanitizeInput } from './prompt';
import { parseModelOutput, toDraft, type Draft } from './schema';
import type { Store } from './store';

export type IntakeErrorCode =
  | 'bad_request'
  | 'too_short'
  | 'too_long'
  | 'disabled'
  | 'rate_limited'
  | 'daily_cap'
  | 'timeout'
  | 'llm_error'
  | 'bad_output'
  | 'no_workload';

export type IntakeResult =
  | { ok: true; draft: Draft }
  /** `detail` is the technical reason. It goes to the server log, and to the browser only in local development. */
  | { ok: false; code: IntakeErrorCode; message: string; status: number; detail?: string };

const FORM_HINT = 'The form below works the same way, so you can fill it in yourself.';

/** What the visitor sees for each failure. Every one of them ends with the manual form as the way forward. */
const FAILURES: Record<IntakeErrorCode, { status: number; message: string }> = {
  bad_request: { status: 400, message: `We could not read that request. ${FORM_HINT}` },
  too_short: { status: 400, message: `Write a sentence or two about how you use LLMs. ${FORM_HINT}` },
  too_long: {
    status: 400,
    message: `That is longer than ${MAX_INPUT_CHARS.toLocaleString('en-US')} characters. Shorten it to the main points. ${FORM_HINT}`,
  },
  disabled: { status: 503, message: `The AI helper is switched off right now. ${FORM_HINT}` },
  rate_limited: {
    status: 429,
    message: `You have used the AI helper several times in a short while. Try again in about 10 minutes. ${FORM_HINT}`,
  },
  daily_cap: {
    status: 503,
    message: `The AI helper has used up its budget for today and is paused until tomorrow (UTC). ${FORM_HINT}`,
  },
  timeout: { status: 504, message: `The AI helper took too long, so we stopped waiting. ${FORM_HINT}` },
  llm_error: { status: 502, message: `The AI helper had a problem. ${FORM_HINT}` },
  bad_output: {
    status: 502,
    message: `The AI's answer did not pass our checks, so we ignored it. ${FORM_HINT}`,
  },
  no_workload: {
    status: 422,
    message: `We could not find an LLM workload in that. Say which model you use, roughly how many requests a month and what it does. ${FORM_HINT}`,
  },
};

function fail(code: IntakeErrorCode, detail?: string): IntakeResult {
  return { ok: false, code, ...FAILURES[code], ...(detail ? { detail } : {}) };
}

function guardFailureCode(reason: GuardFailure): IntakeErrorCode {
  if (reason === 'ip_rate' || reason === 'ip_daily') return 'rate_limited';
  if (reason === 'daily_cap' || reason === 'global_calls') return 'daily_cap';
  return 'disabled'; // store_error: the counters are down, so we refuse (fail closed)
}

export interface IntakeDeps {
  llm: LlmClient | null;
  store: Store | null;
  enabled: boolean;
  newId: () => string;
  now?: () => Date;
  limits?: Limits;
  timeoutMs?: number;
  /** Receives one line of JSON per request: outcome and cost, never the visitor's text. */
  log?: (entry: Record<string, unknown>) => void;
}

/**
 * The whole AI intake, as one function: check the text, check the budget, ask the model,
 * check its answer, and hand back a draft for the person to review. Every way it can go
 * wrong ends in a plain message that points to the manual form.
 */
export async function runIntake(rawText: unknown, ipHash: string, deps: IntakeDeps): Promise<IntakeResult> {
  const started = Date.now();
  const log = deps.log ?? ((entry) => console.info(JSON.stringify({ event: 'intake', ...entry })));
  const done = (result: IntakeResult, costMicroSpent = 0): IntakeResult => {
    log({
      ok: result.ok,
      code: result.ok ? 'ok' : result.code,
      costMicro: costMicroSpent,
      ms: Date.now() - started,
      ...(!result.ok && result.detail ? { detail: result.detail } : {}),
    });
    return result;
  };

  if (typeof rawText !== 'string') return done(fail('bad_request'));
  const text = sanitizeInput(rawText);
  if (text.length < MIN_INPUT_CHARS) return done(fail('too_short'));
  if (text.length > MAX_INPUT_CHARS) return done(fail('too_long'));

  const { llm, store } = deps;
  if (!deps.enabled || !llm || !store) return done(fail('disabled'));

  const system = renderSystemPrompt();
  const user = buildUserContent(text);
  const reservedMicro = reserveMicro(system.length + user.length);

  const guard = await reserve({
    store,
    ipHash,
    now: (deps.now ?? (() => new Date()))(),
    reserveMicro: reservedMicro,
    limits: deps.limits ?? defaultLimits(),
  });
  if (!guard.ok) return done(fail(guardFailureCode(guard.reason)));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? LLM_TIMEOUT_MS);
  let answer: Awaited<ReturnType<LlmClient>>;
  try {
    answer = await llm({ system, user, signal: controller.signal });
  } catch (error) {
    // We cannot know what was billed, so the full reservation stays counted.
    const timedOut = controller.signal.aborted || /time(d)? ?out|abort/i.test(String(error));
    return done(fail(timedOut ? 'timeout' : 'llm_error', String(error).slice(0, 400)), reservedMicro);
  } finally {
    clearTimeout(timer);
  }

  const actualMicro =
    answer.inputTokens !== null && answer.outputTokens !== null
      ? costMicro(answer.inputTokens, answer.outputTokens)
      : reservedMicro;
  await settle({ store, spendKey: guard.spendKey, reservedMicro, actualMicro });

  const parsed = parseModelOutput(answer.text);
  if (!parsed.ok) return done(fail('bad_output', parsed.reason), actualMicro);
  if (parsed.output.workloads.length === 0) return done(fail('no_workload'), actualMicro);

  return done({ ok: true, draft: toDraft(parsed.output, text, deps.newId) }, actualMicro);
}
