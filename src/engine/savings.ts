import {estimate, summarize, type Draft} from "./baseline.ts";

export const rulesDate = "2026-12-19";
export const references = {
  Anthropic: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
  OpenAIBatch: "https://developers.openai.com/api/docs/guides/batch",
  OpenAI: "https://developers.openai.com/api/docs/guides/prompt-caching",
  DeepSeek: "https://api-docs.deepseek.com/guides/kv_cache/",
  Google: "https://ai.google.dev/gemini-api/docs/caching",
  Together: "https://docs.together.ai/docs/batch-inference",
  MistralCache: "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching",
  Mistral: "https://docs.mistral.ai/resources/faq",
};

type Model = ReturnType<typeof estimate>["model"];
export function pricingRules(model: Model) {
  const {provider,name} = model;
  const batch = ["Anthropic","OpenAI","Mistral","Google"].includes(provider) ? 0.5 : null;
  if (provider === "Anthropic") {
    const minimum = name === "Claude Sonnet 4.6" ? 1024 : name === "Claude Haiku 4.5" ? 4096 : 512;
    const read = name === "Claude Fable 5.2" ? 0.025 : name === "Claude Sonnet 5.5" ? 0.05 : 0.1;
    return {batch, cache:{minimum,read,write:1.25, lifetime:"5 min"}};
  }
  if (provider === "OpenAI") {
    const read = name === "gpt-6-luna" ? 0.1 : 0.05;
    return {batch,cache:{minimum:1024,read,write:1.25,lifetime:"30 min"}};
  }
  if (provider === "DeepInfra") {
    const cached = new Map([
      ["DeepSeek V4 Pro (DeepInfra)",0.10],
      ["DeepSeek V3.2",0.13],
      ["DeepSeek V4 Flash 0731",0.015],
    ]).get(name);
    if (cached === undefined) return {batch:null,cache:null};
    return {batch:null,cache:{minimum:1,read:cached/model.input,write:1,lifetime:"measured hits only"}};
  }
  if (provider === "DeepSeek") {
    // Only credit observed hits. Peak and off-peak read rates scale together.
    return {batch,cache:{minimum:1,read:name==="deepseek-flash" ? 0.006/0.30 : 0.044/1.32,
      write:1,lifetime:"automatic"}};
  }
  if (name === "Mistral Large 4")
    return {batch,cache:{minimum:64,read:0.1,write:1,lifetime:"64-token blocks"}};
  if (name === "Gemini 4 Neon" || name === "Gemini 4 Carbon")
    return {batch,cache:{minimum:4096,read:0.05,write:1,lifetime:"implicit"}};
  // Use measured, already eligible prefix lengths where a minimum is not published.
  if (name === "Kimi K3.1 Pro" || name === "Muse Spark Open 816B A42B")
    return {batch,cache:{minimum:1,read:name==="Kimi K3.1 Pro" ? 0.1 : 0.12,
      write:1,lifetime:"measured hits only"}};
  return {batch,cache:null};
}

type Quote = ReturnType<typeof estimate>;
type Cache = ReturnType<typeof pricingRules>["cache"];

// Price just the cacheable input. Output and the non-repeating suffix stay at list.
function cacheScenario(line: Draft, quote: Quote, cache: Cache, calls: number) {
  const skip = (note:string) => ({saving:0, reads:0, note});
  if (!calls) return skip("No synchronous traffic remains.");
  if (!cache) return skip("No verified cache rule for this model.");
  const block = quote.model.provider === "Mistral" ? 64 : 1;
  const prefix = Math.floor(Number(line.input)*Number(line.prefix)/(100*block))*block;
  if (prefix < cache.minimum)
    return skip("Requires at least "+cache.minimum+" shared input tokens.");
  const reads = Math.min(calls-1,Math.floor(calls*Number(line.hits ?? 0)/100));
  if (!reads) return skip("No repeat hits after allowing for a cold start.");
  const misses = calls-reads;
  const prefixCostPerCall = quote.inputCost/Number(line.calls)*prefix/Number(line.input);
  const avoided = reads*(1-cache.read) - misses*(cache.write-1);
  if (avoided <= 0) return skip("Cache writes would offset all read savings.");
  return {
    saving:prefixCostPerCall*avoided,
    reads,
    note:prefix+" prefix tokens × "+reads.toLocaleString("en-US")+" hits. "+
      misses.toLocaleString("en-US")+" misses ("+cache.lifetime+").",
  };
}

export function priceLine(line: Draft, quote: Quote) {
  const {monthly,model} = quote;
  const {batch,cache} = pricingRules(model);
  const calls = Number(line.calls);
  const delayed = Math.floor(calls*Number(line.batch)/100);
  const allSync = cacheScenario(line,quote,cache,calls);
  const split = cacheScenario(line,quote,cache,calls-delayed);
  // We do not assume cache hits survive the batch scheduler.
  const batchOnly = batch === null ? 0 : monthly*(delayed/calls)*(1-batch);
  const useBatch = batchOnly > 0 && split.saving+batchOnly > allSync.saving;
  const chosen = useBatch ? split : allSync;
  const batchSaving = useBatch ? batchOnly : 0;
  let note = chosen.note;
  if (useBatch) note += " Batch "+delayed.toLocaleString("en-US")+" calls.";
  else if (batch === null) note += " No verified batch discount.";
  else if (delayed) note += " Caching alone costs no more than the split.";
  return {monthly,cacheSaving:chosen.saving,batchSaving,reads:chosen.reads,
    batched:useBatch ? delayed : 0, optimized:monthly-chosen.saving-batchSaving,note};
}

export function savings(lines: Draft[]) {
  const baseline = summarize(lines);
  if (!baseline.total) throw new Error("Complete all workloads before calculating savings.");
  const rows = lines.map((line,index)=>priceLine(line,baseline.rows[index].cost!));
  const cache = rows.reduce((sum,r)=>sum+r.cacheSaving,0);
  const batch = rows.reduce((sum,r)=>sum+r.batchSaving,0);
  const saved = cache + batch;
  const optimized = baseline.total.monthly - saved;
  const commitment = optimized * 0.2;
  return {rows,cache,batch,saved,optimized,annual:saved*12,commitment,contract:optimized-commitment};
}
