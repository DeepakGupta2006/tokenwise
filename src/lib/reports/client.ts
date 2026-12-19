import { z } from 'zod';
import type { FormLine } from '../workload/schema';

const FALLBACK = 'We could not reach the server. Your results above are still here, so please try again.';

const CreateReply = z.union([
  z.object({ ok: z.literal(true), id: z.string(), url: z.string() }),
  z.object({ ok: z.literal(false), message: z.string() }),
]);
const LeadReply = z.union([
  z.object({ ok: z.literal(true), emailed: z.boolean() }),
  z.object({ ok: z.literal(false), message: z.string() }),
]);

async function post(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.json();
}

export async function createReportRequest(
  lines: FormLine[],
): Promise<{ ok: true; id: string; url: string } | { ok: false; message: string }> {
  try {
    const parsed = CreateReply.safeParse(await post('/api/reports', { lines }));
    return parsed.success ? parsed.data : { ok: false, message: FALLBACK };
  } catch {
    return { ok: false, message: FALLBACK };
  }
}

export interface LeadPayload {
  reportId: string;
  email: string;
  company: string;
  role: string;
  spendBand: string;
  wantsCall: boolean;
  priceAlerts: boolean;
  website: string;
}

export async function saveLeadRequest(
  payload: LeadPayload,
): Promise<{ ok: true; emailed: boolean } | { ok: false; message: string }> {
  try {
    const parsed = LeadReply.safeParse(await post('/api/leads', payload));
    return parsed.success ? parsed.data : { ok: false, message: FALLBACK };
  } catch {
    return { ok: false, message: FALLBACK };
  }
}
