import { checked, models, providers, sources } from "../src/engine/baseline.ts";
const lines = ["# Standard text pricing", "",
  "USD per million tokens, uncached, excluding batch, storage, tools and regional charges. Estimates compare equal token counts, without capability or context checks. OpenAI uses the short-context standard rate.", ""];
for (const provider of providers) {
  lines.push("## "+provider,"");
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
console.log(lines.join("\n"));
