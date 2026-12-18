import type {Draft} from "../engine/baseline";
import type {StoredPlan as Recommendation} from "../server/reports";
import {usd} from "./money";

type Row = Recommendation["rows"][number];

function decision(row:Row) {
  switch (row.status) {
    case "route": return "Pilot the split below. It saves another "+usd(row.extra)+"/mo compared with optimising the existing model alone.";
    case "retain": return "Difficult calls stay on the current model. No eligible split reduces the bill further.";
    case "blocked": return "The required current model misses the quality floor. Review the workload before routing.";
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
  const contributions = [
    ["Model changes",plan.modelDelta],["Routing",plan.routing],
    ["Prompt caching",plan.cache],["Batch processing",plan.batch]
  ] as const;
  const largest=Math.max(...contributions.map(([,amount])=>Math.abs(amount)));
  const unresolved=plan.rows.some(row=>!row.chosen.quality.eligible || row.status==="review");
  return <>
    <p>One combined estimate from uncached list prices. It already includes applicable cache and batch savings.</p>
    <div className="totals">
      <div>Proposed monthly cost<strong>{usd(plan.optimized)}</strong></div>
      <div>Monthly savings<strong>{usd(plan.saved)}</strong></div>
      <div>Annual savings<strong>{usd(plan.annual)}</strong></div>
    </div>
    {unresolved && <p className="warning">Some workloads need review. Their current models remain in the estimate without a quality endorsement.</p>}
    <table className="breakdown">
      <caption>Monthly savings by source</caption>
      <tbody>{contributions.map(([label,amount])=><tr key={label}>
        <th scope="row">{label}</th>
        <td aria-hidden="true"><div style={{width:(largest?Math.abs(amount)/largest*100:0)+"%",
          background:amount<0?"#a64424":"#007b68"}}/></td>
        <td>{amount<0?"−":""}{usd(Math.abs(amount))}</td>
      </tr>)}</tbody>
    </table>
    {!largest && <p>No additional savings under these assumptions.</p>}
    <p>Model selection and routing contribute {usd(plan.extra)}/mo beyond keeping and optimising your current models. A hypothetical extra 20% Meterline discount would bring the bill to {usd(plan.contract)}/mo.</p>
    {plan.rows.map((row,index)=><div className="proposal" key={index}>
      <small>WORKLOAD {index+1} · {lines[index].task}</small>
      <h3>{row.current.name} {row.status==="switch" && <>→ {row.chosen.name}</>}</h3>
      <div className="row"><span>{usd(row.current.monthly)} → {usd(row.priced.optimized)}/mo</span>
        <strong>Save {usd(row.saved)}/mo</strong></div>
      <p>{decision(row)}</p>
      {row.split && <div className="split">
        <strong>{row.status==="route" ? "Recommended split" : "Alternative split · excluded from totals"}</strong>
        <div className="row">Easy · {row.split.easyCalls.toLocaleString("en-US")} calls · {row.split.easy.name}
          <strong>{usd(row.split.easy.optimized)}</strong></div>
        <div className="row">Difficult · {row.split.hardCalls.toLocaleString("en-US")} calls · {row.split.hard.name}
          <strong>{usd(row.split.hard.optimized)}</strong></div>
        <div className="row">Monthly split cost <strong>{usd(row.split.optimized)}</strong></div>
        <p>{usd(Math.abs(row.split.extra))} {row.split.extra>=0?"saved":"more"} per month compared with optimising the current model alone.</p>
        <details>
          <summary>Routing assumptions and trade-offs</summary>
          <p>Both models pass the task filter. Easy calls use {row.split.easy.quality.tier} quality. {row.split.easy.quality.profile?.rationale} <a href={row.split.easy.quality.profile?.source}>Evidence ↗</a></p>
          <p>Assumes a free rule-based classifier, equal token lengths and the same delay tolerance per group. Batch counts round down independently. New endpoints start cold. Validate misrouted cases and latency before scaling.</p>
          <p>Easy · {row.split.easy.note}</p>
          <p>Difficult · {row.split.hard.note}</p>
        </details>
      </div>}
      {!row.split && Number(lines[index].easy)>0 && Number(lines[index].easy)<100 && <p>No eligible split. Check quality, review limits and whether the easy share includes at least one whole call with a cheaper compact option.</p>}
      {row.options.length>0 && <details open>
        <summary>{row.options.length===3?"Top 3 qualifying models":row.options.length+" qualifying option(s)"} · full workload prices</summary>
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
