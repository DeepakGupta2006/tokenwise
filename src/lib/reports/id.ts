import { customAlphabet } from 'nanoid';

// Lowercase letters and digits only, without look-alikes (0/o, 1/l/i). 31^10 is about 8e14 possibilities.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newReportId = customAlphabet(ALPHABET, 10);

/** True only for ids we could have made. Checked before any database call. */
export const isReportId = (value: unknown): value is string =>
  typeof value === 'string' && /^[abcdefghjkmnpqrstuvwxyz23456789]{10}$/.test(value);
