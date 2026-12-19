'use client';

import { nanoid } from 'nanoid';
import { useEffect, useMemo, useState } from 'react';
import type { Draft } from '@/lib/intake/schema';
import { exampleLine, newLine } from '@/lib/workload/defaults';
import { analyzeForm, validateLines } from '@/lib/workload/analyzeForm';
import { MAX_LINES, type FormLine } from '@/lib/workload/schema';
import { clearLines, loadLines, saveLines } from '@/lib/workload/storage';
import { DraftReview, type DraftState } from './DraftReview';
import { IntakeBox } from './IntakeBox';
import { ResultsPanel } from './ResultsPanel';
import { SaveReport } from './SaveReport';
import { WorkloadForm } from './WorkloadForm';

export function Calculator() {
  const [lines, setLines] = useState<FormLine[]>(() => [exampleLine('example-1')]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [draftVersion, setDraftVersion] = useState(0);

  // Read saved lines once, after the first render, so the server and browser HTML match.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const saved = loadLines();
      if (saved) setLines(saved);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save every change, but only after the saved lines were read (or we would overwrite them).
  useEffect(() => {
    if (loaded) saveLines(lines);
  }, [lines, loaded]);

  const analysis = useMemo(() => analyzeForm(lines), [lines]);
  const hasErrors = analysis.errors.some((e) => Object.keys(e).length > 0);

  // The draft is only checked for bad values. The cost engine is never run on it.
  const draftErrors = useMemo(() => (draft ? validateLines(draft.lines) : []), [draft]);

  function receiveDraft(incoming: Draft) {
    setDraft({ lines: incoming.lines, inferred: incoming.inferred, labels: incoming.labels, notes: incoming.notes });
    setDraftVersion((v) => v + 1);
  }

  function changeDraftLine(id: string, patch: Partial<FormLine>) {
    setDraft((current) => {
      if (!current) return current;
      const edited = Object.keys(patch);
      return {
        ...current,
        lines: current.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        // A value the person has touched is no longer a guess.
        inferred: { ...current.inferred, [id]: (current.inferred[id] ?? []).filter((f) => !edited.includes(f)) },
      };
    });
  }

  function removeDraftLine(id: string) {
    setDraft((current) =>
      current && current.lines.length > 1 ? { ...current, lines: current.lines.filter((l) => l.id !== id) } : current,
    );
  }

  function useDraft(mode: 'replace' | 'add') {
    if (!draft) return;
    if (mode === 'replace') {
      setLines(draft.lines);
    } else {
      // New ids, so the added lines can never clash with the ones already on the page.
      const added = draft.lines.map((l) => ({ ...l, id: nanoid(8) }));
      setLines((prev) => [...prev, ...added].slice(0, MAX_LINES));
    }
    setDraft(null);
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="workload-heading" className="flex flex-col gap-4">
        <h2 id="workload-heading" className="text-xl font-semibold">
          Your workload
        </h2>
        <IntakeBox onDraft={receiveDraft} />
        {draft && (
          <DraftReview
            key={draftVersion}
            draft={draft}
            errors={draftErrors}
            canAdd={lines.length + draft.lines.length <= MAX_LINES}
            onChange={changeDraftLine}
            onRemove={removeDraftLine}
            onUse={useDraft}
            onDiscard={() => setDraft(null)}
          />
        )}
        <WorkloadForm
          lines={lines}
          errors={analysis.errors}
          onChange={(id, patch) => setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)))}
          onAdd={() => setLines((prev) => (prev.length >= MAX_LINES ? prev : [...prev, newLine(nanoid(8))]))}
          onRemove={(id) => setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev))}
          onReset={() => {
            clearLines();
            setLines([exampleLine(nanoid(8))]);
          }}
        />
      </section>
      <section aria-labelledby="results-heading" className="flex flex-col gap-4">
        <h2 id="results-heading" className="text-xl font-semibold">
          Your savings
        </h2>
        <ResultsPanel result={analysis.result} hasErrors={hasErrors} />
        {analysis.result && analysis.result.totals.currentMonthly > 0 && (
          <SaveReport lines={lines} result={analysis.result} />
        )}
      </section>
    </div>
  );
}
