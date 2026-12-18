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

**Hours worked:** 4
**Shipped today:** The plain-English AI intake. A visitor describes their workload, Gemini 3.5 Flash-Lite turns it into JSON, my code checks that JSON with Zod, and the visitor reviews and edits the draft before any cost is calculated. Values the AI guessed carry a "Guessed" label, and the code demotes any number it cannot find in the visitor's text. If anything fails, a clear message points to the manual form. Added limits: 1,000 characters of input, 5 calls per 10 minutes and 15 a day per visitor, 300 calls a day in total, and a $1 daily spend cap kept in Upstash Redis (each call reserves its worst-case cost first, then settles the real cost). If Redis is unreachable, the AI switches itself off. Wrote PROMPTS.md from the real prompt and added 57 tests (92 in total), including tests for bad model output and for the spend cap. Lighthouse on mobile, run locally: Performance 99 after I trimmed browser code.
**Hardest bug:** The first real call to Gemini failed with HTTP 400, "schema produces a constraint that has too many states for serving". All my tests had passed because my fake Gemini never checked the schema. I had sent Gemini the full schema made by Zod, with number limits, array limits and a list of 16 model ids. I fixed it by sending a simple schema (shapes and short lists only) and keeping every strict rule in Zod, which checks the answer in code. A mock cannot tell you what the real API refuses.
**Decision I reversed:** I first sent the strict Zod-generated schema to Gemini so the model itself could not break any rule. I reversed that after the 400 error. The model now gets a simple schema, and the strict checks run on my side, so safety did not change.
**How the intake prompt evolved:** Input that broke the early version: "I use Claude a bit for my side project, not sure how much." It returned no workload and showed "Try naming the model", although I had named one. I added rule 14: if a model is named but no volume is given, return one draft with empty volumes marked Guessed, and only return nothing when there is no LLM use at all. I also changed the message. The other five test inputs are in PROMPTS.md with what really came back.
**Learned:** Gemini bills hidden "thinking" tokens as output, so I set thinking to minimal and count the real usage. A spend cap needs a reserve-then-settle step, because the cost is only known after the call. When the counter store fails, the safe choice is to switch the AI off instead of running with no limit. Pulling a small list of field names out of a big schema file cut the browser code and moved Lighthouse Performance from about 86 to 99.
**Stuck on:** Getting Upstash and the Gemini key working locally, and reading a 502 with no reason shown. I added a technical reason to the response in development only, which made the Gemini error visible.
**AI tool usage:** I used Claude to write the intake code, tests and PROMPTS.md. I ran everything myself, created the Gemini key and Upstash database, read the real Gemini error, reported it, tested the inputs in the browser, and wrote down what each one returned.
**Tomorrow:** Save reports and leads (Supabase), the email with the report, and the public share page. Hold the customer conversations.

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
- 2026-12-18: The AI intake uses Gemini 3.5 Flash-Lite with thinking set to minimal, and a $1 daily spend cap (the assignment allows up to $5). If the counter store is unreachable, the AI switches off and the manual form keeps working.
