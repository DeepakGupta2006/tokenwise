'use client';

import dynamic from 'next/dynamic';
import { MODELS } from '@/lib/data/models';
import { CACHE_HIT_RATE, COMMITTED_DISCOUNT, ROUTING_SHARE } from '@/lib/engine/assumptions';
import type { AnalysisResult, LineResult } from '@/lib/engine/types';
import { percent, usd } from '@/lib/format';
import { LEVER_NAMES } from './leverNames';

// Recharts uses random ids, which Next.js refuses to prerender, so the chart is drawn in the browser only.
// The placeholder has the same height, so the page does not jump when the chart appears.
const LeverChart = dynamic(() => import('./LeverChart').then((m) => m.LeverChart), {
  ssr: false,
  loading: () => <div className="h-56 w-full" aria-hidden="true" />,
});

const secondary = 'text-zinc-700 dark:text-zinc-300';

const modelName = (id: string) => MODELS.find((m) => m.id === id)?.name ?? id;
const modelById = (id: string) => MODELS.find((m) => m.id === id);

const LEVER_EXPLAINED: Record<keyof typeof LEVER_NAMES, string> = {
  downgrade: `Switch to the cheapest model that meets your quality bar. If you must stay on a top model, send ${percent(ROUTING_SHARE)} of easy requests to a small model instead.`,
  caching: `Pay the cheaper cache rate for the repeated part of your prompts. We assume ${percent(CACHE_HIT_RATE)} of it is served from cache.`,
  batch: 'Use the provider’s batch rate (usually half price) for the work that can wait.',
  committed: `A flat ${percent(COMMITTED_DISCOUNT)} off what is left. This one only applies if you commit spend with Meterline.`,
};

function Headline({ result }: { result: AnalysisResult }) {
  const { currentMonthly, optimizedMonthly, monthlySavings, annualSavings } = result.totals;
  if (monthlySavings < 0.005) {
    return (
      <div>
        <h3 className="text-2xl font-semibold">We could not find savings</h3>
        <p className={`mt-2 ${secondary}`}>
          At list prices, your current setup is already the cheapest option that meets your quality bar.
        </p>
      </div>
    );
  }
  // "Already efficient" is only true when little of the bill can be cut. If most of the bill could go,
  // the honest message is that the amount is small in dollars, not that the setup is efficient.
  const shareSaved = currentMonthly > 0 ? monthlySavings / currentMonthly : 0;
  const headline = !result.alreadyEfficient
    ? `You could save about ${usd(monthlySavings)} a month (${usd(annualSavings)} a year)`
    : shareSaved >= 0.2
      ? `Your bill is small, so the saving is small: about ${usd(monthlySavings)} a month (${percent(shareSaved)} of it)`
      : `Your setup is already efficient: about ${usd(monthlySavings)} a month left to save`;
  return (
    <div>
      <h3 className="text-2xl font-semibold">{headline}</h3>
      <p className={`mt-2 ${secondary}`}>
        Today {usd(currentMonthly)} a month, after the changes below {usd(optimizedMonthly)} a month.
      </p>
    </div>
  );
}

