# Unit economics

Every input here is an assumption, not a measurement. Meterline is fictional, so its real margins are unknown to me.

## What a converted customer is worth

**Assumptions.**

- A converted team routes about **$3,000 a month at list price** through Meterline.
- Meterline sells that capacity at 20% off list, so the customer pays **$2,400 a month** (**$28,800 a year**).
- Meterline buys committed capacity from providers at about 32% off list, so its cost is $2,040 a month.
- **Gross profit: $360 a month** (12% of list, 15% of revenue).
- A customer stays on average 18 months.

**Lifetime gross profit (LTV) = $360 x 18 = $6,480.**

## Cost per report from the funnel

I use this funnel, per 1,000 finished reports:

| Step | Rate | Count |
| --- | --- | --- |
| Reports showing over $1,000 a month of savings | 15% | 150 |
| Call booked from those | 12% | 18 |
| Call becomes a paying customer | 25% | 4.5 |

So **report to customer is 0.45%**, about 1 customer per 222 reports.

Sales calls: 30 minutes at $50 an hour is $25, so 18 calls cost $450 for 4.5 customers, or **$100 per customer**. The AI intake costs under one cent per use, so I do not count it.

**Break-even.** A healthy business wants LTV:CAC of at least 3:1, so the most I can spend to win a customer is $6,480 / 3 = **$2,160**. Minus $100 of call time, the acquisition budget is **$2,060 per customer**, or **$9.27 per finished report** ($2,060 x 0.0045).

## CAC by channel (from GTM.md)

No paid budget, so cost is my time at $30 an hour.

| Channel | Time | Reports | Cost per report | Cost per customer (÷ 0.0045, + $100) | Verdict |
| --- | --- | --- | --- | --- | --- |
| Show HN launch | 8 h = $240 | 40 | $6.00 | $1,433 | Profitable |
| X thread + blog post | 12 h = $360 | 30 | $12.00 | $2,767 | Over budget |
| Forum answers (Reddit etc.) | 10 h = $300 | 20 | $15.00 | $3,433 | Over budget |
| Meterline price index (only Meterline can do it) | 20 h = $600 | 60 | $10.00 | $2,322 | Slightly over, improves as editions repeat |

Only the launch clearly pays back. I would stop forum answers unless they convert better than average, and treat the blog and index as repeating assets whose cost per report falls with every share.

## Conversion rates needed

The budget is about $9 per finished report, so a report-to-customer rate of **0.45%** is the minimum for the cheapest channels. A channel that costs $15 a report (forum answers) would need **0.75%** to break even, for example 20% over $1,000, 15% booking a call and 25% closing. Nothing in my funnel supports that, so I would not spend more time there.

## What must be true for $1M ARR in 18 months

ARR here is contract revenue. $1,000,000 / $28,800 = **35 active customers**. With 18-month lifetime, about 40 customers acquired in total.

At 0.45% report to customer, 40 customers need about **8,900 finished reports** in 18 months, roughly 500 a month on average, and nearer 1,200 a month by the second half if growth is gradual. That is plausible only if:

1. The audience stays right: at least 15% of reports show over $1,000 a month of savings.
2. At least 12% of those book a call, which depends on the offer being credible.
3. A quarter of calls close, and customers actually move traffic, not just get a quote.
4. Meterline really can buy capacity near 32% off list. At a 20% discount, the margin would be much smaller and this whole model breaks.
5. The share loop works: at least 30% of new reports come from shared links, so the channel cost falls over time.

If any one of these is half as good as assumed, I would need twice the reports (about 17,800) for the same 35 customers, which 18 months of free channels will not give.
