import { createHash } from 'node:crypto';

export const NO_STORE = { 'Cache-Control': 'no-store' };

/** The visitor's address as Vercel reports it, stored only as a short one-way hash. */
export function ipHashOf(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'local';
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export function refuse(status: number, message: string, code = 'bad_request') {
  return Response.json({ ok: false, code, message }, { status, headers: NO_STORE });
}

/**
 * Reads a small JSON body. Returns a Response to send back when the request must be refused:
 * another website, a body that is too large, or text that is not JSON.
 */
export async function readJson(request: Request, maxBytes: number): Promise<{ body: unknown } | { response: Response }> {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return { response: refuse(403, 'Not allowed.') };
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > maxBytes) return { response: refuse(413, 'That request is too large.') };
  try {
    const raw = await request.text();
    if (raw.length > maxBytes) return { response: refuse(413, 'That request is too large.') };
    return { body: JSON.parse(raw) };
  } catch {
    return { response: refuse(400, 'We could not read that request.') };
  }
}

/** Where public links point. Set NEXT_PUBLIC_SITE_URL on Vercel; the request's own origin is the fallback. */
export function siteUrlFor(request: Request, env: Record<string, string | undefined> = process.env): string {
  const configured = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/$/, '');
  return new URL(request.url).origin;
}
