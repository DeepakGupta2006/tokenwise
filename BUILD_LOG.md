# Build log

Project: Tokenwise, a free LLM cost optimizer for the Meterline assignment.
Live: https://tokenwise-rho.vercel.app

## Day 1 — 2026-12-15

**Hours worked:** 4
**Shipped today:** Created the Next.js + TypeScript + Tailwind app and a public GitHub repo. Added a GitHub Actions workflow that runs lint, type-check and tests on every push. Wrote the shared engine types (model price, workload line). Built the price table for six providers (Anthropic, OpenAI, Google, Mistral, DeepSeek, Together) with a source URL and checked date for every entry, plus tests that validate the table. Deployed a placeholder home page to Vercel.
**Learned:** Installing Vitest failed because of a peer dependency conflict with @types/node 20, and I fixed it by installing @types/node 24 to match my Node version. I also learned that a type check can pass on my laptop and fail in CI: the starter layout used a type that Next.js only generates locally, so I typed the layout props myself.
**Stuck on:** Finding trustworthy prices. Several pages disagreed with each other, one Mistral page had moved, and Groq no longer publishes its Llama prices. I put the project folder in the wrong place at first (inside src/app instead of src) and moved it.
**Tomorrow:** Build the cost engine as pure functions (current cost, downgrade, caching, batch, routing, committed discount) and write at least 5 tests, including one that proves the levers are not double-counted. Message people for the customer conversations.

## Day 2 — 2026-12-16

**Hours worked:** 4
**Shipped today:** Built the cost engine as pure functions: current cost at list price, then model change, prompt caching (priced on the new model), batch and a 20% committed discount, always in that order. Added 18 engine tests, including one that proves the lever savings add up exactly to current cost minus final cost, so nothing is counted twice. Wrote MODEL_TIERS.md (where each of the 16 models sits and why, with a source link for each), TESTS.md and DEVLOG.md. Moved all models onto one shared quality scale. Fixed .gitignore so .env.example is committed.
**Learned:** My first tiering was relative to each provider, so the engine recommended Mistral Small 4 as a "mid" replacement for a flagship model, which was a bad recommendation. I changed the table so tiers are one quality scale across providers. I also found that `.env*` in .gitignore was hiding .env.example, so it had never reached GitHub.
**Stuck on:** How to treat "must stay frontier". Switching models would break that promise, so the engine keeps the model and routes only the easy 60% of requests to a small model. Tier placements are still my judgment, backed by provider pages, not by benchmarks.
**Tomorrow:** Build the workload form (several lines, saved in the browser) and the results page with the savings chart. Message people for the customer conversations.

## Day 3 — 2026-12-17

**Hours worked:** 3
**Shipped today:** Built the workload form (up to 10 workloads, each with model, use, requests, input and output tokens, quality bar, repeated-prompt share and batchable share) and the results page: headline savings, a bar chart of savings by lever with a table that explains each lever, the three cheapest options per workload, and a list of assumptions. Inputs are checked with Zod and saved in the browser, and broken or outdated saved data is ignored instead of crashing the page. Added messages for the honest cases: under $50 a month saved says the setup is already efficient, over $1,000 a month suggests a call, and zero volume or no savings each get their own message. Added 14 tests (35 in total). Lighthouse on mobile, run locally: Performance 93, Accessibility 100, Best Practices 100.
**Learned:** The production build refused the chart library, because it uses random ids and Next.js will not prerender those, so the chart is now loaded in the browser only. React's lint rule also forbids setting state directly inside an effect, so saved data is read in a callback instead. Keeping numbers as typed text in the form lets people clear a field or type "50,000" without the form fighting them.
**Stuck on:** What to show when one workload has a bad value. I chose to show no results until every workload is valid, so the totals can never quietly leave a workload out.
**Tomorrow:** Build the plain-English intake: an API route that turns a description into workload lines, checks the model output with Zod, falls back to the manual form when the output is invalid, limits requests per visitor, and stops all calls once a daily spend cap is reached. Write PROMPTS.md and at least 2 tests for validating the model output. Send the customer-call messages if not done.

## Day 4 — 2026-12-18

**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 5 — 2026-12-19

**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Day 6 — 2026-12-20

**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

## Assumptions

- 2026-12-15: I treated 15 December as the release date of the brief, so the deadline is 21 December at 11:59 PM IST.
- 2026-12-15: Together AI is the open-weight provider, because Groq no longer publishes public prices for its Llama models.
- 2026-12-16: DeepSeek prices use the peak rate as a conservative choice, because the off-peak rate is half.
- 2026-12-16: Mistral's 50% batch discount comes from its main pricing page, because the API pricing page lists no batch figure.
- 2026-12-16: Quality tiers are one shared scale across providers (1 flagship, 2 mid, 3 small), placed by my judgment and recorded in MODEL_TIERS.md. They are not benchmark results.
- 2026-12-16: The engine assumes 60% of requests are easy enough to route to a small model, 90% of cacheable tokens hit the cache, and a 20% committed discount. Current cost is list price with no discounts.
- 2026-12-16: DeepSeek has only two models, so it has no model in the flagship tier.
- 2026-12-17: Inputs are saved in the browser only (localStorage). This changes on Day 5 if reports are saved to a server, and the text on the page must change with it.
- 2026-12-17: The page shows no results until every workload is valid, so totals never leave a workload out.
- 2026-12-16: OpenAI and Anthropic cache write prices use the short (30-minute and 5-minute) windows. Longer cache windows and OpenAI's background-request discounts are not modelled.