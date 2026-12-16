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
- Batch: about half of Standard rates — https://developers.openai.com/api/docs/pricing — checked 2026-12-16
- Note: gpt-5.4-nano ($0.20 / $0.02 cached / $1.25) is smaller by name, but gpt-6-luna is cheaper, so luna is the "small" model here.

## Google (Gemini API, paid tier)
Source: https://ai.google.dev/gemini-api/docs/pricing
- gemini-3.1-pro-preview (prompts up to 200k): input $2.00 / output $12.00 / context caching $0.20 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- gemini-3.5-flash: input $1.50 / output $9.00 / context caching $0.15 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- gemini-3.1-flash-lite (text): input $0.25 / output $1.50 / context caching $0.025 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch: 50% of Standard for all three — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Context caching also has a storage fee per 1M tokens per hour (not modelled yet).
- TO VERIFY: the page lists newer Flash models and some dated price changes around 2026-12-01; confirm these three rows against the live page.

## Mistral
Source: https://docs.mistral.ai/models/pricing
- Mistral Large 3: input $0.5 / cached input $0.05 / output $1.5 — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- Mistral Medium 3.5: input $1.5 / cached input $0.15 / output $7.5 — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- Mistral Small 4: input $0.15 / cached input $0.015 / output $0.6 — https://docs.mistral.ai/models/pricing — checked 2026-12-16
- Batch: the pricing page states no batch discount, so none is modelled.
- Note: Medium 3.5 costs more than Large 3, so price order does not match name order.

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
