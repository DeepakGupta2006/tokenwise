import { z } from 'zod';
import { isReportId } from '../reports/id';

export const ROLES = ['engineer', 'founder', 'eng_lead', 'finance', 'other'] as const;
export const SPEND_BANDS = ['under_1k', '1k_10k', '10k_50k', 'over_50k'] as const;

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  engineer: 'Engineer or developer',
  founder: 'Founder',
  eng_lead: 'Engineering lead',
  finance: 'Finance or operations',
  other: 'Something else',
};
export const SPEND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: 'Under $1,000 a month',
  '1k_10k': '$1,000 to $10,000 a month',
  '10k_50k': '$10,000 to $50,000 a month',
  over_50k: 'Over $50,000 a month',
};

/** An empty optional field arrives as "". Treat it as not given. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());

export const LeadSchema = z
  .object({
    reportId: z.string().refine(isReportId, { error: 'Unknown report' }),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, { error: 'That email is too long' })
      .pipe(z.email({ error: 'Enter a valid email address' })),
    company: optional(z.string().trim().max(80, { error: 'Keep the company name under 80 characters' })),
    role: optional(z.enum(ROLES)),
    spendBand: optional(z.enum(SPEND_BANDS)),
    wantsCall: z.boolean().default(false),
    priceAlerts: z.boolean().default(false),
    /** A hidden field that people never see. Bots fill in every field, so a value here means a bot. */
    website: z.string().max(200).default(''),
  })
  .strict();

export type LeadInput = z.infer<typeof LeadSchema>;
