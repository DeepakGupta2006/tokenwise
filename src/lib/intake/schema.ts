import { z } from "zod";
import { MODELS } from "../data/models";
import {
  MAX_LINES,
  MAX_REQUESTS,
  MAX_TOKENS,
  QUALITIES,
  TASKS,
  type FormLine,
} from "../workload/schema";

import { INFERRABLE_FIELDS, type InferrableField } from "./fields";

export { INFERRABLE_FIELDS };
export type { InferrableField };

const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

const wholeNumber = (max: number) =>
  z.number().int().min(0).max(max).nullable();

export const IntakeWorkloadSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .describe("The job in six words or fewer"),
    modelId: z
      .enum(MODEL_IDS)
      .nullable()
      .describe("An id from the MODELS list, or null"),
    task: z.enum(TASKS),
    quality: z.enum(QUALITIES),
    requests: wholeNumber(MAX_REQUESTS).describe(
      "API calls per month, or null if unknown",
    ),
    inputTokens: wholeNumber(MAX_TOKENS).describe("Input tokens per request"),
    outputTokens: wholeNumber(MAX_TOKENS).describe("Output tokens per request"),
    cachedPct: z
      .number()
      .min(0)
      .max(100)
      .describe("Percent of input that repeats every request"),
    batchPct: z
      .number()
      .min(0)
      .max(100)
      .describe("Percent of requests that can wait up to 24 hours"),
    inferred: z.array(z.enum(INFERRABLE_FIELDS)).max(INFERRABLE_FIELDS.length),
    note: z.string().trim().max(240).nullable(),
  })
  .strict();

export const IntakeOutputSchema = z
  .object({
    workloads: z.array(IntakeWorkloadSchema).max(MAX_LINES),
    unclear: z.string().trim().max(300).nullable(),
  })
  .strict();

export type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

/**
 * The schema we send to Gemini. It is deliberately SIMPLE. Gemini refused the richer version made by
 * z.toJSONSchema (number bounds, array limits, a 20-item model enum) with "too many states for serving".
 * So the model only gets shapes and short enums, and IntakeOutputSchema above enforces every limit in code.
 */
const nullable = (type: "integer" | "number") => ({ type: [type, "null"] });

export const INTAKE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    workloads: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: {
            type: "string",
            description: "The job in six words or fewer",
          },
          modelId: {
            type: ["string", "null"],
            description: "An id from the MODELS list, or null",
          },
          task: { type: "string", enum: [...TASKS] },
          quality: { type: "string", enum: [...QUALITIES] },
          requests: {
            ...nullable("integer"),
            description: "API calls per month, or null if unknown",
          },
          inputTokens: {
            ...nullable("integer"),
            description: "Input tokens per request",
          },
          outputTokens: {
            ...nullable("integer"),
            description: "Output tokens per request",
          },
          cachedPct: {
            type: "number",
            description:
              "Percent of input that repeats every request, 0 to 100",
          },
          batchPct: {
            type: "number",
            description:
              "Percent of requests that can wait up to 24 hours, 0 to 100",
          },
          inferred: {
            type: "array",
            items: { type: "string", enum: [...INFERRABLE_FIELDS] },
          },
          note: { type: ["string", "null"] },
        },
        required: [
          "label",
          "modelId",
          "task",
          "quality",
          "requests",
          "inputTokens",
          "outputTokens",
          "cachedPct",
          "batchPct",
          "inferred",
          "note",
        ],
      },
    },
    unclear: { type: ["string", "null"] },
  },
  required: ["workloads", "unclear"],
};

// ---------- Checking the model's answer ----------

export type ParsedOutput =
  { ok: true; output: IntakeOutput } | { ok: false; reason: string };

/** Models sometimes wrap JSON in a code fence even when told not to. Remove one if it is there. */
function stripFence(text: string): string {
  const match = text.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1] : text.trim();
}

/** Turn the model's raw text into checked data, or say why it cannot be trusted. */
export function parseModelOutput(text: string): ParsedOutput {
  let data: unknown;
  try {
    data = JSON.parse(stripFence(text));
  } catch {
    return { ok: false, reason: "not JSON" };
  }
  const parsed = IntakeOutputSchema.safeParse(data);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      reason: `${first.path.join(".") || "root"}: ${first.message}`,
    };
  }
  return { ok: true, output: parsed.data };
}

// ---------- Checking that "stated" numbers really came from the text ----------

const MULTIPLIERS: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  million: 1e6,
  b: 1e9,
  billion: 1e9,
};

/** Every number in the text, with k / m / b / thousand / million suffixes applied. */
export function numbersInText(text: string): number[] {
  const found: number[] = [];
  const pattern =
    /(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|k|m|b)?\b/gi;
  for (const match of text.matchAll(pattern)) {
    const base = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(base)) continue;
    found.push(base * (match[2] ? MULTIPLIERS[match[2].toLowerCase()] : 1));
  }
  return found;
}

/** Ways a figure in the text can honestly turn into a monthly or per-request figure. */
const PERIOD_FACTORS = [1, 4.35, 7, 12, 22, 30, 31, 52, 365];

/**
 * True if `value` is a number from the text, or a number from the text multiplied by a
 * period (30 for "nightly", 4.35 for "weekly" ...). Used to catch the model claiming it
 * read a figure it actually made up. The check errs toward "not traceable", which only
 * means the field is shown as guessed and the person looks at it.
 */
export function isTraceable(value: number, text: string): boolean {
  if (value === 0) return true;
  return numbersInText(text).some((n) =>
    PERIOD_FACTORS.some(
      (factor) =>
        (factor === 1 || n >= 10) &&
        Math.abs(value - n * factor) <= 0.03 * value,
    ),
  );
}

export interface Draft {
  lines: FormLine[];
  /** For each line id, the fields the person should double check. */
  inferred: Record<string, InferrableField[]>;
  labels: Record<string, string>;
  notes: string[];
}

const asText = (n: number | null) => (n === null ? "" : String(n));

/**
 * Turn the checked model output into editable form lines. Anything the model called "read from
 * the text" that cannot be traced back to the text is switched to "guessed". Missing values
 * stay empty so the person has to fill them in.
 */
export function toDraft(
  output: IntakeOutput,
  userText: string,
  newId: () => string,
): Draft {
  const draft: Draft = { lines: [], inferred: {}, labels: {}, notes: [] };
  const mentionsPercent = /\d\s*%|percent/i.test(userText);

  for (const w of output.workloads) {
    const id = newId();
    const guessed = new Set<InferrableField>(w.inferred);

    for (const field of ["requests", "inputTokens", "outputTokens"] as const) {
      const value = w[field];
      if (value !== null && !isTraceable(value, userText)) guessed.add(field);
    }
    if (!mentionsPercent) {
      guessed.add("cachedPct");
      guessed.add("batchPct");
    }

    draft.lines.push({
      id,
      modelId: w.modelId ?? "",
      requests: asText(w.requests),
      inputTokens: asText(w.inputTokens),
      outputTokens: asText(w.outputTokens),
      task: w.task,
      quality: w.quality,
      cachedPct: String(Math.round(w.cachedPct)),
      batchPct: String(Math.round(w.batchPct)),
    });
    draft.inferred[id] = INFERRABLE_FIELDS.filter((f) => guessed.has(f));
    draft.labels[id] = w.label;
    if (w.note) draft.notes.push(`${w.label}: ${w.note}`);
  }
  return draft;
}
