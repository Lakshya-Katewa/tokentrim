"use client";
import {useState} from "react";
import {periodFigures,type SavingsFigures} from "./dashboard-values";
import {usd} from "./money";

type Props={figures:SavingsFigures;baseline:number;pricing:string};

export function SavingsDashboard({figures,baseline,pricing}:Props) {
  const [annual,setAnnual]=useState(false);
  const view=periodFigures(figures,baseline,annual);
  const period=annual?"Annual":"Monthly";
  return <div className="savingsBoard">
    <div className="periodHeader">
      <span>USD · List prices checked {pricing}</span>
      <div className="periodButtons" role="group" aria-label="Cost period">
        <button aria-pressed={!annual} onClick={()=>setAnnual(false)}>Monthly</button>
        <button aria-pressed={annual} onClick={()=>setAnnual(true)}>Annual</button>
      </div>
    </div>
    <dl className="spendMetrics" aria-label={period+" comparison"}>
      <div><dt>Current {period.toLowerCase()} cost</dt><dd>{usd(view.current)}</dd></div>
      <div><dt>Proposed {period.toLowerCase()} cost</dt><dd>{usd(view.proposed)}</dd></div>
      <div><dt>{period} savings</dt><dd>{usd(view.saved)}</dd></div>
      <div><dt>{annual?"Monthly":"Annual"} savings</dt><dd>{usd(annual?figures.saved:figures.annual)}</dd></div>
    </dl>
    <div className="contributions">
      <div className="reduction">
        <small>ESTIMATED REDUCTION</small>
        <strong>{view.percent}</strong>
        <p>{figures.saved===0?"No further savings found for these inputs.":"Compared with current models at uncached, on-demand rates."}</p>
      </div>
      <table>
        <caption>{period} savings by source</caption>
        <tbody>{view.sources.map(source=><tr key={source.label}>
          <th scope="row">{source.label}</th>
          <td aria-hidden="true"><div className="sourceTrack">
            <div className={source.amount<0?"negative":""} style={{width:source.width+"%"}}/>
          </div></td>
          <td>{source.amount<0?"−":""}{usd(Math.abs(source.amount))}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <details className="mathNotes">
      <summary>How these savings add up</summary>
      <p>We compare a full switch with a split for each workload, then price eligible batch and cache usage on the selected models. New models start with zero cache hits.</p>
      <dl>{view.sources.map(source=><div key={source.label}><dt>{source.label}</dt><dd>{source.help}</dd></div>)}</dl>
      <p>Annual estimates assume 12 identical months. We round only for display. Existing discounts, tokenization changes and fees can affect the actual bill. Meterline discounts are excluded.</p>
    </details>
  </div>;
}
