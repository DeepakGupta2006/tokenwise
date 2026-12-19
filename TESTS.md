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

## src/lib/workload/workload.test.ts (14 tests, form, saved data and number format)

| Area | Test | What it covers |
| --- | --- | --- |
| Form validation | typed text becomes engine input | percentages become shares (50 becomes 0.5) |
| Form validation | thousands separators | "50,000" and " 1 500 " are read as numbers |
| Form validation | empty, text, negative, fractional counts | each bad field gets its own message |
| Form validation | percentages and volumes out of range | 150, -1 and 99,999,999,999,999 are rejected |
| Form validation | unknown model | a model not in the price table is rejected |
| Saved data | round trip | what is saved is read back unchanged |
| Saved data | nothing, broken JSON, wrong shape | returns null, so the page starts fresh instead of crashing |
| Saved data | wrong version, empty list, too many lines | returns null |
| Saved data | bad task, unknown model, repeated ids | returns null |
| Form to engine | valid lines | 50,000 requests at $8 / $40 per 1M gives $1,400, checked by hand |
| Form to engine | one invalid line | no result, and the error points at the right line |
| Form to engine | several lines | totals are the sum of the lines |
| Money format | whole dollars for big amounts, cents for small | $1,235 and $12.30 |
| Money format | never -$0.00 or NaN | tiny negatives and NaN show $0.00 |

## src/lib/intake/intake.test.ts (30 tests, validating the AI answer, form text, prompt)

| Area | Test | What it covers |
| --- | --- | --- |
| Validating LLM output | matches the schema | a correct answer passes |
| Validating LLM output | code fence | JSON wrapped in a code fence is still read |
| Validating LLM output | not JSON | plain text is rejected |
| Validating LLM output | more than 10 workloads | rejected |
| Validating LLM output | which field was wrong | the error names the field |
| Form text | answer to form text | unknown values become empty fields, not zeros |
| Guessed marks | figure traced to the text | stays marked as read |
| Guessed marks | "nightly" times 30 | a real period is accepted |
| Guessed marks | figure the text never said | demoted to guessed |
| Guessed marks | percentages | guessed unless the person gave one |
| Guessed marks | notes, k / m / comma suffixes, straight copy | traceability rules |
| Safety of input | angle brackets, control characters | removed so the text cannot close our wrapper tag |
| Prompt | model list, data-not-instructions rule | rendered prompt lists every priced model |
| Prompt | model named but no numbers | prompt asks for a draft with empty volumes instead of nothing |
| Prompt | PROMPTS.md | shows the exact prompt that is sent |
| Schema | JSON schema sent to Gemini | stays simple (no limits Gemini refuses); Zod still rejects unknown models, negatives and over 100 |

## src/lib/intake/run.test.ts (27 tests, the intake pipeline and spend cap)

| Area | Test | What it covers |
| --- | --- | --- |
| Happy path | draft returned | one model call, real cost recorded |
| Happy path | text wrapped and instructions sent | visitor text is data |
| Privacy | logs | visitor text is never logged |
| Fail closed | counter store down | AI switches off, nothing is called |
| Fail closed | production without Redis | no store, AI switches off |
| Rate limits | per address (10 min and per day) | one address cannot use up the limit of others |
| Spend cap | daily call count and daily dollars | everyone stopped, reservation handed back |
| Spend cap | production cap under $5 a day | assignment ceiling checked in code |
| Bad answers | not JSON, unknown model id | ignored, cost still counted |
| Bad answers | no workload in the text | clear message |
| Errors | model error, timeout | clear message, technical reason only in the log |
| Cost math | micro-dollars | no rounding drift, reservation above a normal call |
| Stores | memory and Upstash | add, subtract, expiry, authenticated pipeline, error reply throws |

## src/lib/reports/reports.test.ts (21 tests, saving reports, public view, offers)

| Area | Test | What it covers |
| --- | --- | --- |
| Ids | 10 characters, all different | 500 ids are unique and pass the check |
| Ids | rejects anything we could not make | empty, short, capitals, quotes and SQL text are refused before any database call |
| Building | engine runs on the server | saved savings equal the engine's own result, annual is 12 times monthly |
| Building | bad value, zero cost | refused with a clear message |
| Public view | only models, volumes and savings | an email or company in the row never reaches the public view |
| Public view | not a report | null, missing fields and wrong types return null |
| Saving | stores the row | the row has no email or company column |
| Saving | browser numbers ignored | extra fields such as a claimed saving are refused |
| Saving | bad lines, 0 or 11 lines | refused, nothing stored |
| Limits | per address per hour, daily total | one address cannot use up the limit of others |
| Fail closed | no database, no store, store error | saving switches itself off with a 503 |
| Errors | insert refused | clear message, 502 |
| Loading | found, unknown, bad id, database error | only a real report is shown |
| Offers | call / alerts / save | over $1,000 offers a call, efficient or nothing to save offers price alerts, else a plain save |

## src/lib/leads/leads.test.ts (23 tests, lead form, email, database client)

| Area | Test | What it covers |
| --- | --- | --- |
| Validation | email alone, trimmed and lowercased | optional fields may be empty |
| Validation | bad email, long company, unknown role or band, extra field, unknown report | all rejected |
| Saving | stores the lead, emails the link | the link points to the report, and the row records that it was emailed |
| Saving | email fails, or no email key | the lead is still kept and the visitor is told |
| Saving | unknown report | 404, nothing stored |
| Bots | hidden field filled in | looks like success, nothing stored or sent |
| Limits | per address, per email, daily email cap | emails stop at the cap but leads are still kept |
| Fail closed | no database, store error | switched off |
| Privacy | error messages | never repeat what the visitor typed |
| Email | subject, link, escaping | no savings promised under $50, visitor email never in the body |
| Email | Resend request | one authenticated request, throws when refused |
| Database | insert and read | service key header, exact match filter |
| Database | error reason | only Supabase code and message in the error, never the row |
| Database | pasted path | a "/rest/v1" or trailing slash after the project address is ignored |
| Database | key types | new secret keys go in the apikey header only, old JWT keys also as Bearer |

## src/lib/http.test.ts (4 tests, request helpers)

| Test | What it covers |
| --- | --- |
| address hash | a short one-way hash, never the address |
| reading JSON | refuses other websites, big bodies and non-JSON |
| public link base | uses the configured site address, ignores a non-http value |
| save limits | real limits in production | per-address limits are loosened only outside production, daily totals never |

Total: 140 tests, all passing.
