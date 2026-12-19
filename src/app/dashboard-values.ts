import type {StoredPlan} from "../server/reports.ts";

export type SavingsFigures=Pick<StoredPlan,"modelDelta"|"routing"|"cache"|"batch"|"optimized"|"saved"|"annual">;

export function reduction(saved:number,baseline:number) {
  if(baseline<=0) return "—";
  const percent=saved*100/baseline;
  if(percent>0 && percent<0.1) return "<0.1%";
  if(percent>99.9 && saved<baseline) return ">99.9%";
  return percent.toLocaleString("en-US",{maximumFractionDigits:1})+"%";
}

export function periodFigures(plan:SavingsFigures,baseline:number,annual:boolean) {
  const factor=annual?12:1;
  const sources=[
    {label:"Model changes",amount:plan.modelDelta*factor,help:"The difference in list prices when every call in a workload moves to another model."},
    {label:"Routing",amount:plan.routing*factor,help:"Only easy calls move to a smaller model. Difficult calls keep their current model."},
    {label:"Prompt caching",amount:plan.cache*factor,help:"Repeated input tokens can cost less on cache hits. This includes the cost of cache writes."},
    {label:"Batch processing",amount:plan.batch*factor,help:"Discounts for eligible calls that can wait up to 24 hours. Those calls are excluded from cache savings."}
  ];
  const max=Math.max(0,...sources.map(s=>Math.abs(s.amount)));
  return {
    current:baseline*factor, proposed:plan.optimized*factor,
    saved:annual?plan.annual:plan.saved,percent:reduction(plan.saved,baseline),
    sources:sources.map(s=>({...s,width:max?Math.abs(s.amount)*100/max:0}))
  };
}
