import { tasks, qualities } from "./baseline.ts";

export const reviewed = "2026-12-18";
export const tiers = ["Unrated", "Economy", "Balanced", "Frontier"] as const;
export type Tier = typeof tiers[number];
type Profile = {
  scores: readonly [Tier,Tier,Tier,Tier,Tier,Tier];
  source: string;
  rationale: string;
};
const [U,E,B,F] = tiers;
const claude = "https://platform.claude.com/docs/en/about-claude/models/overview";
const openai = "https://developers.openai.com/api/docs/models";
const gemini = "https://ai.google.dev/gemini-api/docs/models";
const mistral = "https://docs.mistral.ai/models";

// Columns follow the task selector. Tests lock this ordering and catalog coverage.
// These are screening judgments. Do not infer a tier from price or parameter count.
export const profiles: Readonly<Record<string,Profile>> = {
  //                         Chat, extraction, summary, code, QA, agents
  "Claude Opus 5": {
    scores:[B,B,B,F,B,B], source:"https://www.anthropic.com/news/claude-opus-5",
    rationale:"Coding and knowledge-work evaluations support a high coding bar. Treat other language work as a generalist transfer."
  },
  "Claude Sonnet 4.6": {
    scores:[B,B,B,B,B,B], source:"https://www.anthropic.com/news/claude-sonnet-4-6",
    rationale:"Instruction following, long-context work and agent planning support general use. SWE-bench results depend on prompt and harness."
  },
  "Claude Haiku 4.5": {
    scores:[B,E,E,B,U,E], source:"https://www.anthropic.com/news/claude-haiku-4-5",
    rationale:"Chat assistants and pair programming are named uses with SWE-bench evidence for coding. Limit other uses to routine instructions and bounded agents."
  },
  "Claude Fable 5.2": {
    scores:[B,B,B,B,B,F], source:claude,
    rationale:"Anthropic recommends it for difficult reasoning and long-running agents. Broader text and code uses inherit a generalist assessment."
  },
  "Claude Sonnet 5.5": {
    scores:[B,B,B,B,B,B], source:claude,
    rationale:"General-purpose language and tool support with a speed and capability trade-off. No specialist leadership assumed."
  },
  "Claude Haiku 5.5": {
    scores:[E,B,U,U,U,U], source:claude,
    rationale:"Anthropic explicitly targets classification and extraction. Routine chat is a limited transfer from short language tasks."
  },
  "gpt-6.3-astra": {
    scores:[B,B,B,F,B,B], source:openai,
    rationale:"Flagship reasoning and coding positioning supports the coding tier. Other uses rely on general reasoning and instruction following."
  },
  "gpt-6.2-sol": {
    scores:[B,B,B,B,B,B], source:openai,
    rationale:"Everyday workloads, programming and scaled agents are named uses. General language work is an inference from that breadth."
  },
  "gpt-6.1-terra": {
    scores:[B,E,B,U,E,B], source:openai,
    rationale:"Writing supports chat and summarisation. Computer use supports agent trials. Extraction and QA need separate factual checks."
  },
  "gpt-6-luna": {
    scores:[E,E,E,U,U,U], source:openai,
    rationale:"Focused high-volume work suggests short, bounded text transformations. No evidence here for complex planning or grounded retrieval."
  },
  "Gemini 4 Carbon": {
    scores:[B,B,B,F,B,F], source:"https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/",
    rationale:"Google highlights complex software engineering and frontier long-horizon agent workflows. Knowledge work supports language trials, without a grounding guarantee."
  },
  "Gemini 4 Neon": {
    scores:[B,B,B,F,B,B], source:gemini,
    rationale:"Google describes frontier software engineering and knowledge workflows. Treat unsupported specialisations as generalist transfers."
  },
  "Gemini 3.5 Flash-Lite": {
    scores:[E,E,U,U,U,E], source:gemini+"/gemini-3.5-flash-lite",
    rationale:"Designed for simple extraction and high-volume agent workflows. Limit chat and tool use to short, predictable requests."
  },
  "Mistral Large 4": {
    scores:[B,B,B,B,B,B], source:mistral,
    rationale:"Agentic coding is a documented strength. Vendor-relative leadership alone does not establish a cross-provider frontier."
  },
  "Mistral Small 4": {
    scores:[B,E,E,B,E,E], source:mistral,
    rationale:"Instruction, reasoning and coding support general chat and code trials. Treat extraction, compression, grounding and planning as limited transfers."
  },
  "Ministral 3 (3B)": {
    scores:[E,E,U,U,U,U], source:mistral,
    rationale:"Compact generalist listing supports trials on constrained dialogue and simple labels only. Require validation on real inputs."
  },
  "deepseek-v4-pro": {
    scores:[B,B,B,B,B,B], source:"https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro",
    rationale:"Max settings report 80.6 SWE Verified, 62.0 CorpusQA 1M and 67.9 Terminal Bench 2.0. Normal API effort may differ. General text tiers are inferred."
  },
  "deepseek-flash": {
    scores:[E,E,U,U,U,U], source:"https://api-docs.deepseek.com/quick_start/pricing/",
    rationale:"JSON output and chat support justify a constrained pilot only. Do not transfer older Flash benchmark scores to the rolling alias."
  },
  "DeepSeek V4 Pro (DeepInfra)": {
    scores:[B,B,B,B,B,B], source:"https://deepinfra.com/deepseek-ai/DeepSeek-V4-Pro",
    rationale:"The hosted model targets advanced reasoning, software and extended tool use. General text capabilities are inferred. Confirm the host's reasoning settings."
  },
  "DeepSeek V3.2": {
    scores:[B,E,E,B,E,B], source:"https://deepinfra.com/deepseek-ai/DeepSeek-V3.2",
    rationale:"The host describes reasoning and agentic tool use. Chat and programming are adjacent uses. Test labels, compression and factual grounding separately."
  },
  "DeepSeek V4 Flash 0731": {
    scores:[E,E,E,B,E,B], source:"https://deepinfra.com/deepseek-ai/DeepSeek-V4-Flash-0731",
    rationale:"The July checkpoint targets agentic work with a smaller active parameter count. Coding is an adjacent use. Treat general language tasks as bounded pilots."
  },
  "Kimi K3.1 Pro": {
    scores:[U,U,U,B,U,B], source:"https://www.together.ai/models/kimi-k3-1-pro",
    rationale:"Together now lists availability and long-horizon software engineering. Coding is a named use. Agentic work is an inference from multi-step engineering, so check tool reliability."
  },
  "Muse Spark Open 816B A42B": {
    scores:[B,U,U,U,B,B], source:"https://www.together.ai/models/muse-spark-open",
    rationale:"Hosted model description covers browsing and multi-agent planning. Conversation and retrieval are adjacent uses. Verify citation accuracy."
  },
  "Qwen3.5 9B": {
    scores:[B,E,E,U,E,E], source:"https://huggingface.co/Qwen/Qwen3.5-9B",
    rationale:"Model card reports IFEval 91.5, LongBench v2 55.2 and BFCL-V4 66.1. Instruction following supports chat. Limit longer contexts and tools to pilots."
  }
};

export const pilotChecks = [
  "Compare instruction adherence and tone on representative conversations.",
  "Measure schema validity and recall for rare labels on a labelled sample.",
  "Check factual consistency and omitted decisions against the source text.",
  "Run repository tests and review generated changes for regressions.",
  "Check whether each answer is supported by its cited passages.",
  "Replay tool calls in a sandbox and compare end-to-end task completion.",
];

const floors:ReadonlyMap<string,number> = new Map([
  ["Must stay frontier",3],["Good enough is fine",2],["Cheapest that works",1],
]);

export function assess(name:string, task:string, quality:string) {
  const index = tasks.indexOf(task);
  const profile = Object.hasOwn(profiles,name) ? profiles[name] : undefined;
  const tier = profile?.scores[index] ?? "Unrated";
  const floor = floors.get(quality);
  const eligible = floor !== undefined && qualities.includes(quality) && tiers.indexOf(tier)>=floor;
  return {tier,eligible,profile,check:pilotChecks[index]};
}
