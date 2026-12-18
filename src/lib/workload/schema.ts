import { z } from 'zod';
import { MODELS } from '../data/models';
import type { Quality, TaskType, WorkloadLine } from '../engine/types';

export const TASKS = ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'] as const;
export const QUALITIES = ['frontier', 'good_enough', 'cheapest'] as const;

/** Most lines one report can hold. Keeps the page and the saved data small. */
export const MAX_LINES = 10;
export const MAX_REQUESTS = 10_000_000_000;
export const MAX_TOKENS = 2_000_000;

/**
 * What the form holds for one line. Numbers are kept as the text the person typed,
 * so they can clear a field or type "50,000" without the form fighting them.
 */
export interface FormLine {
  id: string;
  modelId: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  task: TaskType;
  quality: Quality;
  cachedPct: string; // 0 to 100
  batchPct: string; // 0 to 100
}

export type FieldName = 'modelId' | 'requests' | 'inputTokens' | 'outputTokens' | 'cachedPct' | 'batchPct';
export type LineErrors = Partial<Record<FieldName, string>>;
export type ParsedLine = { ok: true; line: WorkloadLine } | { ok: false; errors: LineErrors };

const KNOWN_MODEL_IDS = new Set(MODELS.map((m) => m.id));

const count = (max: number) =>
  z
    .number({ error: 'Enter a number' })
    .int({ error: 'Use a whole number' })
    .min(0, { error: 'Must be 0 or more' })
    .max(max, { error: `Must be ${max.toLocaleString('en-US')} or less` });

const percent = z
  .number({ error: 'Enter a number' })
  .min(0, { error: 'Enter a percentage from 0 to 100' })
  .max(100, { error: 'Enter a percentage from 0 to 100' });

const modelId = z.string().refine((id) => KNOWN_MODEL_IDS.has(id), { error: 'Choose a model from the list' });

/** Turn what was typed into a number. Empty or text becomes NaN, which the schemas reject. */
function toNumber(text: string): number {
  const cleaned = text.replace(/[,\s]/g, '');
  return cleaned === '' ? Number.NaN : Number(cleaned);
}

/** Check one form line. Returns the engine's input, or a message per bad field. */
export function parseLine(form: FormLine): ParsedLine {
  const errors: LineErrors = {};

  const model = modelId.safeParse(form.modelId);
  if (!model.success) errors.modelId = model.error.issues[0].message;

  const requests = count(MAX_REQUESTS).safeParse(toNumber(form.requests));
  if (!requests.success) errors.requests = requests.error.issues[0].message;

  const input = count(MAX_TOKENS).safeParse(toNumber(form.inputTokens));
  if (!input.success) errors.inputTokens = input.error.issues[0].message;

  const output = count(MAX_TOKENS).safeParse(toNumber(form.outputTokens));
  if (!output.success) errors.outputTokens = output.error.issues[0].message;

  const cached = percent.safeParse(toNumber(form.cachedPct));
  if (!cached.success) errors.cachedPct = cached.error.issues[0].message;

  const batch = percent.safeParse(toNumber(form.batchPct));
  if (!batch.success) errors.batchPct = batch.error.issues[0].message;

  if (!model.success || !requests.success || !input.success || !output.success || !cached.success || !batch.success) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    line: {
      modelId: model.data,
      requestsPerMonth: requests.data,
      inputTokens: input.data,
      outputTokens: output.data,
      task: form.task,
      quality: form.quality,
      cachedPrefixShare: cached.data / 100,
      batchableShare: batch.data / 100,
    },
  };
}

// ---- What we save in the browser ----

export const FormLineSchema = z.object({
  id: z.string().min(1).max(40),
  modelId: z.string().max(80),
  requests: z.string().max(30),
  inputTokens: z.string().max(30),
  outputTokens: z.string().max(30),
  task: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  cachedPct: z.string().max(30),
  batchPct: z.string().max(30),
});

export const StoredWorkloadSchema = z.object({
  version: z.literal(1),
  lines: z.array(FormLineSchema).min(1).max(MAX_LINES),
});

export function serializeWorkload(lines: FormLine[]): string {
  return JSON.stringify({ version: 1, lines });
}

/**
 * Read saved text back into form lines. Anything wrong (not JSON, wrong shape, wrong
 * version, a model we no longer list, repeated ids) returns null so the caller starts fresh.
 */
export function parseStoredWorkload(raw: string | null): FormLine[] | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = StoredWorkloadSchema.safeParse(data);
  if (!parsed.success) return null;

  const lines = parsed.data.lines;
  if (!lines.every((l) => KNOWN_MODEL_IDS.has(l.modelId))) return null;
  if (new Set(lines.map((l) => l.id)).size !== lines.length) return null;
  return lines;
}
