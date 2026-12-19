import { getDb } from '@/lib/db/rest';
import { DEFAULT_FROM } from '@/lib/email/resend';
import { NO_STORE, ipHashOf, readJson, refuse, siteUrlFor } from '@/lib/http';
import { getStore } from '@/lib/intake/store';
import { saveLead } from '@/lib/leads/service';

export async function POST(request: Request) {
  const read = await readJson(request, 4096);
  if ('response' in read) return read.response;

  const apiKey = process.env.RESEND_API_KEY;
  const result = await saveLead(read.body, ipHashOf(request), {
    db: getDb(),
    store: getStore(),
    email: apiKey ? { apiKey, from: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM } : null,
    siteUrl: siteUrlFor(request),
    now: () => new Date(),
  });
  if (!result.ok) return refuse(result.status, result.message, result.code);
  return Response.json({ ok: true, emailed: result.emailed }, { headers: NO_STORE });
}
