import { Calculator } from '@/components/Calculator';

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-semibold tracking-tight">Tokenwise</h1>
        <p className="max-w-2xl text-lg text-zinc-700 dark:text-zinc-300">
          Find out how much you could save on your LLM API bill. Describe what you run today, and see which cheaper
          model, caching and batch changes would cut the cost. The numbers below are an example, so change them to
          match your workload.
        </p>
      </header>
      <Calculator />
    </main>
  );
}
