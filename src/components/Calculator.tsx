'use client';

import { nanoid } from 'nanoid';
import { useEffect, useMemo, useState } from 'react';
import { exampleLine, newLine } from '@/lib/workload/defaults';
import { analyzeForm } from '@/lib/workload/analyzeForm';
import { MAX_LINES, type FormLine } from '@/lib/workload/schema';
import { clearLines, loadLines, saveLines } from '@/lib/workload/storage';
import { ResultsPanel } from './ResultsPanel';
import { WorkloadForm } from './WorkloadForm';

export function Calculator() {
  const [lines, setLines] = useState<FormLine[]>(() => [exampleLine('example-1')]);
  const [loaded, setLoaded] = useState(false);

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

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="workload-heading" className="flex flex-col gap-4">
        <h2 id="workload-heading" className="text-xl font-semibold">
          Your workload
        </h2>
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
      </section>
    </div>
  );
}
