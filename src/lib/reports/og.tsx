import { ImageResponse } from 'next/og';
import { getDb } from '../db/rest';
import { usd } from '../format';
import { loadPublicReport } from './service';

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = 'An LLM cost report from Tokenwise';

/** The picture that shows in link previews. It carries the savings figure, which is the point of sharing. */
export async function reportImage(id: string) {
  const report = await loadPublicReport(id, getDb());
  const saving = report && report.monthlySavings >= 0.005 ? usd(report.monthlySavings) : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: '#09090b',
          color: '#fafafa',
        }}
      >
        <div style={{ display: 'flex', fontSize: 40, fontWeight: 700, color: '#93c5fd' }}>Tokenwise</div>
        {report ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 36, color: '#d4d4d8' }}>
              {saving ? 'This team could save about' : 'This LLM setup is already efficient'}
            </div>
            {saving && (
              <div style={{ display: 'flex', fontSize: 168, fontWeight: 800, lineHeight: 1.05 }}>{saving}</div>
            )}
            {saving && <div style={{ display: 'flex', fontSize: 44, color: '#d4d4d8' }}>a month on their LLM API bill</div>}
            <div style={{ display: 'flex', marginTop: 28, fontSize: 32, color: '#a1a1aa' }}>
              {`${usd(report.currentMonthly)} today, ${usd(report.optimizedMonthly)} after the changes, ${usd(report.annualSavings)} a year`}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 800 }}>Find out how much you could save on your LLM API bill</div>
        )}
        <div style={{ display: 'flex', fontSize: 30, color: '#a1a1aa' }}>Free LLM cost optimizer. Check yours in a minute.</div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
