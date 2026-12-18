export const checked = "2026-12-18";
export const sources = {
  Anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  OpenAI: "https://developers.openai.com/api/docs/pricing",
  Google: "https://ai.google.dev/gemini-api/docs/pricing",
  Mistral: "https://docs.mistral.ai/inference/pricing",
  DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing/",
  DeepInfra: "https://deepinfra.com/deepseek",
  Together: "https://www.together.ai/pricing",
};

type Model = {
  provider: keyof typeof sources;
  name: string;
  input: number;
  output: number;
  longPrompt?: { above: number; input: number; output: number };
};

export const providers = Object.keys(sources) as Array<keyof typeof sources>;
export const models: Model[] = [
  { provider: "Anthropic", name: "Claude Opus 5", input: 5, output: 25 },
  { provider: "Anthropic", name: "Claude Sonnet 4.6", input: 3, output: 15 },
  { provider: "Anthropic", name: "Claude Haiku 4.5", input: 1, output: 5 },
  { provider: "Anthropic", name: "Claude Fable 5.2", input: 8, output: 40 },
  { provider: "Anthropic", name: "Claude Sonnet 5.5", input: 2, output: 10 },
  { provider: "Anthropic", name: "Claude Haiku 5.5", input: 0.1, output: 0.5,
    longPrompt: { above: 100000, input: 0.5, output: 2.5 } },
  { provider: "OpenAI", name: "gpt-6.3-astra", input: 8, output: 40 },
  { provider: "OpenAI", name: "gpt-6.2-sol", input: 2, output: 10 },
  { provider: "OpenAI", name: "gpt-6.1-terra", input: 1, output: 5 },
  { provider: "OpenAI", name: "gpt-6-luna", input: 0.1, output: 0.5 },
  { provider: "Google", name: "Gemini 4 Carbon", input: 4, output: 20 },
  { provider: "Google", name: "Gemini 4 Neon", input: 3, output: 15 },
  { provider: "Google", name: "Gemini 3.5 Flash-Lite", input: 0.3, output: 2.5 },
  { provider: "Mistral", name: "Mistral Large 4", input: 0.7, output: 2.1 },
  { provider: "Mistral", name: "Mistral Small 4", input: 0.15, output: 0.6 },
  { provider: "Mistral", name: "Ministral 3 (3B)", input: 0.1, output: 0.1 },
  { provider: "DeepSeek", name: "deepseek-v4-pro", input: 1.32, output: 3.96 },
  { provider: "DeepSeek", name: "deepseek-flash", input: 0.3, output: 1.2 },
  { provider: "DeepInfra", name: "DeepSeek V4 Pro (DeepInfra)", input: 1.30, output: 2.60 },
  { provider: "DeepInfra", name: "DeepSeek V3.2", input: 0.26, output: 0.38 },
  { provider: "DeepInfra", name: "DeepSeek V4 Flash 0731", input: 0.06, output: 0.18 },
  { provider: "Together", name: "Kimi K3.1 Pro", input: 2, output: 10 },
  { provider: "Together", name: "Muse Spark Open 816B A42B", input: 1.25, output: 4.25 },
  { provider: "Together", name: "Qwen3.5 9B", input: 0.17, output: 0.25 },
];

export type Workload = { model: string; peak?: string; calls: string; input: string; output: string };
export const example: Workload = {
  model: models[1].name, calls: "100000", input: "2000", output: "500",
};

