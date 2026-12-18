'use client';

import { useEffect, useRef } from 'react';
import type { InferrableField } from '@/lib/intake/fields';
import type { FormLine, LineErrors } from '@/lib/workload/schema';
import { WorkloadForm } from './WorkloadForm';

export interface DraftState {
  lines: FormLine[];
  inferred: Record<string, InferrableField[]>;
  labels: Record<string, string>;
  notes: string[];
}

interface Props {
  draft: DraftState;
  errors: LineErrors[];
  canAdd: boolean;
  onChange: (id: string, patch: Partial<FormLine>) => void;
  onRemove: (id: string) => void;
  onUse: (mode: 'replace' | 'add') => void;
  onDiscard: () => void;
}

const secondary = 'text-zinc-700 dark:text-zinc-300';
const secondaryButton =
  'rounded-md border border-zinc-500 px-4 py-2 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-zinc-800';

/** The step between "the AI read your text" and "any cost is calculated". Nothing here runs the cost engine. */
export function DraftReview({ draft, errors, canAdd, onChange, onRemove, onUse, onDiscard }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus(); // move keyboard and screen reader users to the review
  }, []);

  const hasErrors = errors.some((e) => Object.keys(e).length > 0);

  return (
    <section
      aria-labelledby="draft-heading"
      className="flex flex-col gap-4 rounded-lg border-2 border-blue-700 p-4 dark:border-blue-400"
    >
      <h3 id="draft-heading" ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
        Check what we understood
      </h3>
      <p className={`text-sm ${secondary}`}>
        The AI read your description and filled in the fields below. Values marked <strong>Guessed</strong> were not
        in your text, so please check them. Change anything that is wrong. No savings are calculated until you
        choose one of the buttons at the bottom.
      </p>
      {draft.notes.length > 0 && (
        <ul className={`list-disc pl-5 text-sm ${secondary}`}>
          {draft.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      <WorkloadForm
        draft
        lines={draft.lines}
        errors={errors}
        inferred={draft.inferred}
        labels={draft.labels}
        onChange={onChange}
        onRemove={onRemove}
        onAdd={() => {}}
        onReset={() => {}}
      />

      {hasErrors && (
        <p role="status" className="text-sm font-medium text-red-700 dark:text-red-400">
          Fill in the fields marked in red to continue.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={hasErrors}
          onClick={() => onUse('replace')}
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Use these (replace my workloads)
        </button>
        <button type="button" disabled={hasErrors || !canAdd} onClick={() => onUse('add')} className={secondaryButton}>
          Add to my workloads
        </button>
        <button type="button" onClick={onDiscard} className={secondaryButton}>
          Discard
        </button>
      </div>
      {!canAdd && <p className={`text-sm ${secondary}`}>There is not enough room to add these to your current workloads.</p>}
    </section>
  );
}
