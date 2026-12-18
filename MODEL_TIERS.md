# Task-specific model tiers

Reviewed 2026-12-18. Each row links the evidence used for its six judgments. F = Frontier, B = Balanced, E = Economy, U = Unrated. Unrated covers insufficient evidence or uncertain availability. It never passes a quality floor.

Frontier requires explicit top-end positioning or a leading result in the particular task. Balanced indicates a plausible generalist or a supported specialisation. Economy means a bounded pilot. These are engineering judgments, including transfers between related tasks. They do not establish production equivalence. We do not pool scores across suites, prompting setups or inference budgets.

A strict filter can return no alternatives, especially for chat, extraction, summaries and grounded QA. Retain the baseline as a cost reference without declaring it compliant. This filter considers task quality only. Verify context, features, latency and accuracy before moving traffic.

| Model | Chat | Extraction | Summary | Code | QA | Agents | Evidence and judgment |
|---|---|---|---|---|---|---|---|
| Anthropic · Claude Opus 5 | B | B | B | F | B | B | [Source](https://www.anthropic.com/news/claude-opus-5) Coding and knowledge-work evaluations support a high coding bar. Treat other language work as a generalist transfer. |
| Anthropic · Claude Sonnet 4.6 | B | B | B | B | B | B | [Source](https://www.anthropic.com/news/claude-sonnet-4-6) Instruction following, long-context work and agent planning support general use. SWE-bench results depend on prompt and harness. |
| Anthropic · Claude Haiku 4.5 | B | E | E | B | U | E | [Source](https://www.anthropic.com/news/claude-haiku-4-5) Chat assistants and pair programming are named uses with SWE-bench evidence for coding. Limit other uses to routine instructions and bounded agents. |
| Anthropic · Claude Fable 5.2 | B | B | B | B | B | F | [Source](https://platform.claude.com/docs/en/about-claude/models/overview) Anthropic recommends it for difficult reasoning and long-running agents. Broader text and code uses inherit a generalist assessment. |
| Anthropic · Claude Sonnet 5.5 | B | B | B | B | B | B | [Source](https://platform.claude.com/docs/en/about-claude/models/overview) General-purpose language and tool support with a speed and capability trade-off. No specialist leadership assumed. |
| Anthropic · Claude Haiku 5.5 | E | B | U | U | U | U | [Source](https://platform.claude.com/docs/en/about-claude/models/overview) Anthropic explicitly targets classification and extraction. Routine chat is a limited transfer from short language tasks. |
| OpenAI · gpt-6.3-astra | B | B | B | F | B | B | [Source](https://developers.openai.com/api/docs/models) Flagship reasoning and coding positioning supports the coding tier. Other uses rely on general reasoning and instruction following. |
| OpenAI · gpt-6.2-sol | B | B | B | B | B | B | [Source](https://developers.openai.com/api/docs/models) Everyday workloads, programming and scaled agents are named uses. General language work is an inference from that breadth. |
| OpenAI · gpt-6.1-terra | B | E | B | U | E | B | [Source](https://developers.openai.com/api/docs/models) Writing supports chat and summarisation. Computer use supports agent trials. Extraction and QA need separate factual checks. |
| OpenAI · gpt-6-luna | E | E | E | U | U | U | [Source](https://developers.openai.com/api/docs/models) Focused high-volume work suggests short, bounded text transformations. No evidence here for complex planning or grounded retrieval. |
| Google · Gemini 4 Carbon | B | B | B | F | B | F | [Source](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/) Google highlights complex software engineering and frontier long-horizon agent workflows. Knowledge work supports language trials, without a grounding guarantee. |
| Google · Gemini 4 Neon | B | B | B | F | B | B | [Source](https://ai.google.dev/gemini-api/docs/models) Google describes frontier software engineering and knowledge workflows. Treat unsupported specialisations as generalist transfers. |
| Google · Gemini 3.5 Flash-Lite | E | E | U | U | U | E | [Source](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) Designed for simple extraction and high-volume agent workflows. Limit chat and tool use to short, predictable requests. |
| Mistral · Mistral Large 4 | B | B | B | B | B | B | [Source](https://docs.mistral.ai/models) Agentic coding is a documented strength. Vendor-relative leadership alone does not establish a cross-provider frontier. |
| Mistral · Mistral Small 4 | B | E | E | B | E | E | [Source](https://docs.mistral.ai/models) Instruction, reasoning and coding support general chat and code trials. Treat extraction, compression, grounding and planning as limited transfers. |
| Mistral · Ministral 3 (3B) | E | E | U | U | U | U | [Source](https://docs.mistral.ai/models) Compact generalist listing supports trials on constrained dialogue and simple labels only. Require validation on real inputs. |
| DeepSeek · deepseek-v4-pro | B | B | B | B | B | B | [Source](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro) Max settings report 80.6 SWE Verified, 62.0 CorpusQA 1M and 67.9 Terminal Bench 2.0. Normal API effort may differ. General text tiers are inferred. |
| DeepSeek · deepseek-flash | E | E | U | U | U | U | [Source](https://api-docs.deepseek.com/quick_start/pricing/) JSON output and chat support justify a constrained pilot only. Do not transfer older Flash benchmark scores to the rolling alias. |
| DeepInfra · DeepSeek V4 Pro (DeepInfra) | B | B | B | B | B | B | [Source](https://deepinfra.com/deepseek-ai/DeepSeek-V4-Pro) The hosted model targets advanced reasoning, software and extended tool use. General text capabilities are inferred. Confirm the host's reasoning settings. |
| DeepInfra · DeepSeek V3.2 | B | E | E | B | E | B | [Source](https://deepinfra.com/deepseek-ai/DeepSeek-V3.2) The host describes reasoning and agentic tool use. Chat and programming are adjacent uses. Test labels, compression and factual grounding separately. |
| DeepInfra · DeepSeek V4 Flash 0731 | E | E | E | B | E | B | [Source](https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731) The July checkpoint targets agentic work with a smaller active parameter count. Coding is an adjacent use. Treat general language tasks as bounded pilots. |
| Together · Kimi K3.1 Pro | U | U | U | B | U | B | [Source](https://www.together.ai/models/kimi-k3-1-pro) Together now lists availability and long-horizon software engineering. Coding is a named use. Agentic work is an inference from multi-step engineering, so check tool reliability. |
| Together · Muse Spark Open 816B A42B | B | U | U | U | B | B | [Source](https://www.together.ai/models/muse-spark-open) Hosted model description covers browsing and multi-agent planning. Conversation and retrieval are adjacent uses. Verify citation accuracy. |
| Together · Qwen3.5 9B | B | E | E | U | E | E | [Source](https://huggingface.co/Qwen/Qwen3.5-9B) Model card reports IFEval 91.5, LongBench v2 55.2 and BFCL-V4 66.1. Instruction following supports chat. Limit longer contexts and tools to pilots. |

## Quality floors and pilot checks

- Must stay frontier — eligible model counts in table order: 0, 0, 0, 4, 0, 2.
- Good enough is fine — eligible model counts in table order: 17, 12, 12, 16, 12, 16.
- Cheapest that works — eligible model counts in table order: 23, 22, 18, 16, 17, 20.

Frontier accepts F. Good enough accepts F or B. Cheapest accepts F, B or E.

- Chat — Compare instruction adherence and tone on representative conversations.
- Classification / extraction — Measure schema validity and recall for rare labels on a labelled sample.
- Summarisation — Check factual consistency and omitted decisions against the source text.
- Code generation — Run repository tests and review generated changes for regressions.
- RAG / Q&A — Check whether each answer is supported by its cited passages.
- Agentic / multi-step — Replay tool calls in a sandbox and compare end-to-end task completion.
