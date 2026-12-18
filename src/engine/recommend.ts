import { estimate, models, selectModel, suggestedEasy, summarize, type Draft } from "./baseline.ts";
import { assess } from "./quality.ts";
import { priceLine } from "./savings.ts";

function candidate(line: Draft, name: string) {
  const quality = assess(name, line.task, line.quality);
  const current = line.model === name;
  // Hit rates measured on one endpoint do not establish reuse on another.
  const scenario = selectModel(line,name);
  const quote = estimate(scenario);
  return {
    name, current, quality, provider:quote.model.provider,
    ...priceLine(scenario,quote),
  };
}

type Option = ReturnType<typeof candidate>;
function compare(a:Option,b:Option) {
  const delta = a.optimized - b.optimized;
  if (Math.abs(delta) > 1e-9) return delta;
  if (a.current !== b.current) return a.current ? -1 : 1;
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

// Explicit shortlist of compact variants. Price and task eligibility are separate gates.
export const compact = new Set([
  "Claude Haiku 4.5", "Claude Haiku 5.5", "gpt-6-luna", "Gemini 3.5 Flash-Lite",
  "Mistral Small 4", "Ministral 3 (3B)", "deepseek-flash", "DeepSeek V4 Flash 0731", "Qwen3.5 9B",
]);

function splitTraffic(line:Draft, current:Option, eligible:Option[]) {
  const calls = Number(line.calls);
  const easyCalls = Math.floor(calls * Number(line.easy ?? suggestedEasy(line.task)) / 100);
  const hardCalls = calls-easyCalls;
  if (!easyCalls || !hardCalls || !current.quality.eligible) return null;

  const hard = candidate({...line,calls:String(hardCalls)},line.model);
  const easy = eligible.filter(option=>compact.has(option.name) && !option.current &&
      option.monthly < current.monthly)
    .map(option=>candidate({...line,calls:String(easyCalls)},option.name))
    .sort(compare)[0];
  if (!easy) return null;
  const optimized = hard.optimized+easy.optimized;
  return {
    hard, easy, easyCalls, hardCalls, optimized,
    monthly:hard.monthly+easy.monthly,
    cacheSaving:hard.cacheSaving+easy.cacheSaving,
    batchSaving:hard.batchSaving+easy.batchSaving,
    extra:current.optimized-optimized,
  };
}

function rank(line:Draft) {
  const current = candidate(line,line.model);
  const eligible = models.map(({name})=>name === line.model ? current : candidate(line,name))
    .filter(choice=>choice.quality.eligible).sort(compare);
  const options = eligible.slice(0,3);
  const best = options[0];
  // A cost comparison is insufficient to validate unusually large requests.
  const checkLimits = Number(line.input)+Number(line.output)>32000 || Number(line.output)>4096;
  const split = checkLimits ? null : splitTraffic(line,current,eligible);
  const locked = line.strategy==="retain" && Number(line.easy ?? suggestedEasy(line.task))<100;
  const single = locked ? current : best;
  const useSplit = split && split.extra>1e-9 && split.optimized < single.optimized-1e-9;
  const status = checkLimits ? "review" : !best ? "unmatched" :
    useSplit ? "route" : locked ? (current.quality.eligible ? "retain" : "blocked") :
    best.current ? "keep" : best.optimized < current.optimized-1e-9 ? "switch" :
    current.quality.eligible ? "keep" : "conflict";
  const chosen = status === "switch" ? best : current;
  const priced = useSplit ? split : chosen;
  return {
    current, options, chosen, status:status as typeof status, split, priced,
    routingDelta:useSplit ? current.monthly-split.monthly : 0,
    modelDelta:current.monthly-chosen.monthly,
    saved:current.monthly-priced.optimized,
    extra:current.optimized-priced.optimized,
  };
}

export function recommend(lines:Draft[]) {
  const {total} = summarize(lines);
  if (!total) throw new Error("Complete every workload before ranking alternatives.");
  const rows = lines.map(rank);
  const sum = (get:(row:typeof rows[number])=>number) =>
    rows.reduce((amount,row)=>amount+get(row),0);
  const optimized = sum(row=>row.priced.optimized);
  // Sum per-line changes to avoid subtracting differently grouped totals.
  // Unchanged rows contribute exactly zero even for mixed fractional rates.
  const saved = sum(row=>row.saved);
  return {
    rows, optimized, saved, annual:saved*12,
    modelDelta:sum(row=>row.modelDelta),
    routing:sum(row=>row.routingDelta),
    cache:sum(row=>row.priced.cacheSaving),
    batch:sum(row=>row.priced.batchSaving),
    extra:sum(row=>row.extra),
    contract:optimized*0.8,
  };
}

export type Recommendation = ReturnType<typeof recommend>;
