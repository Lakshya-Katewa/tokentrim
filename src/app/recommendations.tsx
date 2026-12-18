import type {Draft} from "../engine/baseline";
import type {Recommendation} from "../engine/recommend";
import {usd} from "./money";

type Row = Recommendation["rows"][number];

function decision(row:Row) {
  switch (row.status) {
    case "review": return "Verify model limits first. Automatic switches pause above 32,000 total or 4,096 output tokens per call.";
    case "unmatched": return "No candidate meets the quality floor. Only current-model pricing is included.";
    case "conflict": return "The current model misses the quality floor. The cheapest qualifying option costs "+
      usd(row.options[0].optimized)+"/mo, so switching offers no further savings.";
    case "keep": return "Keep the current model. No qualifying alternative beats its optimised price.";
    case "switch": return "Pilot "+row.chosen.name+". It passes the task filter and saves an additional "+
      usd(row.extra)+"/mo over optimising the current model.";
  }
}

export function Recommendations({plan,lines}:{plan:Recommendation;lines:Draft[]}) {
  const unresolved=plan.rows.some(row=>!row.chosen.quality.eligible || row.status==="review");
  return <>
    <p>One combined estimate from uncached list prices. It already includes applicable cache and batch savings.</p>
    <div className="totals">
      <div>Proposed monthly cost<strong>{usd(plan.optimized)}</strong></div>
      <div>Monthly savings<strong>{usd(plan.saved)}</strong></div>
      <div>Annual savings<strong>{usd(plan.annual)}</strong></div>
    </div>
    {unresolved && <p className="warning">Some workloads need review. Their current models remain in the estimate without a quality endorsement.</p>}
    <div className="breakdown">
      <div className="row">Model changes <strong>{plan.modelDelta<0?"−":""}{usd(Math.abs(plan.modelDelta))}</strong></div>
      <div className="row">Prompt caching <strong>{usd(plan.cache)}</strong></div>
      <div className="row">Batch processing <strong>{usd(plan.batch)}</strong></div>
    </div>
    <p>Switching contributes {usd(plan.extra)}/mo beyond keeping and optimising your current models. A hypothetical extra 20% Meterline discount would bring the bill to {usd(plan.contract)}/mo.</p>
    {plan.rows.map((row,index)=><div className="proposal" key={index}>
      <small>WORKLOAD {index+1} · {lines[index].task}</small>
      <h3>{row.current.name} {row.status==="switch" && <>→ {row.chosen.name}</>}</h3>
      <div className="row"><span>{usd(row.current.monthly)} → {usd(row.chosen.optimized)}/mo</span>
        <strong>Save {usd(row.saved)}/mo</strong></div>
      <p>{decision(row)}</p>
      {row.options.length>0 && <details open>
        <summary>{row.options.length===3?"Top 3 qualifying models":row.options.length+" qualifying option(s)"} · monthly cost</summary>
        {row.options.map(option=><div key={option.name} className="ranked">
          <div className="row"><strong>{option.name}</strong><strong>{usd(option.optimized)}</strong></div>
          <small>{option.provider} · {option.quality.tier}{option.current?" · Current":""}</small>
          <p>{option.quality.profile?.rationale} <a href={option.quality.profile?.source}>Evidence ↗</a></p>
          <span>List {usd(option.monthly)} · Cache savings {usd(option.cacheSaving)} · Batch savings {usd(option.batchSaving)}</span>
        </div>)}
      </details>}
      <p><strong>Before switching</strong> · {row.current.quality.check}</p>
    </div>)}
    <p>Estimates hold token counts constant. New models start with zero cache hits. Verify context limits, tool support, latency and output quality on real requests. No traffic is moved.</p>
  </>;
}
