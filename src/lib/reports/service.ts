import { z } from 'zod';
import type { Db } from '../db/rest';
import { DAY, HOUR, saveLimits, dayKey, hit, hourKey, type SaveLimits } from '../abuse/rate';
import type { Store } from '../intake/store';
import { FormLineSchema, MAX_LINES } from '../workload/schema';
import { buildReport, REPORT_COLUMNS, toPublicReport, type PublicReport } from './report';
import { isReportId } from './id';

const BodySchema = z.object({ lines: z.array(FormLineSchema).min(1).max(MAX_LINES) }).strict();

export type SaveReportResult =
  | { ok: true; id: string }
  | { ok: false; status: number; code: string; message: string };

export interface ReportDeps {
  db: Db | null;
  store: Store | null;
  newId: () => string;
  now: () => Date;
  limits?: SaveLimits;
}

const fail = (status: number, code: string, message: string): SaveReportResult => ({ ok: false, status, code, message });

export async function saveReport(body: unknown, ipHash: string, deps: ReportDeps): Promise<SaveReportResult> {
  const limits = deps.limits ?? saveLimits();
  if (!deps.db || !deps.store) {
    return fail(503, 'saving_off', 'Saving reports is switched off right now. Your results above still work.');
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return fail(400, 'bad_request', 'We could not read that request.');

  const now = deps.now();
  const checks = [
    hit(deps.store, `report:ip:${ipHash}:h${hourKey(now)}`, limits.reportsPerIpPerHour, 2 * HOUR),
    hit(deps.store, `report:ip:${ipHash}:d${dayKey(now)}`, limits.reportsPerIpPerDay, DAY),
    hit(deps.store, `report:all:d${dayKey(now)}`, limits.reportsPerDay, DAY),
  ];
  for (const check of checks) {
    const result = await check;
    if (!result.ok) {
      return result.reason === 'store_error'
        ? fail(503, 'saving_off', 'Saving reports is switched off right now. Your results above still work.')
        : fail(429, 'rate_limited', 'You have saved a lot of reports. Please try again in an hour.');
    }
  }

  const id = deps.newId();
  const built = buildReport(parsed.data.lines, id);
  if (!built.ok) return fail(422, 'invalid_lines', built.message);

  try {
    await deps.db.insert('reports', built.row as unknown as Record<string, unknown>);
  } catch (error) {
    console.error('save report failed', error instanceof Error ? error.message : 'unknown');
    return fail(502, 'db_error', 'We could not save your report. Please try again in a moment.');
  }
  return { ok: true, id };
}

/** Reads one report for the public page. Returns null for a bad id, an unknown id or any database problem. */
export async function loadPublicReport(id: string, db: Db | null): Promise<PublicReport | null> {
  if (!db || !isReportId(id)) return null;
  try {
    return toPublicReport(await db.selectOne('reports', 'id', id, REPORT_COLUMNS));
  } catch (error) {
    console.error('load report failed', error instanceof Error ? error.message : 'unknown');
    return null;
  }
}
