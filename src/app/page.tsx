import { Calculator } from "@/components/Calculator";

const FAQ: { question: string; answer: string }[] = [
  {
    question: "Is my data stored?",
    answer:
      "Not unless you choose to save it. Your workload stays in your own browser. If you use the plain-English box, the text is sent to our server and then to Google\u2019s Gemini API to be read, and we do not keep it. If you create a share link or email yourself the report, we store the models, volumes and savings. A shared link shows only those. Your email and company name are kept separately and never appear on a public page.",
  },
  {
    question: "How accurate is this?",
    answer:
      "Prices are the list prices from each provider\u2019s pricing page, with the date we checked them. Savings are estimates: they assume 60% of requests are easy enough for a small model when you must stay on a frontier model, 90% of repeated prompts hit the cache, and a flat 20% discount for committed capacity. Your real bill also moves with traffic spikes, so treat the figure as an estimate at steady volume. Test a cheaper model on your own data before you switch.",
  },
  {
    question: "Does AI calculate my savings?",
    answer:
      "No. AI only turns your description into draft numbers, and you review them before anything is priced. Every cost and recommendation comes from fixed code.",
  },
  {
    question: "Where do the prices and quality ratings come from?",
    answer:
      "Every price links to the provider\u2019s official pricing page, and the quality tiers are listed with their sources, in the project\u2019s PRICING_SOURCES.md and MODEL_TIERS.md. Where a tier is a judgment call, the file says so.",
  },
  {
    question: "Why is it free, and what happens if I ask for a call?",
    answer:
      "Tokenwise is a free tool from Meterline, which sells committed LLM capacity at a discount. If your savings are large, we offer a call. If they are small or your setup is already efficient, the report says so. You never need an email to see your results.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
          Tokenwise
        </p>
        <h1 className="text-4xl font-semibold tracking-tight">
          Find out what your LLM bill should cost.
        </h1>
        <p className="max-w-2xl text-lg text-zinc-700 dark:text-zinc-300">
          Describe your workload in plain English. Get a sourced cost breakdown
          and your savings in under a minute. Free, no login.
        </p>
        <p className="max-w-2xl text-sm text-zinc-700 dark:text-zinc-300">
          The numbers below are an example. Change them to match your workload.
        </p>
      </header>
      <Calculator />
      <section
        aria-labelledby="faq-heading"
        className="flex max-w-3xl flex-col gap-3"
      >
        <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight">
          Questions
        </h2>
        {FAQ.map((item) => (
          <details
            key={item.question}
            className="rounded-lg border border-zinc-300 p-4 dark:border-zinc-700"
          >
            <summary className="cursor-pointer font-medium">
              {item.question}
            </summary>
            <p className="mt-2 text-zinc-700 dark:text-zinc-300">
              {item.answer}
            </p>
          </details>
        ))}
      </section>
    </main>
  );
}
