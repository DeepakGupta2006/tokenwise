import { createHash } from 'node:crypto';
import { nanoid } from 'nanoid';
import { createGeminiClient } from '@/lib/intake/gemini';
import { MAX_BODY_BYTES } from '@/lib/intake/limits';
import { runIntake } from '@/lib/intake/run';
import { getStore } from '@/lib/intake/store';

export const maxDuration = 30;

const NO_STORE = { 'Cache-Control': 'no-store' };

function refuse(status: number, message: string) {
  return Response.json({ ok: false, code: 'bad_request', message }, { status, headers: NO_STORE });
}

/** The visitor's address as Vercel reports it, stored only as a short one-way hash. */
function ipHash(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'local';
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export async function POST(request: Request) {
  // Browsers tell us when a request comes from another website. We only serve our own page.
  if (request.headers.get('sec-fetch-site') === 'cross-site') return refuse(403, 'Not allowed.');

  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return refuse(413, 'That request is too large.');

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return refuse(413, 'That request is too large.');
    body = JSON.parse(raw);
  } catch {
    return refuse(400, 'We could not read that request.');
  }
  const text = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;

  const apiKey = process.env.GEMINI_API_KEY;
  const result = await runIntake(text, ipHash(request), {
    llm: apiKey ? createGeminiClient(apiKey) : null,
    store: getStore(),
    enabled: Boolean(apiKey) && process.env.INTAKE_ENABLED !== 'false',
    newId: () => nanoid(8),
  });

  if (result.ok) return Response.json({ ok: true, draft: result.draft }, { headers: NO_STORE });
  const showDetail = process.env.NODE_ENV !== 'production' && result.detail; // never shown to real visitors
  return Response.json(
    { ok: false, code: result.code, message: result.message, ...(showDetail ? { detail: result.detail } : {}) },
    { status: result.status, headers: NO_STORE },
  );
}