function LineCard({ r, index }: { r: LineResult; index: number }) {
  const recommended = modelById(r.recommendedModelId);
  const saved = r.currentMonthly - r.afterCommitted;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-zinc-300 p-4 dark:border-zinc-700">
      <h4 className="text-base font-semibold">Workload {index + 1}</h4>
      <p>{r.reason}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
        <div>
          <dt className={secondary}>Today</dt>
          <dd className="font-medium">{usd(r.currentMonthly)} a month</dd>
        </div>
        <div>
          <dt className={secondary}>After all changes</dt>
          <dd className="font-medium">{usd(r.afterCommitted)} a month</dd>
        </div>
        <div>
          <dt className={secondary}>Saved</dt>
          <dd className="font-medium">{usd(saved)} a month</dd>
        </div>
      </dl>
      {r.topOptions.length > 0 && (
        <table className="w-full text-left text-sm">
          <caption className={`pb-1 text-left ${secondary}`}>Cheapest options that meet your quality bar</caption>
          <thead>
            <tr className="border-b border-zinc-300 dark:border-zinc-700">
              <th scope="col" className="py-1 pr-2 font-medium">
                Model
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Per month, all changes applied
              </th>
            </tr>
          </thead>
          <tbody>
            {r.topOptions.map((o) => (
              <tr key={o.modelId} className="border-b border-zinc-200 dark:border-zinc-800">
                <td className="py-1 pr-2">{modelName(o.modelId)}</td>
                <td className="py-1 text-right">{usd(o.monthly)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {recommended && (
        <p className={`text-sm ${secondary}`}>
          Price source for {recommended.name}:{' '}
          <a
            href={recommended.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline dark:text-blue-300"
          >
            provider pricing page
          </a>
          , checked {recommended.checkedOn}.
        </p>
      )}
    </article>
  );
}

export function ResultsPanel({ result, hasErrors }: { result: AnalysisResult | null; hasErrors: boolean }) {
  if (!result) {
    return (
      <p role="status" className={secondary}>
        {hasErrors
          ? 'Fix the fields marked in red and your savings will appear here.'
          : 'Add a workload to see your savings.'}
      </p>
    );
  }
  if (result.totals.currentMonthly === 0) {
    return (
      <p role="status" className={secondary}>
        Your workload costs $0 a month as entered. Enter your monthly requests and tokens to see savings.
      </p>
    );
  }

  const { leverSavings, monthlySavings } = result.totals;
  const needsCommitment = leverSavings.committed;

  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      <Headline result={result} />

      {result.alreadyEfficient && monthlySavings >= 0.005 && (
        <p className="rounded-md border border-zinc-300 p-3 dark:border-zinc-700">
          This is small. Changing models, adding caching or talking to anyone probably costs more time than it saves.
        </p>
      )}
      {result.suggestMeterlineCall && (
        <p className="rounded-md border border-zinc-300 p-3 dark:border-zinc-700">
          Savings of this size are worth a conversation. A short call with Meterline could check these numbers
          against your real invoices.{' '}
          <a href="#save-report" className="font-semibold text-blue-700 underline dark:text-blue-300">
            Save this report and ask for a call
          </a>
          .
        </p>
      )}

      <section aria-labelledby="levers-heading" className="flex flex-col gap-3">
        <h3 id="levers-heading" className="text-lg font-semibold">
          Where the savings come from
        </h3>
        <LeverChart savings={leverSavings} />
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Monthly savings by lever</caption>
          <thead>
            <tr className="border-b border-zinc-300 dark:border-zinc-700">
              <th scope="col" className="py-1 pr-2 font-medium">
                Lever
              </th>
              <th scope="col" className="py-1 pr-2 text-right font-medium">
                Saved per month
              </th>
              <th scope="col" className="py-1 font-medium">
                How it works
              </th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(LEVER_NAMES) as (keyof typeof LEVER_NAMES)[]).map((key) => (
              <tr key={key} className="border-b border-zinc-200 align-top dark:border-zinc-800">
                <th scope="row" className="py-2 pr-2 font-medium">
                  {LEVER_NAMES[key]}
                </th>
                <td className="py-2 pr-2 text-right">{usd(leverSavings[key])}</td>
                <td className={`py-2 ${secondary}`}>{LEVER_EXPLAINED[key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {needsCommitment > 0.005 && (
          <p className={`text-sm ${secondary}`}>
            {usd(needsCommitment)} of the monthly saving comes from the committed discount. Without it, you would save{' '}
            {usd(monthlySavings - needsCommitment)} a month.
          </p>
        )}
      </section>

      <section aria-labelledby="lines-heading" className="flex flex-col gap-3">
        <h3 id="lines-heading" className="text-lg font-semibold">
          Workload by workload
        </h3>
        {result.lines.map((r, i) => (
          <LineCard key={i} r={r} index={i} />
        ))}
      </section>

      <section aria-labelledby="assumptions-heading" className={`text-sm ${secondary}`}>
        <h3 id="assumptions-heading" className="text-base font-semibold text-inherit">
          What this estimate assumes
        </h3>
        <ul className="mt-1 list-disc pl-5">
          <li>Today’s cost is the provider’s list price, with no discounts you may already have.</li>
          <li>Models are placed on one shared quality scale by judgment, not benchmarks (see MODEL_TIERS.md in the repo).</li>
          <li>Cheaper models may need prompt changes and testing before they match your current quality.</li>
          <li>Prices come from each provider’s public pricing page and can change.</li>
        </ul>
      </section>
    </div>
  );
}
