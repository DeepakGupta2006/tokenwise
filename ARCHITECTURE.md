# Architecture

Tokenwise is a free tool that tells a team how much it could save on LLM API bills. This file explains how it is built, why, and what would change at 10,000 reports a day.

## System diagram

```mermaid
flowchart LR
  V[Visitor browser] -->|1. types a description| I[POST /api/intake]
  I --> G1{Guards}
  G1 -->|length, per-IP, daily total, $ cap| L[Gemini 3.5 Flash-Lite]
  L -->|JSON| Z[Zod validation + demote unsupported numbers]
  Z -->|draft lines| V
  V -->|2. reviews and edits lines| F[Workload form in browser, saved in localStorage]
  F -->|pure function| E[Cost engine]
  E --> R[Results page: headline, per-line table, top 3 options, lever chart]
  R -->|3. Create share link / Email me this report| S[POST /api/reports, POST /api/leads]
  S --> G2{Guards}
  G2 --> E2[Server recomputes with the same engine]
  E2 --> DB[(Supabase Postgres: reports, leads)]
  S -->|lead only| M[Resend email with the link]
  DB --> P["/r/id public page + generated OG image"]
  U[(Upstash Redis: counters only)] --- G1
  U --- G2
```

The same picture in plain text:

```
browser --> /api/intake --> guards (Upstash) --> Gemini --> Zod --> draft lines
browser (review, edit) --> cost engine (browser) --> results
browser --> /api/reports --> guards --> cost engine (server) --> Supabase --> /r/<id> (+ OG image)
browser --> /api/leads   --> guards --> check report exists --> Resend email --> Supabase leads
```

## Data flow, from plain English to final report

1. **Description.** The visitor types up to 1,000 characters, for example "support bot on a GPT-class model, 40k chats a month, plus a nightly job tagging 200k tickets".
2. **Guards (server).** The route refuses bodies over 4 KB, then checks the length, a per-address limit (5 per 10 minutes, 15 a day), a global 300 calls a day, and a $1 daily spend counter in Upstash Redis. The address is stored only as a short hash. If the counter store is unreachable the AI switches off.
3. **LLM call (server).** One call to Gemini 3.5 Flash-Lite with a system prompt, the description wrapped in tags, JSON output, a simple response schema, minimal thinking and a 15 second timeout. See PROMPTS.md.
4. **Validation (server).** The reply is parsed and checked with a strict Zod schema. Model ids must exist in the price table. Any number the model produced that cannot be found in the visitor's own text is demoted to "Guessed". Invalid output becomes a plain message that points to the manual form.
5. **Review (browser).** The visitor sees the draft lines. Guessed values are labelled. Nothing is priced until the visitor accepts or edits them. The lines go into the same form that a visitor can also fill by hand, and the form is saved in localStorage.
6. **Cost engine (pure TypeScript, no AI).** For each line: current cost at list price, then model change, then prompt caching priced on the new model, then batch, then the 20% committed discount. Each step starts from the result of the one before, so savings can never be counted twice. A test proves that the lever savings add up exactly to current cost minus final cost.
7. **Results.** Headline numbers, a per-line table with a one-sentence reason, the cheapest options per line, a chart of savings by lever, and an honest message when savings are under $50 a month ("already efficient") or a call offer over $1,000 a month.
8. **Save.** "Create a share link" sends only the form lines. The server runs the engine again, so numbers from the browser are never trusted, and stores inputs and result under a random 10-character id.
9. **Share.** `/r/<id>` shows models, volumes and savings. It never shows an email or company, because those live in a different table (`leads`) that the public page never reads. The page generates a 1200x630 Open Graph image with the savings figure and Twitter card tags.
10. **Email.** If the visitor leaves an email, Resend sends one message with the link. The lead row records whether the email was sent.

## Why this stack

- **Next.js (App Router) + React + TypeScript.** I needed server routes for the secrets (Gemini, Supabase, Resend), a public page per report with generated meta tags and an image, and a fast mobile page. One Next.js project gives all three in one repo and one deploy on Vercel. Plain React would have needed a separate server. TypeScript, because prices, tokens and shares are easy to mix up and the compiler catches it.
- **Tailwind.** Fast, consistent styling with no component template. Everything is hand-built.
- **Zod.** One schema checks the form, the model output and the API bodies.
- **Supabase Postgres.** A real database with row-level security. It is reached only from the server with the secret key. The tables have RLS on and no policies, so the public key can read nothing.
- **Upstash Redis.** Atomic counters for rate limits and the spend cap, which a serverless function cannot keep in memory.
- **Gemini 3.5 Flash-Lite for intake.** A small model is enough to turn text into JSON, and it keeps each call far below one cent.
- **Resend.** The simplest transactional email API with a free plan. Limitation: without a verified domain it only delivers to the account owner, so the app stores the lead anyway and tells the visitor if the email could not be sent.
- **Vitest + GitHub Actions.** Lint, type-check and 140 tests run on every push.

## Where AI is used, and where it is not

AI is used in one place: turning free text into draft workload lines. Prices, tiers, savings, recommendations, offers and the report are plain functions of the numbers. The model never sees a price and never writes a number that reaches a result without a person reviewing it.

## How LLM cost and latency stay bounded

- Short input (1,000 characters), small output (max 1,500 tokens), minimal thinking, one call per request and no retries.
- Before each call the server reserves its worst-case cost in the counter, then replaces it with the real cost from the token counts Google returns. At $1 a day the helper pauses until the next day (UTC).
- A second, independent ceiling: 300 calls a day in total. Even at the worst-case reserved cost per call, 300 calls stay under the $5 a day the brief allows, so a bug in one guard does not break the promise.
- 15 second timeout, then a plain message and the manual form.
- Everything else (engine, page, share link) costs nothing per visitor. Reports are limited to 500 a day in total and emails to 80 a day.
- Latency: the engine runs in the browser in milliseconds. The only slow step is the single Gemini call, which is optional.

## Failure behaviour

If Gemini fails, times out or returns invalid data, the visitor sees a clear message and the manual form. If Upstash or Supabase is down, the endpoints that need them switch off rather than run without limits. The calculator itself works with no server at all.

## What I would change at 10,000 reports a day

Today: a free Supabase project, a free Upstash database, Resend's 100 emails a day, one Vercel project.

1. **Email.** 10,000 reports a day with even 30% leaving an email is 3,000 emails a day. I would verify a domain, move to a paid Resend (or SES) plan and send emails from a queue instead of inside the request.
2. **Database.** Reports are small (a few KB), so storage is fine. I would add an index on `created_at`, move to a paid Supabase tier with a connection pooler, and expire reports nobody opened in a year.
3. **Rate limits and caps.** The per-address limits stay. The global daily totals (500 reports, 300 intake calls, $1) are deliberately tiny for launch and would become configuration, raised in steps while watching spend. I would add a bot check (Cloudflare Turnstile) on the save forms.
4. **Intake cost.** At 10,000 intake calls a day, the worst-case reserve would still be dollars, not hundreds, but I would cache identical descriptions by hash and keep the daily cap as the final guard.
5. **OG images.** Generated on request today. At volume I would cache them at the edge by report id, since a report never changes.
6. **Prices.** Stored in code and updated by hand with a date. At volume I would move them to a table with a scheduled job that checks each pricing page and opens an alert when a price changes. That is also the data behind the "tell me when prices drop" signup.
7. **Observability.** Add error tracking and a dashboard for the funnel in METRICS.md.
