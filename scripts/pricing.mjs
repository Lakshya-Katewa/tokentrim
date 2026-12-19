import {pricingRules, references, rulesDate} from "../src/engine/savings.ts";
import { checked, models, providers, sources } from "../src/engine/baseline.ts";
const lines = ["# Standard text pricing", "",
  "USD per million tokens, uncached, excluding batch, storage, tools and regional charges. Estimates compare equal token counts, without capability or context checks. OpenAI uses the short-context standard rate because the calculator caps combined tokens at 200,000, below the 272,000 input threshold.", ""];
for (const provider of providers) {
  lines.push("## "+provider,"");
  if (provider==="DeepInfra") lines.push("Hosted DeepSeek options, in descending standard input price. Pro, V3.2 and Flash 0731 are separate model choices. These are DeepInfra rates. Direct peak hours do not apply.","");
  if (provider==="DeepSeek") lines.push("[Direct model list](https://api-docs.deepseek.com/api/list-models) · [Release notes](https://api-docs.deepseek.com/updates/).","");
  if (provider==="DeepSeek") lines.push("Only two distinct direct models listed. Legacy Flash names are aliases. Peak hours are weekdays 01:00–04:00 and 06:00–10:00 UTC excluding Chinese public holidays. Default peak share is 100%.","");
  for (const m of models.filter(item=>item.provider===provider)) {
    const row = (label, i, o) => lines.push("- "+m.name+label+": input $"+i+" / output $"+o+" per 1M tokens — "+sources[provider]+" — checked "+checked);
    if(provider==="DeepSeek") {
      row(" (peak)",m.input,m.output);
      row(" (off-peak)",m.input/2,m.output/2);
    } else row("",m.input,m.output);
    if(m.longPrompt) row(" (above "+m.longPrompt.above+" input tokens)",m.longPrompt.input,m.longPrompt.output);
  }
  lines.push("");
}
lines.push("## Optimisation rates", "", "USD per million tokens. Batch prices are standalone. Cache writes include the base input price. DeepSeek writes represent ordinary misses. The 20% Meterline scenario is the fictional assignment assumption.", "");
lines.push("### Calculation assumptions", "",
  "The baseline uses uncached list prices. Enter the shared prefix that qualifies for caching and the observed hit rate on synchronous calls. We allow one cold miss per workload, subtract write premiums and show zero savings when writes outweigh reads. Automatic writes can increase actual costs above the baseline. OpenAI assumes the default 30-minute lifetime and eligible visible tokens.",
  "",
  "For direct DeepSeek calls, the estimate assumes the same peak share for hits and misses. Hosted DeepSeek rates have no time multiplier. Mistral Large 4 prefixes are rounded down to whole 64-token blocks. We compare caching alone against batching all eligible calls with caching on the remainder. No call receives both discounts.",
  "", "### Published rates", "");
const usd = n => "$"+Number(n.toFixed(8));
for (const m of models) {
  const {batch,cache}=pricingRules(m);
  const bands=[[m.name+(m.provider==="DeepSeek"?" peak":""),m.input,m.output]];
  if(m.longPrompt) bands.push([m.name+" above 100k input",m.longPrompt.input,m.longPrompt.output]);
  if(m.provider==="DeepSeek") bands.push([m.name+" off-peak",m.input/2,m.output/2]);
  for (const [name,i,o] of bands) {
    const citation = " per 1M tokens — "+sources[m.provider]+" — checked "+rulesDate;
    if(cache) lines.push("- "+name+" prompt caching ("+cache.lifetime+"): write "+usd(i*cache.write)+" / read "+usd(i*cache.read)+citation);
    if(batch) lines.push("- "+name+" batch: input "+usd(i*batch)+" / output "+usd(o*batch)+citation);
  }
}
lines.push("", "### Exclusions", "",
  "Gemini 3.5 Flash-Lite explicit caching costs $0.03 per million read tokens plus $1 per million stored tokens per hour. No cache savings are credited without storage duration and eligible reuse. Mistral Small 4, Ministral 3 (3B) and Qwen3.5 9B have no verified read rate here. No batch savings are credited for DeepSeek, DeepInfra or the selected Together models.",
  "Source: "+sources.Google+" — checked "+rulesDate, "", "### Eligibility and discount references", "");
for (const [name,url] of Object.entries(references)) lines.push("- "+name+" — "+url+" — checked "+rulesDate);
console.log(lines.join("\n"));
