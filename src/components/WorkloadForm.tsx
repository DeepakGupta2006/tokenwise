'use client';

import { MODELS } from '@/lib/data/models';
import type { Provider, Quality, TaskType } from '@/lib/engine/types';
import type { InferrableField } from '@/lib/intake/fields';
import { MAX_LINES, type FieldName, type FormLine, type LineErrors } from '@/lib/workload/schema';

const PROVIDER_NAMES: Record<Provider, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  google: 'Google',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  together: 'Together AI (open-weight)',
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: 'Chat or assistant',
  classification: 'Classification or tagging',
  summarisation: 'Summarisation',
  code: 'Code generation',
  rag: 'Answers from your documents (RAG)',
  agentic: 'Agents and tool use',
};

const QUALITY_LABELS: Record<Quality, string> = {
  frontier: 'Must stay on a top model',
  good_enough: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};

const inputClass =
  'w-full rounded-md border border-zinc-500 bg-white px-3 py-2 text-base text-zinc-900 ' +
  'placeholder:text-zinc-500 dark:bg-zinc-900 dark:text-zinc-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ' +
  'aria-[invalid=true]:border-red-700 dark:aria-[invalid=true]:border-red-400';

const secondaryText = 'text-zinc-700 dark:text-zinc-300';

interface Props {
  lines: FormLine[];
  errors: LineErrors[];
  onChange: (id: string, patch: Partial<FormLine>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onReset: () => void;
  /** Review mode: shows which values the AI guessed, and hides the buttons that only make sense for the real form. */
  draft?: boolean;
  inferred?: Record<string, InferrableField[]>;
  labels?: Record<string, string>;
}

function Field({
  id,
  label,
  hint,
  error,
  guessed,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  guessed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {guessed && (
          <span className="ml-2 rounded bg-amber-200 px-1.5 py-0.5 text-xs font-semibold text-amber-950 dark:bg-amber-900 dark:text-amber-100">
            Guessed
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className={`text-sm ${secondaryText}`}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function WorkloadForm({ lines, errors, onChange, onAdd, onRemove, onReset, draft, inferred, labels }: Props) {
  const providers = Object.keys(PROVIDER_NAMES) as Provider[];

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => e.preventDefault()} noValidate>
      {lines.map((line, index) => {
        const err = errors[index] ?? {};
        const guessed = (field: InferrableField) => Boolean(inferred?.[line.id]?.includes(field));
        const textField = (name: FieldName & keyof FormLine, label: string, hint: string, suffix?: string) => {
          const id = `${line.id}-${name}`;
          const describedBy = [hint ? `${id}-hint` : '', err[name] ? `${id}-error` : ''].filter(Boolean).join(' ');
          return (
            <Field id={id} label={label} hint={hint} error={err[name]} guessed={guessed(name)}>
              <div className="flex items-center gap-2">
                <input
                  id={id}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={line[name]}
                  onChange={(e) => onChange(line.id, { [name]: e.target.value })}
                  aria-invalid={err[name] ? true : undefined}
                  aria-describedby={describedBy || undefined}
                  className={inputClass}
                />
                {suffix && <span className={secondaryText}>{suffix}</span>}
              </div>
            </Field>
          );
        };

        return (
          <fieldset
            key={line.id}
            className="flex flex-col gap-4 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <legend className="px-2 text-base font-semibold">
              Workload {index + 1}
              {labels?.[line.id] ? `: ${labels[line.id]}` : ''}
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={`${line.id}-modelId`} label="Model you use today" error={err.modelId} guessed={guessed('modelId')}>
                <select
                  id={`${line.id}-modelId`}
                  value={line.modelId}
                  onChange={(e) => onChange(line.id, { modelId: e.target.value })}
                  aria-invalid={err.modelId ? true : undefined}
                  aria-describedby={err.modelId ? `${line.id}-modelId-error` : undefined}
                  className={inputClass}
                >
                  {line.modelId === '' && (
                    <option value="" disabled>
                      Choose a model…
                    </option>
                  )}
                  {providers.map((p) => (
                    <optgroup key={p} label={PROVIDER_NAMES[p]}>
                      {MODELS.filter((m) => m.provider === p).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Field>

              <Field id={`${line.id}-task`} label="What is it used for?" guessed={guessed('task')}>
                <select
                  id={`${line.id}-task`}
                  value={line.task}
                  onChange={(e) => onChange(line.id, { task: e.target.value as TaskType })}
                  className={inputClass}
                >
                  {(Object.keys(TASK_LABELS) as TaskType[]).map((t) => (
                    <option key={t} value={t}>
                      {TASK_LABELS[t]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {textField('requests', 'Requests', 'Calls to the API per month.')}
              {textField('inputTokens', 'Input tokens', 'Per request: prompt plus context.')}
              {textField('outputTokens', 'Output tokens', 'Per request: what the model writes back.')}
            </div>

            <Field id={`${line.id}-quality`} label="How good must the answers be?" guessed={guessed('quality')}>
              <select
                id={`${line.id}-quality`}
                value={line.quality}
                onChange={(e) => onChange(line.id, { quality: e.target.value as Quality })}
                className={inputClass}
              >
                {(Object.keys(QUALITY_LABELS) as Quality[]).map((q) => (
                  <option key={q} value={q}>
                    {QUALITY_LABELS[q]}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              {textField(
                'cachedPct',
                'Repeated part of the prompt',
                'The share of input that is the same on every request, like a system prompt or fixed documents.',
                '%',
              )}
              {textField(
                'batchPct',
                'Work that can wait',
                'The share of requests that can wait up to a day for the answer, like overnight jobs.',
                '%',
              )}
            </div>

            {lines.length > 1 && (
              <div>
                <button
                  type="button"
                  onClick={() => onRemove(line.id)}
                  aria-label={`Remove workload ${index + 1}`}
                  className="rounded-md border border-zinc-500 px-3 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800"
                >
                  Remove this workload
                </button>
              </div>
            )}
          </fieldset>
        );
      })}

      {!draft && (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onAdd}
          disabled={lines.length >= MAX_LINES}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Add another workload
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-md border border-zinc-500 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800"
        >
          Reset to the example
        </button>
        {lines.length >= MAX_LINES && (
          <p className={`text-sm ${secondaryText}`}>You can add up to {MAX_LINES} workloads.</p>
        )}
      </div>
      )}
      {!draft && <p className={`text-sm ${secondaryText}`}>Your inputs are kept in this browser. They are sent to our server only if you save a report.</p>}
    </form>
  );
}
