"use client";
import {useEffect, useState} from "react";
import {estimate, example, models, sources, providers, checked, type Workload} from "../engine/baseline";

const key = "tokentrim-v1";
function usd(n:number) {
  return n > 0 && n < .01 ? "<$0.01" : n.toLocaleString("en-US",{style:"currency",currency:"USD"});
}
function restore(value:string|null) {
  if (!value) return example;
  const line = JSON.parse(value);
  estimate(line);
  return line as Workload;
}
export default function Home() {
  const [line,set] = useState(example);
  const [saved,save] = useState<Workload|null>(null);
  const [status,message] = useState("");
  useEffect(()=>{
    const frame = requestAnimationFrame(()=> {
    try {
      set(restore(localStorage.getItem(key)));
      const report = localStorage.getItem(key+"-report");
      if(report) save(restore(report));
    } catch {message("Could not restore local data. Showing the example.");}
    });
    return () => cancelAnimationFrame(frame);
  },[]);
  function update(next:Workload){
    set(next);
    message("");
    try {
      estimate(next);
      localStorage.setItem(key,JSON.stringify(next));
    } catch { /* Incomplete edits leave the last valid draft intact. */ }
  }
  let result, error;
  try {result=estimate(line);} catch(e){error=(e as Error).message;}
  const comparison = result ? models.map(model => ({
    model, cost: estimate({...line, model:model.name}).monthly,
  })).sort((a,b)=>a.cost-b.cost) : [];
  const largest = Math.max(...comparison.map(row=>row.cost));
  const previous = saved && estimate(saved);
  return <main>
    <header><strong><i aria-hidden="true">◩</i> TokenTrim</strong><nav><a href="#compare">Compare</a><a href="#rates">Pricing</a></nav></header>
    <div className="hero">
      <small>LLM COST CALCULATOR</small>
      <h1>What does your<br/><em>workload cost?</em></h1>
      <p>Enter your usage once to compare monthly costs across six providers.</p>
    </div>
    <section className="calculator">
      <article>
        <div className="row"><h2>Your workload</h2><button className="link" onClick={()=>update(example)}>Load example</button></div>
        <label>Provider and model<select value={line.model} onChange={e=>update({...line,model:e.target.value})}>
          {providers.map(provider=><optgroup key={provider} label={provider}>
            {models.filter(m=>m.provider===provider).map(m=><option key={m.name} value={m.name}>{provider} · {m.name}</option>)}
          </optgroup>)}</select></label>
        <div className="inputs">
        {(["calls","input","output"] as const).map((field,i)=><label key={field}>
          {["Monthly API calls","Input tokens / call","Output tokens / call"][i]}
          <input inputMode="numeric" maxLength={10} value={line[field]} onChange={e=>update({...line,[field]:e.target.value})}/>
        </label>)}
        </div>
        <details>
          <summary>DeepSeek peak traffic · {line.peak ?? "100"}%</summary>
          <label>Calls during peak hours (%)
            <input inputMode="numeric" maxLength={3} value={line.peak ?? "100"} onChange={e=>update({...line,peak:e.target.value})}/>
          </label>
          <p>Weekdays 01:00–04:00 and 06:00–10:00 UTC except Chinese public holidays. Other calls cost half as much. Default assumes peak pricing.</p>
        </details>
        {error && <p role="alert">{error}</p>}
      </article>
      <aside aria-live="polite">
        <small>MONTHLY ESTIMATE · USD</small>
        <b>{result ? usd(result.monthly) : "—"}</b>
        {result && <>
          <div className="bar"><div style={{width:100*result.inputCost/result.monthly+"%"}}/></div>
          <div className="row"><span>Input tokens</span>{usd(result.inputCost)}</div>
          <div className="row"><span>Output tokens</span>{usd(result.outputCost)}</div>
          <div className="row annual">Annual estimate <strong>{usd(result.monthly*12)}</strong></div>
        </>}
        <button disabled={!result} onClick={()=>{
          try {
            localStorage.setItem(key+"-report",JSON.stringify(line));
            save(line); message("Snapshot saved in this browser.");
          } catch {message("Browser storage unavailable.");}
        }}>Save local snapshot ↓</button>
      </aside>
    </section>
    <p role="status">{status}</p>
    {previous && saved && <div className="row snapshot">
      <span>Saved · {saved.model} · {usd(previous.monthly)}/mo</span>
      <button className="link" onClick={()=>update(saved)}>Restore inputs</button>
    </div>}
    <section id="compare" aria-labelledby="comparison">
      <small>MODEL COMPARISON</small>
      <h2 id="comparison">Same traffic, different prices</h2>
      <p>Standard monthly rates for identical token counts. Quality and token usage may vary by model.</p>
      {result ? comparison.map(({model,cost}) => {
        const current = line.model === model.name;
        const difference = Math.abs(cost - result.monthly);
        return <button key={model.name} className="option" aria-pressed={current}
          onClick={()=>update({...line, model:model.name})}>
          <strong>{model.name}<br/><small>{model.provider}</small></strong>
          <span className="meter" aria-hidden="true"><span style={{width:100*cost/largest+"%"}}/></span>
          <strong>{usd(cost)}</strong>
          <span>{current ? "Selected" : difference === 0 ? "Same cost" : usd(difference) + (cost < result.monthly ? " less" : " more")}</span>
        </button>;
      }) : <p>Complete the workload above to compare costs.</p>}
    </section>
    <details id="rates" open>
      <summary>Standard rates per million tokens</summary>
      <p>Checked {checked}. DeepSeek shows peak rates. Off-peak rates are 50% lower.</p>
      {providers.map(provider=><div key={provider}>
        <a href={sources[provider]}>{provider} pricing ↗</a>
        {models.filter(m=>m.provider===provider).map(m=><div key={m.name}>
          <div className="row">{m.name}<span>${m.input} input · ${m.output} output</span></div>
          {m.longPrompt && <p>Above {m.longPrompt.above} input tokens: ${m.longPrompt.input} input · ${m.longPrompt.output} output</p>}
        </div>)}
      </div>)}
      <p>Calls × (input tokens × input rate + output tokens × output rate) ÷ 1,000,000.</p>
      <p>Text only. Excludes caching, batch discounts, tools and taxes. Check model limits separately.</p>

    </details>
  </main>;
}