export function estimate(line: Workload) {
  const model = models.find(item => item.name === line.model);
  if (!model) throw new Error("Select a supported model.");
  const { calls, input, output } = line;
  if (![calls, input, output].every(value => typeof value === "string" && /^\d{1,10}$/.test(value))) {
    throw new Error("Enter whole numbers in all three fields.");
  }
  if (+calls < 1 || +calls > 1e9) throw new Error("Enter 1 to 1 billion monthly calls.");
  if (+input + +output < 1 || +input + +output > 200000)
    throw new Error("Use 1 to 200,000 combined tokens for this standard-rate estimate.");
  const peak = line.peak ?? "100";
  if (typeof peak !== "string" || !/^\d{1,3}$/.test(peak) || +peak > 100)
    throw new Error("Enter a peak share from 0 to 100.");
  const factor = model.provider === "DeepSeek" ? (1 + Number(peak)/100)/2 : 1;
  const rate = model.longPrompt && +input > model.longPrompt.above ? model.longPrompt : model;
  const inputCost = +calls * +input * rate.input * factor / 1e6;
  const outputCost = +calls * +output * rate.output * factor / 1e6;
  return { inputCost, outputCost, monthly: inputCost + outputCost, model };
}

export const tasks = ["Chat", "Classification / extraction", "Summarisation",
  "Code generation", "RAG / Q&A", "Agentic / multi-step"];
export const qualities = ["Must stay frontier", "Good enough is fine", "Cheapest that works"];
export const limit = 10;
export const suggestedEasy = (task:string) => task === "Classification / extraction" ? "20" : "0";
export type Draft = Workload & {
  easy?: string;
  strategy?: "auto" | "retain";
  task: string; quality: string; prefix: string; batch: string; hits?: string;
};
export const sample: Draft = {
  ...example, task: tasks[0], quality: qualities[1], prefix: "0", batch: "0",
};

// Reuse is endpoint-specific, even when both models belong to the same provider.
export function selectModel(line:Draft, model:string): Draft {
  return line.model === model ? line : {...line,model,hits:"0"};
}

export function restoreDraft(raw: string): Draft[] {
  const value = JSON.parse(raw);
  const rows = Array.isArray(value) ? value : [value];
  if (!rows.length || rows.length > limit) throw new Error("Invalid draft size.");
  return rows.map(row => {
    if (!row || !models.some(m=>m.name===row.model)) throw new Error("Unknown model.");
    const line = {
      easy: row.easy ?? suggestedEasy(row.task), strategy: row.strategy ?? "auto",
      model: row.model, input: row.input, output: row.output, calls: row.calls,
      peak: row.peak ?? "100", task: row.task ?? sample.task,
      quality: row.quality ?? sample.quality, hits: row.hits ?? "0", prefix: row.prefix ?? "0", batch: row.batch ?? "0",
    };
    // Retain unfinished numeric edits across reloads. Validate before calculating.
    if (!["auto","retain"].includes(line.strategy ?? "auto") || !tasks.includes(line.task) || !qualities.includes(line.quality) ||
        Object.values(line).some(v=>typeof v !== "string" || v.length > 100))
      throw new Error("Invalid draft fields.");
    return line;
  });
}

export function summarize(lines: Draft[]) {
  if (!lines.length || lines.length > limit) throw new Error("Invalid workload count.");
  const rows = lines.map(line=>{
    try {
      if (!["auto","retain"].includes(line.strategy ?? "auto") || !tasks.includes(line.task) || !qualities.includes(line.quality))
        throw new Error("Choose a task and quality requirement.");
      for (const share of [line.prefix,line.batch,line.hits ?? "0",line.easy ?? suggestedEasy(line.task)]) {
        if (typeof share !== "string" || !/^\d{1,3}$/.test(share) || Number(share)>100)
          throw new Error("Enter whole percentages from 0 to 100.");
      }
      return {cost: estimate(line), error: null};
    } catch (error) {
      return {cost: null, error: (error as Error).message};
    }
  });
  const inputCost = rows.reduce((sum,row)=>sum+(row.cost?.inputCost ?? 0),0);
  const outputCost = rows.reduce((sum,row)=>sum+(row.cost?.outputCost ?? 0),0);
  const total = rows.some(row=>row.error) ? null :
    {inputCost,outputCost,monthly:inputCost+outputCost};
  return {rows,total};
}
