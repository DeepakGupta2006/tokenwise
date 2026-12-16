# Tests

Run everything with:

```bash
npm test
```

Tests use Vitest. CI runs them on every push (see `.github/workflows/ci.yml`).

## src/lib/engine/analyze.test.ts (18 tests, cost engine)

The engine tests use a small made-up price table (Big, Mid, Small, Tiny) so every expected number can be checked by hand.

| Area | Test | What it covers |
| --- | --- | --- |
| Current cost | matches a hand calculation | 1,000 requests at $10 / $40 per 1M tokens gives exactly $30 |
| Current cost | is zero, not NaN, with no requests | zero volume gives zero cost and finite lever savings |
| Downgrade | picks the cheapest model that meets the tier | good-enough chat picks Mid, not the cheaper Tiny model |
| Downgrade | allows a small model for easy tasks | classification can use the cheapest small model |
| Downgrade | never changes the model at frontier quality | frontier code keeps the current model |
| Downgrade | routes 60% of easy requests for frontier chat | 40% of cost stays on Big, 60% moves to Tiny ($12.18) |
| Downgrade | keeps a model that is already cheapest | no switch, no negative saving |
| Caching | prices caching on the recommended model | cache rates of the NEW model are used ($6.215), not the old one |
| Batch | gives no saving when nothing is batchable | batchable share 0 gives 0 saving |
| Batch | applies the discount to the batchable share only | 50% batchable at 50% off gives $5.25 |
| Committed | takes exactly 20% off what is left | final cost is 0.8 times the cost after batch |
| No double counting | lever savings add up to current minus final | holds for every task and quality; costs never rise at any step |
| Workload | adds up lines, annual is 12 months | totals equal the sum of lines |
| Workload | under $50 a month says already efficient | flag set, no call suggested |
| Workload | over $1,000 a month suggests the call | flag set |
| Bad input | rejects an unknown model | throws a clear error |
| Bad input | rejects shares outside 0 to 1 and negatives | throws RangeError |
| Real prices | finite and never higher for every model, task and quality | runs the engine on the real price table |

## src/lib/data/models.test.ts (3 tests, price table)

| Test | What it covers |
| --- | --- |
| prices, https source and date | every model has positive prices, an https source URL and a YYYY-MM-DD date |
| unique ids | no two models share an id |
| cache and batch fields | cache read price is not above the input price; batch discount is between 0 and 1 |

## Still to add

- At least 2 tests for validating LLM intake output (Day 4): valid output passes; wrong model name, negative number, missing field and non-JSON output are rejected.
