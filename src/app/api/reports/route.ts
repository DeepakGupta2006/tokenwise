import { getDb } from '@/lib/db/rest';
import { NO_STORE, ipHashOf, readJson, refuse, siteUrlFor } from '@/lib/http';
import { getStore } from '@/lib/intake/store';
import { newReportId } from '@/lib/reports/id';
import { saveReport } from '@/lib/reports/service';


export async function POST(request: Request) {
  const read = await readJson(request, 16_384);
  if ('response' in read) return read.response;

  const result = await saveReport(read.body, ipHashOf(request), {
    db: getDb(),
    store: getStore(),
    newId: newReportId,
    now: () => new Date(),
  });
  if (!result.ok) return refuse(result.status, result.message, result.code);
  return Response.json({ ok: true, id: result.id, url: `${siteUrlFor(request)}/r/${result.id}` }, { headers: NO_STORE });
}
