import { estimate, models, summarize, type Draft } from "./baseline.ts";
import { assess } from "./quality.ts";
import { priceLine } from "./savings.ts";

function candidate(line: Draft, name: string) {
  const quality = assess(name, line.task, line.quality);
  const current = line.model === name;
  // Hit rates measured on one endpoint do not establish reuse on another.
  const scenario = current ? line : {...line, model:name, hits:"0"};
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

function rank(line:Draft) {
  const current = candidate(line,line.model);
  const options = models.map(({name})=>name === line.model ? current : candidate(line,name))
    .filter(choice=>choice.quality.eligible).sort(compare).slice(0,3);
  const best = options[0];
  // A cost comparison is insufficient to validate unusually large requests.
  const checkLimits = Number(line.input)+Number(line.output)>32000 || Number(line.output)>4096;
  const status = checkLimits ? "review" : !best ? "unmatched" :
    best.current ? "keep" : best.optimized < current.optimized-1e-9 ? "switch" :
    current.quality.eligible ? "keep" : "conflict";
  const chosen = status === "switch" ? best : current;
  return {
    current, options, chosen, status,
    modelDelta:current.monthly-chosen.monthly,
    saved:current.monthly-chosen.optimized,
    extra:current.optimized-chosen.optimized,
  };
}

export function recommend(lines:Draft[]) {
  const {total} = summarize(lines);
  if (!total) throw new Error("Complete every workload before ranking alternatives.");
  const rows = lines.map(rank);
  const sum = (get:(row:typeof rows[number])=>number) =>
    rows.reduce((amount,row)=>amount+get(row),0);
  const optimized = sum(row=>row.chosen.optimized);
  const saved = total.monthly-optimized;
  return {
    rows, optimized, saved, annual:saved*12,
    modelDelta:sum(row=>row.modelDelta),
    cache:sum(row=>row.chosen.cacheSaving),
    batch:sum(row=>row.chosen.batchSaving),
    extra:sum(row=>row.extra),
    contract:optimized*0.8,
  };
}

export type Recommendation = ReturnType<typeof recommend>;
