# Tokenwise

Tokenwise is a free web app that shows engineers and founders how much they could save on their LLM API bill. You describe your workload in plain English (or fill in a form), and it returns your current monthly cost, cheaper models that meet your quality bar, the pricing levers you are missing (caching, batch, routing, committed capacity) and a shareable report. It is built as a lead-generation tool for Meterline, a fictional seller of committed LLM capacity, as a 6-day internship assignment.

**Live app:** https://tokenwise-rho.vercel.app

**Demo video (about 2 minutes):** https://youtu.be/537-06lx3ks

## Screenshots

| Results page                                                                                   | Plain-English intake, draft for review                                        |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ![Results page with the headline savings and the lever chart](docs/screenshots/01-results.png) | ![Intake draft showing guessed values](docs/screenshots/02-intake-review.png) |

| Public share page                                                                    | Save form after the results                                 |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| ![Public report page with no email or company](docs/screenshots/03-share-report.png) | ![Save this report form](docs/screenshots/04-save-form.png) |

## What it does

1. Describe your workload in a text box. Gemini 3.5 Flash-Lite turns it into draft lines, the code validates them, and you review and edit them. Guessed values are labelled. If the AI fails, the manual form still works.
2. The cost engine (plain TypeScript, no AI) works out your current cost, then model change, caching, batch and a 20% committed discount, in that order, without counting any saving twice.
3. You see headline numbers, a per-line table, the cheapest options and a chart of savings by lever. Under $50 a month it says your setup is already efficient. Over $1,000 a month it offers a call.
4. Create a public link (models, volumes and savings only, with a preview image showing the savings), or enter an email to get the report by email.

## Quick start

You need Node 20 or newer.

```bash
git clone https://github.com/DeepakGupta2006/tokenwise.git
cd tokenwise
npm install
cp .env.example .env.local   # fill in your own keys (see the table below)
npm run dev                  # http://localhost:3000
```

The calculator and the manual form work with no keys at all. The keys switch on the extra features.

Checks (also run by GitHub Actions on every push to `main`):

```bash
npm run lint
npm run typecheck
npm test        # 140 tests, see TESTS.md
```

### Environment variables

Never commit `.env.local`. Only `NEXT_PUBLIC_SITE_URL` is public. Every other value is a secret or server-only setting.

| Name                                                 | What it is for                                                        | Without it                                        |
| ---------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------- |
| `GEMINI_API_KEY`                                     | Google AI key for the plain-English intake                            | AI box switches off, manual form works            |
| `INTAKE_ENABLED`                                     | Set to `false` to switch the AI intake off                            | on by default                                     |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Counters for rate limits and the daily spend cap                      | AI intake and saving switch off (fail closed)     |
| `SUPABASE_URL`                                       | Project address, like `https://xxxx.supabase.co` (no path on the end) | Saving reports and leads switches off             |
| `SUPABASE_SERVICE_KEY`                               | The **secret** key (server only)                                      | same                                              |
| `RESEND_API_KEY`                                     | Sends the report email                                                | Lead is stored, email is skipped, visitor is told |
| `EMAIL_FROM`                                         | Sender, for example `Tokenwise <onboarding@resend.dev>`               | uses that default                                 |
| `NEXT_PUBLIC_SITE_URL`                               | Public address of the site, used in email links                       | uses the request address                          |

### Set up the services (all have free plans)

1. **Supabase:** create a project, open the SQL editor and run `supabase/schema.sql` (it creates the `reports` and `leads` tables, turns on row-level security and grants the server role access). Copy the project address and the secret key.
2. **Upstash:** create a Redis database and copy the REST URL and token.
3. **Gemini:** create a key in Google AI Studio.
4. **Resend:** create an API key. Until you verify a domain, Resend only delivers to the email on your own account.

### Deploy to Vercel

1. Push the repo to GitHub and import it in Vercel (framework: Next.js, no build settings to change).
2. Add the variables above under Settings, Environment Variables. Mark `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`, `SUPABASE_SERVICE_KEY` and `RESEND_API_KEY` as secret.
3. Set `NEXT_PUBLIC_SITE_URL` to your Vercel address and redeploy.

## Decisions

1. **AI only reads the description. Everything with a number is plain code.** The brief asks for AI in one place. Costs, tiers and recommendations are deterministic and tested, so the same input always gives the same answer and nobody has to trust a model with a price. The cost: the intake cannot "understand" a number it was not given, so it shows empty fields as Guessed instead of inventing one.
2. **One quality scale across all providers, and "must stay frontier" means route, not switch.** My first version tiered each provider on its own and recommended a small model for a flagship workload. One shared scale fixed it. If you must stay on a frontier model, the engine keeps it and routes only the easy 60% of requests to a small model. The cost: the tiers are my judgment backed by provider pages, not benchmarks (MODEL_TIERS.md says so).
3. **The server recomputes every saved report.** The browser sends only the form lines. A public page can never show a number somebody typed into a request. The cost: the engine runs twice (browser and server), which is cheap because it is a pure function.
4. **Every guard fails closed, and the AI cap is $1, not $5.** If the counter store or the database is unreachable, the AI and saving switch off instead of running without limits. The assignment allows $5 a day. I stopped at $1 and added a 300-calls-a-day ceiling that alone stays under $5. The cost: on a busy day, visitors reach the cap and use the manual form.
5. **Reports and leads are separate tables.** The public page reads only `reports`, which has no email or company column, so a mistake in the page cannot leak them. The cost: two inserts and a join through the report id when I want to follow up a lead.

## Project documents

- [ARCHITECTURE.md](ARCHITECTURE.md): diagram, data flow, stack, cost bounds, scaling
- [BUILD_LOG.md](BUILD_LOG.md) and [DEVLOG.md](DEVLOG.md): daily log
- [RETRO.md](RETRO.md): bugs, reversed decisions, AI tool use, self-rating
- [TESTS.md](TESTS.md): every test and how to run it
- [PRICING_SOURCES.md](PRICING_SOURCES.md), [MODEL_TIERS.md](MODEL_TIERS.md), [PROMPTS.md](PROMPTS.md)
- [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md), [LANDING_COPY.md](LANDING_COPY.md), [METRICS.md](METRICS.md)

## Known limits

- Resend's free plan emails only the account owner until a domain is verified, so emails to other people will not arrive. The lead is still stored.
- An unknown report id shows the not-found page with HTTP status 200, a limit of streaming pages in this Next.js version.
- Prices were checked in December 2026 and are updated by hand.
