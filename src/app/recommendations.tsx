import type {Draft} from "../engine/baseline";
import type {StoredPlan as Recommendation} from "../server/reports";
import {decisionLabels,optionLabel,costDifference} from "./option-labels";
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

function OptionCards({row}:{row:Row}) {
  if(!row.options.length) return <p className="noOptions">
    No models pass this task’s quality filter. Keep your current estimate and review the requirement before making a change.
  </p>;
  return <details className="shortlist" open>
    <summary>{row.options.length===3?"Top 3 qualifying models":row.options.length+" qualifying model"+(row.options.length===1?"":"s")}</summary>
    <p>Each price covers all calls for one month. Differences compare with {row.current.name} at {usd(row.current.optimized)}/mo after applicable discounts.</p>
    <ol className="optionGrid">
      {row.options.map((option,index)=>{
        const label=optionLabel(row,option);
        const profile=option.quality.profile;
        return <li key={option.name} className="ranked" data-picked={label==="Recommended" || label==="Keep current"}>
          <div className="rankHead">
            <span aria-hidden="true">#{index+1}</span>
            {label && <strong>{label}</strong>}
          </div>
          <h4>{option.name}</h4>
          <div className="tierLine">{option.provider} <span>{option.quality.tier}</span></div>
          <div className="quote"><strong>{usd(option.optimized)}</strong> /mo</div>
          <div className="delta" data-higher={option.optimized>row.current.optimized+1e-9}>
            {costDifference(row.current.optimized,option.optimized)}
          </div>
          <p>{profile?.rationale??"Verify performance on a representative sample before switching."}</p>
          {profile && <a href={profile.source} target="_blank" rel="noopener noreferrer"
            aria-label={"View evidence ↗ for "+option.name+" (opens in a new tab)"}>View evidence ↗</a>}
          <details className="priceDetail">
            <summary>Price breakdown</summary>
            <dl>
              <div><dt>List price</dt><dd>{usd(option.monthly)}</dd></div>
              <div><dt>Cache savings</dt><dd>{usd(option.cacheSaving)}</dd></div>
              <div><dt>Batch savings</dt><dd>{usd(option.batchSaving)}</dd></div>
            </dl>
            <p>{option.note}</p>
          </details>
        </li>;
      })}
    </ol>
  </details>;
}

function Routing({row}:{row:Row}) {
  const split=row.split;
  if(!split) return null;
  const easy=split.easyCalls/(split.easyCalls+split.hardCalls);
  return <section className="split" data-selected={row.status==="route"}>
    <h4>{row.status==="route"?"Recommended split":"Alternative split · excluded from totals"}</h4>
    <div className="splitBar" aria-hidden="true"><div style={{width:easy*100+"%"}}/></div>
    <div className="row"><span>Easy · {split.easyCalls.toLocaleString("en-US")} calls · {split.easy.name}</span>
      <strong>{usd(split.easy.optimized)}</strong></div>
    <div className="row"><span>Difficult · {split.hardCalls.toLocaleString("en-US")} calls · {split.hard.name}</span>
      <strong>{usd(split.hard.optimized)}</strong></div>
    <div className="row splitTotal"><strong>Monthly split cost</strong><strong>{usd(split.optimized)}</strong></div>
    <p>{costDifference(row.current.optimized,split.optimized)} compared with optimising the current model alone.</p>
    <details>
      <summary>Routing assumptions and trade-offs</summary>
      <p>Both models pass the task filter. Easy calls use {split.easy.quality.tier} quality. {split.easy.quality.profile?.rationale} {split.easy.quality.profile && <a href={split.easy.quality.profile.source}>Evidence ↗</a>}</p>
      <p>Assumes a free rule-based classifier, equal token lengths and the same delay tolerance per group. Batch counts round down independently. New endpoints start cold. Check misrouted cases and latency before scaling.</p>
      <p>Easy · {split.easy.note}</p>
      <p>Difficult · {split.hard.note}</p>
    </details>
  </section>;
}

export function Recommendations({plan,lines}:{plan:Recommendation;lines:Draft[]}) {
  return <>
    <h2>Workload recommendations</h2>
    <p>Model selection and routing save {usd(plan.extra)}/mo beyond optimising the current models. This amount is already included in the total.</p>
    {plan.rows.map((row,index)=><article className="proposal recommendation" key={index}>
      <div className="row">
        <small>WORKLOAD {index+1} · {lines[index].task}</small>
        <span className="verdict" data-warning={row.status==="review" || !row.chosen.quality.eligible}>{decisionLabels[row.status]}</span>
      </div>
      <h3>{row.current.name} {row.status==="switch" && <>→ {row.chosen.name}</>}
        {row.status==="route" && row.split && <>+ {row.split.easy.name}</>}</h3>
      <p className="qualityFloor">{lines[index].quality} · {row.current.quality.tier} current tier</p>
      <div className="row lineQuote">
        <span>{usd(row.current.monthly)} → {usd(row.priced.optimized)}/mo</span>
        <strong>{row.saved>0?"Save "+usd(row.saved)+"/mo":"No additional savings"}</strong>
      </div>
      <p>{decision(row)}</p>
      <Routing row={row}/>
      {!row.split && Number(lines[index].easy)>0 && Number(lines[index].easy)<100 && <p>No eligible split. Check quality, model limits and whether the easy share includes a whole call that can move to a cheaper compact model.</p>}
      <OptionCards row={row}/>
      <p className="pilotCheck"><strong>What to test</strong> · {row.current.quality.check}</p>
    </article>)}
    <p>Estimates hold token counts constant. New models start with zero cache hits. Verify context limits, tool support, latency and output quality on real requests. No traffic is moved.</p>
  </>;
}
