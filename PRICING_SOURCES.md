# Standard text pricing

USD per million tokens, uncached, excluding batch, storage, tools and regional charges. Estimates compare equal token counts, without capability or context checks. OpenAI uses the short-context standard rate because the calculator caps combined tokens at 200,000, below the 272,000 input threshold.

## Anthropic

- Claude Opus 5: input $5 / output $25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 (above 100000 input tokens): input $0.5 / output $2.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19

## OpenAI

- gpt-6.3-astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.2-sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.1-terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6-luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19

## Google

- Gemini 4 Carbon: input $4 / output $20 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 4 Neon: input $3 / output $15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19

## Mistral

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Ministral 3 (3B): input $0.1 / output $0.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19

## DeepSeek

[Direct model list](https://api-docs.deepseek.com/api/list-models) · [Release notes](https://api-docs.deepseek.com/updates/).

Only two distinct direct models listed. Legacy Flash names are aliases. Peak hours are weekdays 01:00–04:00 and 06:00–10:00 UTC excluding Chinese public holidays. Default peak share is 100%.

- deepseek-v4-pro (peak): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-v4-pro (off-peak): input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-flash (peak): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-flash (off-peak): input $0.15 / output $0.6 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19

## DeepInfra

Hosted DeepSeek options, in descending standard input price. Pro, V3.2 and Flash 0731 are separate model choices. These are DeepInfra rates. Direct peak hours do not apply.

- DeepSeek V4 Pro (DeepInfra): input $1.3 / output $2.6 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19
- DeepSeek V3.2: input $0.26 / output $0.38 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19
- DeepSeek V4 Flash 0731: input $0.06 / output $0.18 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19

## Together

- Kimi K3.1 Pro: input $2 / output $10 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Muse Spark Open 816B A42B: input $1.25 / output $4.25 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Qwen3.5 9B: input $0.17 / output $0.25 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19

## Optimisation rates

USD per million tokens. Batch prices are standalone. Cache writes include the base input price. DeepSeek writes represent ordinary misses. The 20% Meterline scenario is the fictional assignment assumption.

### Calculation assumptions

The baseline uses uncached list prices. Enter the shared prefix that qualifies for caching and the observed hit rate on synchronous calls. We allow one cold miss per workload, subtract write premiums and show zero savings when writes outweigh reads. Automatic writes can increase actual costs above the baseline. OpenAI assumes the default 30-minute lifetime and eligible visible tokens.

For direct DeepSeek calls, the estimate assumes the same peak share for hits and misses. Hosted DeepSeek rates have no time multiplier. Mistral Large 4 prefixes are rounded down to whole 64-token blocks. We compare caching alone against batching all eligible calls with caching on the remainder. No call receives both discounts.

### Published rates

- Claude Opus 5 prompt caching (5 min): write $6.25 / read $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Opus 5 batch: input $2.5 / output $12.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 4.6 prompt caching (5 min): write $3.75 / read $0.3 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 4.6 batch: input $1.5 / output $7.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 4.5 prompt caching (5 min): write $1.25 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 4.5 batch: input $0.5 / output $2.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Fable 5.2 prompt caching (5 min): write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Fable 5.2 batch: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5 prompt caching (5 min): write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Sonnet 5.5 batch: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 prompt caching (5 min): write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 batch: input $0.05 / output $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 above 100k input prompt caching (5 min): write $0.625 / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- Claude Haiku 5.5 above 100k input batch: input $0.25 / output $1.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-19
- gpt-6.3-astra prompt caching (30 min): write $10 / read $0.4 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.3-astra batch: input $4 / output $20 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.2-sol prompt caching (30 min): write $2.5 / read $0.1 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.2-sol batch: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.1-terra prompt caching (30 min): write $1.25 / read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6.1-terra batch: input $0.5 / output $2.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6-luna prompt caching (30 min): write $0.125 / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- gpt-6-luna batch: input $0.05 / output $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-19
- Gemini 4 Carbon prompt caching (implicit): write $4 / read $0.2 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 4 Carbon batch: input $2 / output $10 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 4 Neon prompt caching (implicit): write $3 / read $0.15 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 4 Neon batch: input $1.5 / output $7.5 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Gemini 3.5 Flash-Lite batch: input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19
- Mistral Large 4 prompt caching (64-token blocks): write $0.7 / read $0.07 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral Large 4 batch: input $0.35 / output $1.05 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Mistral Small 4 batch: input $0.075 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- Ministral 3 (3B) batch: input $0.05 / output $0.05 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-19
- deepseek-v4-pro peak prompt caching (automatic): write $1.32 / read $0.044 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-v4-pro off-peak prompt caching (automatic): write $0.66 / read $0.022 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-flash peak prompt caching (automatic): write $0.3 / read $0.006 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- deepseek-flash off-peak prompt caching (automatic): write $0.15 / read $0.003 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-19
- DeepSeek V4 Pro (DeepInfra) prompt caching (measured hits only): write $1.3 / read $0.1 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19
- DeepSeek V3.2 prompt caching (measured hits only): write $0.26 / read $0.13 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19
- DeepSeek V4 Flash 0731 prompt caching (measured hits only): write $0.06 / read $0.015 per 1M tokens — https://deepinfra.com/deepseek — checked 2026-12-19
- Kimi K3.1 Pro prompt caching (measured hits only): write $2 / read $0.2 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19
- Muse Spark Open 816B A42B prompt caching (measured hits only): write $1.25 / read $0.15 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-19

### Exclusions

Gemini 3.5 Flash-Lite explicit caching costs $0.03 per million read tokens plus $1 per million stored tokens per hour. No cache savings are credited without storage duration and eligible reuse. Mistral Small 4, Ministral 3 (3B) and Qwen3.5 9B have no verified read rate here. No batch savings are credited for DeepSeek, DeepInfra or the selected Together models.
Source: https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-19

### Eligibility and discount references

- Anthropic — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-19
- OpenAIBatch — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-19
- OpenAI — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-19
- DeepSeek — https://api-docs.deepseek.com/guides/kv_cache/ — checked 2026-12-19
- Google — https://ai.google.dev/gemini-api/docs/caching — checked 2026-12-19
- Together — https://docs.together.ai/docs/batch-inference — checked 2026-12-19
- MistralCache — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-19
- Mistral — https://docs.mistral.ai/resources/faq — checked 2026-12-19
