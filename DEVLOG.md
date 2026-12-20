# Devlog

The full daily log, in the format the assignment asks for, is in [BUILD_LOG.md](./BUILD_LOG.md). This file is the short version: one line a day, and what I would tell a teammate who joined on Day 4.

| Day | Date | Hours | What happened |
| --- | --- | --- | --- |
| 1 | 15 Dec | 4 | Created the Next.js app, the repo and the CI workflow. Built the price table for six providers, each with a source link and a checked date. |
| 2 | 16 Dec | 4 | Built the cost engine as pure functions (model change, caching, batch, committed discount, in that order) and 18 tests that prove savings are never counted twice. Moved all models onto one shared quality scale. |
| 3 | 17 Dec | 3 | Built the workload form and the results page: headline savings, lever chart, per-line table, cheapest options. Added the "already efficient" and "worth a call" cases. |
| 4 | 18 Dec | 4 | Added the plain-English intake with Gemini. Hit the "too many states" schema error on the first real call and fixed it with a simpler schema and strict Zod checks in code. Added the spend cap and rate limits. |
| 5 | 19 Dec | 4 | Added saving and sharing: server-side recalculation, Supabase storage, a public report page with a generated preview image, lead capture and a Resend email. Fixed a wrong Supabase URL and a 429 lockout from my own limits. |
| 6 | 20 Dec | 3+ | Deployed and checked everything live (PageSpeed 100 on all four mobile scores). Wrote the architecture, retro, GTM, unit economics, metrics and landing copy documents. Added a home page headline and FAQ. Recorded the demo video, took the screenshots and held customer conversations. |

## What I would tell a teammate

- **The engine is the product.** Everything with a number is plain code in `src/lib/engine`, covered by tests. The AI only turns text into draft lines, and a person reviews them.
- **Every external service fails closed.** If Upstash or Supabase is down, the AI intake and saving switch off. The calculator itself keeps working with no server.
- **Secrets stay on the server.** The only public variable is `NEXT_PUBLIC_SITE_URL`.
- **Test the real service once.** Mocks passed on Day 4 and the real Gemini call still failed.
