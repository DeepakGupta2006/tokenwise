# Model tiers

The cost engine only recommends a switch when the new model meets the quality tier the user asks for. This file explains the tiers and where each model sits.

## How tiers are used

| Tier | Meaning | Used when |
| --- | --- | --- |
| 1 (flagship) | Frontier quality | The user says "must stay frontier". The engine keeps the model and may route easy requests. |
| 2 (mid) | Strong general model | "Good enough" for chat, code, RAG and agentic work. |
| 3 (small) | Good for simple work | "Cheapest" for any task, and "good enough" for easy tasks (classification, summarisation). |

## Which tiers are allowed for each task type

This is exactly what the engine does (`maxTierAllowed` in `src/lib/engine/pricing.ts`). The task type decides how low a tier is acceptable when the user says "good enough".

| Task type | Must stay frontier | Good enough is fine | Cheapest that works | Routed 60% to a small model (only when frontier is required) |
| --- | --- | --- | --- | --- |
| Classification / extraction | tier 1 only | tier 1 to 3 | tier 1 to 3 | yes |
| Summarisation | tier 1 only | tier 1 to 3 | tier 1 to 3 | yes |
| Chat | tier 1 only | tier 1 to 2 | tier 1 to 3 | yes |
| RAG / Q&A | tier 1 only | tier 1 to 2 | tier 1 to 3 | yes |
| Code generation | tier 1 only | tier 1 to 2 | tier 1 to 3 | no |
| Agentic / multi-step | tier 1 only | tier 1 to 2 | tier 1 to 3 | no |

Reasoning: classification and summarisation are bounded tasks that small models do well, so a small model is allowed even at "good enough". Chat and RAG need more general ability, so the floor is tier 2. Code and agentic work fail in expensive ways when a model loses the thread, so I never route them to a small model and the floor at "good enough" is tier 2. These rules are my judgment. They are not benchmark results.

Tiers are ONE scale across all providers. A provider's second-best model is not automatically tier 2: it is placed by quality, not by where it sits in that provider's price range.

## Placements

| Model | Tier | Why | Public source |
| --- | --- | --- | --- |
| Claude Fable 5.2 | 1 | Anthropic's top publicly available model, priced as a flagship | https://platform.claude.com/docs/about-claude/pricing |
| gpt-6.3-astra | 1 | OpenAI's flagship in the GPT-6 line | https://developers.openai.com/api/docs/pricing |
| Gemini 4 Carbon | 1 | Google's top Gemini 4 model | https://aistudio.google.com/docs/pricing |
| Claude Sonnet 5.5 | 2 | Anthropic's general-purpose model | https://platform.claude.com/docs/about-claude/pricing |
| gpt-6.1-terra | 2 | Mid-priced GPT-6 model | https://developers.openai.com/api/docs/pricing |
| Gemini 4 Hydrogen | 2 | Middle of the Gemini 4 line | https://aistudio.google.com/docs/pricing |
| Mistral Large 4 | 2 | Mistral's largest model, priced well below the flagships | https://docs.mistral.ai/inference/pricing |
| deepseek-v4-pro | 2 | DeepSeek's larger model | https://api-docs.deepseek.com/quick_start/pricing |
| Meta Muse Spark Open 816B (Together) | 2 | Largest open-weight model in the table | https://docs.together.ai/docs/serverless/models |
| Claude Haiku 5.5 | 3 | Anthropic's smallest model | https://platform.claude.com/docs/about-claude/pricing |
| gpt-6-luna | 3 | Cheapest model in the GPT-6 line | https://developers.openai.com/api/docs/pricing |
| Gemini 3.5 Flash-Lite | 3 | Google's smallest text model | https://aistudio.google.com/docs/pricing |
| Mistral Small 4 | 3 | Mistral's small model | https://docs.mistral.ai/inference/pricing |
| Ministral 3 (3B) | 3 | Smallest Mistral model | https://docs.mistral.ai/inference/pricing |
| deepseek-flash | 3 | DeepSeek's fast, cheap model | https://api-docs.deepseek.com/quick_start/pricing |
| Meta Muse Glimmer 30B (Together) | 3 | Small open-weight model | https://docs.together.ai/docs/serverless/models |

## Honest note

These placements are my judgment. The "Public source" column links to each provider's own page that lists the model and its price, so you can see how the provider names and prices it (flagship, mid or small). That supports the placement but does not prove it: a provider's own naming is not an independent quality measurement.

I have not yet backed the tiers with benchmark data. To check a placement, compare the models on an independent leaderboard such as LMArena (https://lmarena.ai/leaderboard) or on the benchmark results in each model card. If a model clearly belongs in another tier, change `tier` in `src/lib/data/models.ts` and move its row here, with the link to the evidence.

The tier boundaries are also a simplification. "Mid" covers models that are noticeably different from each other, so the engine treats every tier-2 model as good enough for the same work.
