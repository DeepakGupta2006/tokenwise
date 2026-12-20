# Metrics

Tokenwise is a lead-generation tool that a team uses a few times a year, when a bill jumps or a new model launches. Daily active users would reward the wrong thing, so every number below is about reports and leads.

## North Star: qualified leads per week

A **qualified lead** is a saved report with an email address that shows at least $1,000 a month of savings. It is the number that matters to Meterline, because it is the pool the sales calls come from. It is also hard to fake: a visitor has to describe a real workload, see a result worth acting on, and give an email address.

Counting visits alone would reward the wrong audience (hobbyists with $20 bills), so I count only reports above the engine's own threshold for suggesting a call.

## Three input metrics that drive it

1. **Visit to finished report rate.** Of the people who arrive, how many see a result. It tells me whether the form and the plain-English intake are easy enough. Target: 40%.
2. **Result to email rate for qualified reports.** Of the reports above $1,000 a month, how many leave an email. It tells me whether the offer after the result is credible. Target: 10%.
3. **Share loop: new visits per shared report.** For each share link created, how many visits come from `/r/<id>` pages. It tells me if the growth loop works without my effort. Target: at least 0.3.

## What I would instrument first

Today the database stores saved reports and leads, so I can count reports, emails and the savings on each. I cannot yet count visits, finished calculations or visits from shared links. First I would add a small `events` table in my own database (no third-party script, so privacy and Lighthouse stay as they are) with five events: `page_view`, `intake_used`, `results_shown`, `share_created` and `report_view` with the referrer. A single query over it gives all three input metrics and the North Star. Then: calls booked per lead, with a tagged booking link per report.

## What number would make me change direction

- **Fewer than 5% of finished reports show over $1,000 a month of savings after 500 reports.** My audience is too small. I would stop broad posting and go to teams with larger bills (engineering leads at Series A companies), or move the call threshold.
- **Under 3% of qualified reports leave an email.** The offer is wrong. I would test a different call to action, such as a free review of the invoice instead of a "call with Meterline".
- **Under 0.1 visits per shared report after 100 share links.** The share page is not worth passing on. I would redesign the preview image and the page headline before spending any time on distribution.
- **Many reports, but nearly all show "already efficient".** The tool works but there is no pain in this audience, and I would look for a new one before building anything else.
