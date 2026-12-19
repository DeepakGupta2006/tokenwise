import type { AnalysisResult, WorkloadLine } from '../engine/types';
import { analyzeForm } from '../workload/analyzeForm';
import { parseLine, type FormLine } from '../workload/schema';

/** A row of the `reports` table. It never holds an email or a company name. */
export interface ReportRow {
  id: string;
  inputs: WorkloadLine[];
  result: AnalysisResult;
  current_monthly: number;
  optimized_monthly: number;
  monthly_savings: number;
  annual_savings: number;
}

export type BuiltReport = { ok: true; row: ReportRow } | { ok: false; message: string };

/**
 * Runs the cost engine on the server, from the raw form lines. The numbers the visitor's browser
 * calculated are never trusted or even sent: a visitor cannot make a report that shows savings the engine did not find.
 */
export function buildReport(lines: FormLine[], id: string): BuiltReport {
  const analysis = analyzeForm(lines);
  if (!analysis.result) return { ok: false, message: 'Fix the fields marked in red first, then save your report.' };
  const { totals } = analysis.result;
  if (totals.currentMonthly <= 0) {
    return { ok: false, message: 'This workload costs $0 a month, so there is nothing to save yet.' };
  }
  const inputs = lines.map((l) => {
    const parsed = parseLine(l);
    if (!parsed.ok) throw new Error('unreachable: lines were just validated');
    return parsed.line;
  });
  return {
    ok: true,
    row: {
      id,
      inputs,
      result: analysis.result,
      current_monthly: totals.currentMonthly,
      optimized_monthly: totals.optimizedMonthly,
      monthly_savings: totals.monthlySavings,
      annual_savings: totals.annualSavings,
    },
  };
}

const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The public view of a stored row. Only these fields ever reach a visitor, whatever else the table holds. */
export interface PublicReport {
  id: string;
  createdAt: string;
  inputs: WorkloadLine[];
  result: AnalysisResult;
  monthlySavings: number;
  annualSavings: number;
  currentMonthly: number;
  optimizedMonthly: number;
}

export function toPublicReport(row: unknown): PublicReport | null {
  if (typeof row !== 'object' || row === null) return null;
  const r = row as Record<string, unknown>;
  const result = r.result as AnalysisResult | undefined;
  if (
    typeof r.id !== 'string' ||
    !Array.isArray(r.inputs) ||
    !result ||
    !Array.isArray(result.lines) ||
    !result.totals ||
    !isNumber(result.totals.monthlySavings) ||
    !isNumber(result.totals.annualSavings) ||
    !isNumber(result.totals.currentMonthly) ||
    !isNumber(result.totals.optimizedMonthly)
  ) {
    return null;
  }
  return {
    id: r.id,
    createdAt: typeof r.created_at === 'string' ? r.created_at : '',
    inputs: r.inputs as WorkloadLine[],
    result,
    monthlySavings: result.totals.monthlySavings,
    annualSavings: result.totals.annualSavings,
    currentMonthly: result.totals.currentMonthly,
    optimizedMonthly: result.totals.optimizedMonthly,
  };
}

export const REPORT_COLUMNS = 'id,created_at,inputs,result';
