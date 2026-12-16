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

**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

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
- 2026-12-16: OpenAI and Anthropic cache write prices use the short (30-minute and 5-minute) windows. Longer cache windows and OpenAI's background-request discounts are not modelled.
