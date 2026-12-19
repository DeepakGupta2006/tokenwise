import { usd } from '../format';

export interface ReportEmail {
  to: string;
  link: string;
  monthlySavings: number;
  annualSavings: number;
  priceAlerts: boolean;
}

export interface EmailConfig {
  apiKey: string;
  from: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The subject and body. The body holds only our own link and our own numbers, never text a visitor typed. */
export function buildReportEmail(mail: ReportEmail) {
  const saving = usd(mail.monthlySavings);
  const subject =
    mail.monthlySavings >= 50
      ? `Your Tokenwise report: you could save about ${saving} a month`
      : 'Your Tokenwise report';
  const alerts = mail.priceAlerts
    ? 'You asked to hear when prices change for your stack, so we will email you when that happens.'
    : 'We will only email you about this report.';
  const text = [
    'Here is your saved Tokenwise report.',
    '',
    `Estimated saving: about ${saving} a month (${usd(mail.annualSavings)} a year).`,
    `Open the report: ${mail.link}`,
    '',
    'The link is public: anyone you send it to can see your models, volumes and savings. It does not show your email address.',
    alerts,
  ].join('\n');
  const html = `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#18181b">
<h1 style="font-size:20px">Your Tokenwise report</h1>
<p style="font-size:16px">Estimated saving: <strong>about ${escapeHtml(saving)} a month</strong> (${escapeHtml(usd(mail.annualSavings))} a year).</p>
<p><a href="${escapeHtml(mail.link)}" style="display:inline-block;background:#1d4ed8;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:600">Open your report</a></p>
<p style="font-size:14px;color:#52525b">The link is public: anyone you send it to can see your models, volumes and savings. It does not show your email address.</p>
<p style="font-size:14px;color:#52525b">${escapeHtml(alerts)}</p>
</div>`;
  return { subject, text, html };
}

/** Sends one email through Resend. Throws on any problem, so the caller decides what to tell the visitor. */
export async function sendReportEmail(
  config: EmailConfig,
  mail: ReportEmail,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const { subject, text, html } = buildReportEmail(mail);
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: config.from, to: [mail.to], subject, text, html }),
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Email service answered ${response.status}`);
}

export const DEFAULT_FROM = 'Tokenwise <onboarding@resend.dev>';
