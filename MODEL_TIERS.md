# Model tiers

The cost engine only recommends a switch when the new model meets the quality tier the user asks for. This file explains the tiers and where each model sits.

## How tiers are used

| Tier | Meaning | Used when |
| --- | --- | --- |
| 1 (flagship) | Frontier quality | The user says "must stay frontier". The engine keeps the model and may route easy requests. |
| 2 (mid) | Strong general model | "Good enough" for chat, code, RAG and agentic work. |
| 3 (small) | Good for simple work | "Cheapest" for any task, and "good enough" for easy tasks (classification, summarisation). |

Tiers are ONE scale across all providers. A provider's second-best model is not automatically tier 2: it is placed by quality, not by where it sits in that provider's price range.

## Placements

| Model | Tier | Why | Public source |
| --- | --- | --- | --- |
| Claude Fable 5.2 | 1 | Anthropic's top publicly available model, priced as a flagship | TODO: add link |
| gpt-6.3-astra | 1 | OpenAI's flagship in the GPT-6 line | TODO: add link |
| Gemini 4 Carbon | 1 | Google's top Gemini 4 model | TODO: add link |
| Claude Sonnet 5.5 | 2 | Anthropic's general-purpose model | TODO: add link |
| gpt-6.1-terra | 2 | Mid-priced GPT-6 model | TODO: add link |
| Gemini 4 Hydrogen | 2 | Middle of the Gemini 4 line | TODO: add link |
| Mistral Large 4 | 2 | Mistral's largest model, priced well below the flagships | TODO: add link |
| deepseek-v4-pro | 2 | DeepSeek's larger model | TODO: add link |
| Meta Muse Spark Open 816B (Together) | 2 | Largest open-weight model in the table | TODO: add link |
| Claude Haiku 5.5 | 3 | Anthropic's smallest model | TODO: add link |
| gpt-6-luna | 3 | Cheapest model in the GPT-6 line | TODO: add link |
| Gemini 3.5 Flash-Lite | 3 | Google's smallest text model | TODO: add link |
| Mistral Small 4 | 3 | Mistral's small model | TODO: add link |
| Ministral 3 (3B) | 3 | Smallest Mistral model | TODO: add link |
| deepseek-flash | 3 | DeepSeek's fast, cheap model | TODO: add link |
| Meta Muse Glimmer 30B (Together) | 3 | Small open-weight model | TODO: add link |

## Honest note

These placements are my judgment from each provider's own naming and price position. They are not yet backed by benchmark data. Before submitting, replace each "TODO: add link" with a public source: the provider's model docs page, the LMArena leaderboard, or a published benchmark (for example MMLU or HumanEval results from the model card). Where a placement stays a judgment call, say so in that row. Move a model between tiers if its benchmark results say it belongs elsewhere (the tier lives in `src/lib/data/models.ts`).
