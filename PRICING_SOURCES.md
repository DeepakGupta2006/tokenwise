# Pricing sources

Every price used by the cost engine, with the official page and the date checked.
All prices are USD per 1M tokens. Pages were read on 2026-12-16 (some through a stored copy dated 2026-12-14; re-open each page and confirm before submitting).

## Anthropic

Source: https://platform.claude.com/docs/about-claude/pricing

- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-16
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-16
- Claude Haiku 5.5 (prompts up to 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-16
- Prompt caching (5-minute write / read): Fable 5.2 write $10 / read $0.20; Sonnet 5.5 write $2.50 / read $0.10; Haiku 5.5 write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-16
- Batch API: 50% off input and output; the page says caching multipliers stack with it — https://platform.claude.com/docs/about-claude/pricing — checked 2026-12-16

## OpenAI

Source: https://developers.openai.com/api/docs/pricing (Standard, short context up to 272K input)

- gpt-6.3-astra: input $8.00 / cached input $0.40 / output $40.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- gpt-6.1-terra: input $1.00 / cached input $0.05 / output $5.00 — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- gpt-6-luna: input $0.10 / cached input $0.01 / output $0.50 — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Prompt caching (30-minute write): gpt-6.3-astra $10.00, gpt-6.1-terra $1.25, gpt-6-luna $0.125 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Batch: about half of Standard rates — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Not modelled: 12-hour cache write prices, and background-request discounts of 30–40% below Standard.
- Note: gpt-5.4-nano ($0.20 / $0.02 cached / $1.25) is smaller by name, but gpt-6-luna is cheaper, so luna is the "small" model here.

## Google (Gemini API, paid tier)

Source: https://aistudio.google.com/docs/pricing (ai.google.dev/gemini-api/docs/pricing redirects here)

- Gemini 4 Carbon: input $4.00 / output $20.00 / context caching read $0.20 — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 4 Hydrogen: input $1.50 / output $7.50 / context caching read $0.075 — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 / context caching read $0.03 — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Batch: 50% of Standard — https://aistudio.google.com/docs/pricing — checked 2026-12-16
- Not modelled: caching storage fees per hour. From 2027-01-12 cache writes on Gemini 4 models cost 1.25x the input rate (not modelled yet).
- Gemini 4 Neon ($3.00 / $15.00) sits between Carbon and Hydrogen; Gemini 3.8 Flash and 3.6 Flash ($0.75 / $3.75 until 2026-12-31, then double) were left out.

## Mistral

Sources: https://docs.mistral.ai/inference/pricing (prices, USD view); https://mistral.ai/en/pricing (batch discount)

- Mistral Large 4: input $0.7 / cached input $0.07 / output $2.1 — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.6 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
- Ministral 3 (3B): input $0.1 / output $0.1 (no cached price listed) — https://docs.mistral.ai/inference/pricing — checked 2026-12-16
  - Confirmed again on the model's own page on 2026-12-17: https://docs.mistral.ai/models/ministral-3-3b-25-12 shows input $0.1 and output $0.1 per 1M tokens (USD view).
- Batch: Mistral's pricing page says batch processing reduces the price by 50% — https://mistral.ai/en/pricing — checked 2026-12-16
- The old URL docs.mistral.ai/models/pricing returns "Page not found", so older numbers (Large 3, Medium 3.5) are not used.

## DeepSeek

Source: https://api-docs.deepseek.com/quick_start/pricing

- deepseek-v4-pro, PEAK: input cache miss $1.32 / cache hit $0.044 / output $3.96 (off-peak is half) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- deepseek-flash, PEAK: input cache miss $0.30 / cache hit $0.006 / output $1.20 (off-peak is half) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Peak hours: 01:00–04:00 and 06:00–10:00 UTC, Monday to Friday. We use peak rates as a conservative assumption.
- Only two models are priced here, so there is no separate mid-tier model for DeepSeek.

## Open-weight on a hosted provider (Together AI, Meta models)

Source: https://docs.together.ai/docs/serverless/models

- Meta Muse Spark Open 816B A42B: input $1.25 / cached input $0.15 / output $4.25 — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- Meta Muse Glimmer 30B: input $0.35 / cached input $0.04 / output $1.50 — https://docs.together.ai/docs/serverless/models — checked 2026-12-16
- The page lists no batch discount. No Llama models appeared in Together's chat table. Groq's public Llama prices were removed (now "Contact Sales"), so Groq is not used.
- TO DO: optionally add a third (mid-size) open-weight model from this page.
