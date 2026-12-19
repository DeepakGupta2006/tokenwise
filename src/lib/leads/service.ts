import { createHash } from 'node:crypto';
import type { Db } from '../db/rest';
import { DAY, HOUR, saveLimits, dayKey, hit, hourKey, type SaveLimits } from '../abuse/rate';
import { sendReportEmail, type EmailConfig } from '../email/resend';
import type { Store } from '../intake/store';
import { toPublicReport, REPORT_COLUMNS } from '../reports/report';
import { LeadSchema } from './schema';

export type SaveLeadResult =
  | { ok: true; emailed: boolean }
  | { ok: false; status: number; code: string; message: string };

export interface LeadDeps {
  db: Db | null;
  store: Store | null;
  email: EmailConfig | null;
  siteUrl: string;
  now: () => Date;
  send?: typeof sendReportEmail;
  limits?: SaveLimits;
}

const fail = (status: number, code: string, message: string): SaveLeadResult => ({ ok: false, status, code, message });
const OFF = 'Saving is switched off right now. Your results above still work.';

export const emailHash = (email: string) => createHash('sha256').update(email).digest('hex').slice(0, 16);

export async function saveLead(body: unknown, ipHash: string, deps: LeadDeps): Promise<SaveLeadResult> {
  const limits = deps.limits ?? saveLimits();
  if (!deps.db || !deps.store) return fail(503, 'saving_off', OFF);

  const parsed = LeadSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    // Only our own validation messages are shown. They never echo what was typed.
    const known = ['email', 'company'].includes(String(first.path[0]));
    return fail(400, 'bad_request', known ? first.message : 'We could not read that request.');
  }
  const lead = parsed.data;

  // A bot filled in the hidden field. Pretend it worked, so it learns nothing, and store nothing.
  if (lead.website.trim() !== '') return { ok: true, emailed: false };

  const now = deps.now();
  const checks = [
    hit(deps.store, `lead:ip:${ipHash}:h${hourKey(now)}`, limits.leadsPerIpPerHour, 2 * HOUR),
    hit(deps.store, `lead:ip:${ipHash}:d${dayKey(now)}`, limits.leadsPerIpPerDay, DAY),
    hit(deps.store, `lead:email:${emailHash(lead.email)}:d${dayKey(now)}`, limits.leadsPerEmailPerDay, DAY),
  ];
  for (const check of checks) {
    const result = await check;
    if (!result.ok) {
      return result.reason === 'store_error'
        ? fail(503, 'saving_off', OFF)
        : fail(429, 'rate_limited', 'Too many tries from here. Please try again later.');
    }
  }

  // The report must exist, and we need its numbers for the email.
  let report;
  try {
    report = toPublicReport(await deps.db.selectOne('reports', 'id', lead.reportId, REPORT_COLUMNS));
  } catch (error) {
    console.error('lead report lookup failed', error instanceof Error ? error.message : 'unknown');
    return fail(502, 'db_error', 'We could not save that. Please try again in a moment.');
  }
  if (!report) return fail(404, 'no_report', 'We could not find that report. Save it again and retry.');

  // Decide about the email first, so the stored row says what really happened.
  let emailed = false;
  if (deps.email) {
    const cap = await hit(deps.store, `email:all:d${dayKey(now)}`, limits.emailsPerDay, DAY);
    if (cap.ok) {
      try {
        await (deps.send ?? sendReportEmail)(deps.email, {
          to: lead.email,
          link: `${deps.siteUrl.replace(/\/$/, '')}/r/${report.id}`,
          monthlySavings: report.monthlySavings,
          annualSavings: report.annualSavings,
          priceAlerts: lead.priceAlerts,
        });
        emailed = true;
      } catch (error) {
        console.error('email failed', error instanceof Error ? error.message : 'unknown');
      }
    }
  }

  try {
    await deps.db.insert('leads', {
      report_id: report.id,
      email: lead.email,
      company: lead.company ?? null,
      role: lead.role ?? null,
      spend_band: lead.spendBand ?? null,
      wants_call: lead.wantsCall,
      price_alerts: lead.priceAlerts,
      ip_hash: ipHash,
      emailed,
    });
  } catch (error) {
    console.error('save lead failed', error instanceof Error ? error.message : 'unknown');
    return fail(502, 'db_error', 'We could not save that. Please try again in a moment.');
  }
  return { ok: true, emailed };
}
