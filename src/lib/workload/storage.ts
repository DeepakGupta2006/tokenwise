import { parseStoredWorkload, serializeWorkload, type FormLine } from './schema';

export const STORAGE_KEY = 'tokenwise.workload.v1';

/** Saved lines from this browser, or null if there are none or they are unreadable. */
export function loadLines(): FormLine[] | null {
  try {
    return parseStoredWorkload(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null; // storage blocked (private mode, strict settings)
  }
}

export function saveLines(lines: FormLine[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeWorkload(lines));
  } catch {
    // Saving is a convenience. If it fails, the page still works.
  }
}

export function clearLines(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
