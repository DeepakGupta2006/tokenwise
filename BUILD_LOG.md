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

**Hours worked:**
**Shipped today:**
**Learned:**
**Stuck on:**
**Tomorrow:**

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
- 2026-12-16: DeepSeek only offers two models, so it has no separate mid-tier model.
- 2026-12-16: Mistral Small 4 is used as the mid-tier model, and Mistral's 50% batch discount comes from its main pricing page, because the API pricing page lists no batch figure.
- 2026-12-16: OpenAI and Anthropic cache write prices use the short (30-minute and 5-minute) windows. Longer cache windows and OpenAI's background-request discounts are not modelled.
