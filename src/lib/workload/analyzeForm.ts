import { analyze } from '../engine';
import type { AnalysisResult, WorkloadLine } from '../engine/types';
import { parseLine, type FormLine, type LineErrors } from './schema';

export interface FormAnalysis {
  /** One entry per form line, in order. Empty object means the line is valid. */
  errors: LineErrors[];
  /** Null until every line is valid. */
  result: AnalysisResult | null;
}

/** Check every line and, only if all are valid, run the cost engine on them. */
export function analyzeForm(lines: FormLine[]): FormAnalysis {
  const errors: LineErrors[] = [];
  const valid: WorkloadLine[] = [];
  for (const form of lines) {
    const parsed = parseLine(form);
    if (parsed.ok) {
      errors.push({});
      valid.push(parsed.line);
    } else {
      errors.push(parsed.errors);
    }
  }
  const allValid = valid.length === lines.length && lines.length > 0;
  return { errors, result: allValid ? analyze(valid) : null };
}
