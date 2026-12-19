import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultsPanel } from "@/components/ResultsPanel";
import { ShareButtons } from "@/components/ShareButtons";
import { getDb } from "@/lib/db/rest";
import { MODELS } from "@/lib/data/models";
import { usd } from "@/lib/format";
import { loadPublicReport } from "@/lib/reports/service";

const secondary = "text-zinc-700 dark:text-zinc-300";
const modelName = (id: string) => MODELS.find((m) => m.id === id)?.name ?? id;

async function Report({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await loadPublicReport(id, getDb());
  if (!report) notFound();

  const date = report.createdAt
    ? new Date(report.createdAt).toISOString().slice(0, 10)
    : null;

  return (
    <>
      <p className={secondary}>
        {date ? `Saved on ${date}. ` : ""}Prices are the providers’ list prices
        on the day the report was made.
      </p>

      <ShareButtons
        saving={
          report.monthlySavings >= 0.005 ? usd(report.monthlySavings) : null
        }
      />

      <h2 className="text-xl font-semibold">The savings</h2>
      <ResultsPanel result={report.result} hasErrors={false} />

      <section aria-labelledby="inputs-heading" className="flex flex-col gap-2">
        <h2 id="inputs-heading" className="text-lg font-semibold">
          What was entered
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="sr-only">Workloads in this report</caption>
            <thead>
              <tr className="border-b border-zinc-300 dark:border-zinc-700">
                <th scope="col" className="py-1 pr-2 font-medium">
                  Model
                </th>
                <th scope="col" className="py-1 pr-2 text-right font-medium">
                  Requests a month
                </th>
                <th scope="col" className="py-1 pr-2 text-right font-medium">
                  Input tokens
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Output tokens
                </th>
              </tr>
            </thead>
            <tbody>
              {report.inputs.map((line, i) => (
                <tr
                  key={i}
                  className="border-b border-zinc-200 dark:border-zinc-800"
                >
                  <td className="py-1 pr-2">{modelName(line.modelId)}</td>
                  <td className="py-1 pr-2 text-right">
                    {line.requestsPerMonth.toLocaleString("en-US")}
                  </td>
                  <td className="py-1 pr-2 text-right">
                    {line.inputTokens.toLocaleString("en-US")}
                  </td>
                  <td className="py-1 text-right">
                    {line.outputTokens.toLocaleString("en-US")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={`text-sm ${secondary}`}>
          This page is public. It shows models, volumes and savings, and never
          an email address or company name.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border border-blue-700 p-4 dark:border-blue-400">
        <h2 className="text-lg font-semibold">
          {report.monthlySavings >= 0.005
            ? `Could your bill drop by ${usd(report.monthlySavings)} too?`
            : "Check your own setup"}
        </h2>
        <p className={secondary}>
          Describe your own workload and get your report in about a minute. No
          login needed.
        </p>
        <div>
          <Link
            href="/"
            className="inline-block rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Check my own LLM bill
          </Link>
        </div>
      </section>
    </>
  );
}

export default function ReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
          <Link href="/">Tokenwise</Link>
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          An LLM cost report
        </h1>
      </header>
      <Suspense
        fallback={
          <p role="status" className={secondary}>
            Loading the report…
          </p>
        }
      >
        <Report params={params} />
      </Suspense>
    </main>
  );
}
