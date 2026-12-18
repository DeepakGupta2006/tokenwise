import { z } from 'zod';
import { FormLineSchema, MAX_LINES } from '../workload/schema';
import { INFERRABLE_FIELDS } from './fields';
import type { Draft } from './schema';

const DraftSchema = z.object({
  lines: z.array(FormLineSchema).min(1).max(MAX_LINES),
  inferred: z.record(z.string(), z.array(z.enum(INFERRABLE_FIELDS))),
  labels: z.record(z.string(), z.string()),
  notes: z.array(z.string()),
});

const ResponseSchema = z.union([
  z.object({ ok: z.literal(true), draft: DraftSchema }),
  z.object({ ok: z.literal(false), code: z.string(), message: z.string() }),
]);

const FALLBACK = 'We could not reach the AI helper. The form below works the same way, so you can fill it in yourself.';

export type IntakeClientResult = { ok: true; draft: Draft } | { ok: false; message: string };

/** Sends the description to our own server route. Any failure becomes a message that points to the manual form. */
export async function requestIntake(text: string): Promise<IntakeClientResult> {
  try {
    const response = await fetch('/api/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(25_000),
    });
    const parsed = ResponseSchema.safeParse(await response.json());
    if (!parsed.success) return { ok: false, message: FALLBACK };
    return parsed.data.ok ? { ok: true, draft: parsed.data.draft } : { ok: false, message: parsed.data.message };
  } catch {
    return { ok: false, message: FALLBACK };
  }
}
