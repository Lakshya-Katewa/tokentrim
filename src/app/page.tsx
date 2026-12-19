"use client";
import {Share} from "./share";
import {Intake,type EntryControls} from "./intake";
import {assess} from "../engine/quality";
import {recommend} from "../engine/recommend";
import {Recommendations} from "./recommendations";
import {usd} from "./money";
import {savings, pricingRules} from "../engine/savings";
import {useEffect, useRef, useState} from "react";
import {estimate, selectModel, suggestedEasy, sample, tasks, qualities, limit, restoreDraft, summarize, models, sources, providers, checked, type Draft} from "../engine/baseline";

const key = "tokentrim-v1";
export default function Home() {
  const editor=useRef<HTMLSelectElement>(null);
  const controls=useRef<EntryControls>(null);
  const [reviewing,review]=useState(false);
  const [showAll,toggleAll] = useState(false);
  const [lines,set] = useState<Draft[]>([sample]);
  const [active,select] = useState(0);
  const [saved,save] = useState<Draft[]|null>(null);
  const [status,message] = useState("");
  useEffect(()=>{
    const frame = requestAnimationFrame(()=> {
      try {
        const draft = localStorage.getItem(key);
        if (draft) set(restoreDraft(draft));
        const report = localStorage.getItem(key+"-report");
        if (report) save(restoreDraft(report));
      } catch {message("Some local data could not be restored.");}
    });
    return () => cancelAnimationFrame(frame);
  },[]);
  function change(next:Draft[],index:number) {
    set(next);
    select(index);
    message("");
    try { localStorage.setItem(key,JSON.stringify(next)); }
    catch { message("Draft changes could not be saved on this device."); }
  }
  function update(next:Draft) {
    change(lines.map((item,i)=>i===active ? next : item),active);
  }
  const line=lines[active];
  const {rows,total:result}=summarize(lines);
  const {error,cost:selected}=rows[active];
  const comparison = selected ? models.map(model => ({
    model, quality:assess(model.name,line.task,line.quality), cost: estimate({...line, model:model.name}).monthly,
  })).sort((a,b)=>a.cost-b.cost) : [];
  const matches = comparison.filter(item=>item.quality.eligible);
  const visible = showAll ? comparison : matches;
  const largest = Math.max(0,...visible.map(row=>row.cost));
  const currentQuality = assess(line.model,line.task,line.quality);
  const plan = result ? savings(lines) : null;
  const alternatives = result ? recommend(lines) : null;
  const previous = saved && summarize(saved).total;
  const isExample=lines.length===1 && Object.entries(sample).every(([k,v])=>line[k as keyof Draft]===v) && (line.peak??"100")==="100" && !(Number(line.easy)||Number(line.hits)) && line.strategy!=="retain";
  return <main>
    <header className="siteHeader">
      <strong><i aria-hidden="true"/> TokenTrim</strong>
      {!reviewing && <nav aria-label="Main">
        <a href="#recommendations">Savings plan</a><a href="#compare">Compare</a>
        <a href="#rates">Pricing</a><a href="#faq">FAQ</a>
      </nav>}
    </header>
    {!reviewing && <section className="hero" aria-labelledby="headline">
      <div>
        <small>FREE LLM COST CALCULATOR</small>
        <h1 id="headline">Find savings in<br/><em>your API bill.</em></h1>
        <p>Compare {models.length} models across {providers.length} providers. See how switching models, caching prompts and batching requests could lower your monthly costs.</p>
        <div className="heroActions">
          <a className="cta" href="#calculator" onClick={event=>{
            event.preventDefault();
            controls.current?.manual();
            requestAnimationFrame(()=>{
              document.getElementById("calculator")?.scrollIntoView();
              editor.current?.focus();
            });
          }}>
            Calculate my costs <span aria-hidden="true">↓</span>
          </a>
          <button onClick={()=>controls.current?.english()}>Describe in English</button>
        </div>
        <span className="accessNote">No account required · See results before sharing</span>
      </div>
      <div className="receipt">
        <small>{isExample?"EXAMPLE":"YOUR ESTIMATE"} · USD / MONTH</small>
        {result && alternatives ? <>
          <h2>{lines.length===1 ? line.model : lines.length+" workloads"}</h2>
          <div className="costPair">
            <div>Current<strong>{usd(result.monthly)}</strong></div>
            <div>Proposed<strong>{usd(alternatives.optimized)}</strong></div>
          </div>
          <div className="costTrack" aria-hidden="true">
            <span style={{width:(result.monthly?100*alternatives.optimized/result.monthly:0)+"%"}}/>
          </div>
          <div className="savingLine">Potential savings <strong>{usd(alternatives.saved)}</strong></div>
          <a href="#recommendations">See the assumptions <span aria-hidden="true">↘</span></a>
        </> : <h2>Complete your workloads to compare costs.</h2>}
      </div>
    </section>}
    <div id="calculator" className="row">
      <h2>Your workloads</h2><small>{models.length} MODELS · {providers.length} PROVIDERS</small>
    </div>
    <Intake controls={controls} count={lines.length} onReview={review} apply={(drafts,append)=>
      change(append?[...lines,...drafts]:drafts,append?lines.length:0)}/>
    {!reviewing && <>
    <p>{isExample
      ? "Example data. Replace the numbers with your own monthly usage."
      : "Select a workload to edit. The estimate combines all workloads."}</p>
    <div className="workloads" role="group" aria-label="Select a workload">
      {lines.map((item,i)=><button key={i} aria-pressed={i===active} onClick={()=>select(i)}>
        {i+1} · {item.task} · {rows[i].cost ? usd(rows[i].cost.monthly) : "Needs input"}
      </button>)}
      <button disabled={lines.length>=limit} onClick={()=>change([...lines,
        {...sample,calls:"",input:"",output:""}],lines.length)}>+ Add workload</button>
    </div>
    <section className="calculator">
      <article>
        <div className="row"><h2>Workload {active+1}</h2>
          <button className="link" onClick={()=>{if(confirm("Replace this workload with the example?")) update(sample);}}>Load example</button></div>
        <label>Provider and model<select ref={editor} value={line.model} onChange={e=>update(selectModel(line,e.target.value))}>
          {providers.map(provider=><optgroup key={provider} label={provider}>
            {models.filter(m=>m.provider===provider).map(m=><option key={m.name} value={m.name}>{provider} · {m.name}</option>)}
          </optgroup>)}</select></label>
        <div className="inputs">
        {(["calls","input","output"] as const).map((field,i)=><label key={field}>
          {["Monthly API calls","Input tokens / call","Output tokens / call"][i]}
          <input inputMode="numeric" maxLength={10} value={line[field]} onChange={e=>update({...line,[field]:e.target.value})}/>
        </label>)}
        </div>
        <label>Task type<select value={line.task} onChange={e=>update({...line,task:e.target.value,easy:suggestedEasy(e.target.value)})}>
          {tasks.map(t=><option key={t}>{t}</option>)}
        </select></label>
        <label>Quality requirement<select value={line.quality} onChange={e=>update({...line,quality:e.target.value})}>
          {qualities.map(q=><option key={q}>{q}</option>)}
        </select></label>
        <p className="qualityNote">Current model · {currentQuality.tier} for {line.task}.
          {" "}{currentQuality.eligible ? "" : "Outside the selected quality filter. "}
          <a href="#compare">See evidence ↓</a></p>
        {(["prefix","hits","batch","easy"] as const).map(field=>{
          const title={prefix:"Input tokens in a repeated prefix",hits:"Expected cache hit rate",batch:"Calls that can wait 24 hours",easy:"Easy calls eligible for routing"}[field];
          const value=line[field] ?? (field==="easy" ? suggestedEasy(line.task) : "0");
          return <div key={field} className="share">
            <label htmlFor={field}>{title} (%)</label>
            <div className="row">
              <input type="range" aria-label={title+" slider"} min="0" max="100"
                value={Number(value) || 0} onChange={e=>update({...line,[field]:e.target.value})}/>
              <input id={field} inputMode="numeric" maxLength={3} value={value}
                onChange={e=>update({...line,[field]:e.target.value})}/>
            </div>
            {field==="easy" && <>
              <p className="hint">{suggestedEasy(line.task)==="20"
                ? "We start at 20% for repetitive labels and fixed-format extraction. This is a pilot assumption."
                : "Starts at 0% until you identify routine calls."} Use a rule such as a known intent or a fixed template. Changing task resets this share.</p>
              <label className="allModels"><input type="checkbox" checked={line.strategy==="retain"}
                onChange={e=>update({...line,strategy:e.target.checked?"retain":"auto"})}/>
                Keep difficult calls on the current model</label>
              <p className="hint">Unchecked allows a full switch. At 100% easy, all calls can move.</p>
            </>}
            {field==="hits" && <p className="hint">Share of synchronous calls that reuse the exact prefix within its cache lifetime. Use observed hits where possible. Leave at 0 if unsure. Changing models resets this rate.</p>}
          </div>;
        })}
        <details>
          <summary>DeepSeek direct peak traffic · {line.peak ?? "100"}%</summary>
          <label>Calls during peak hours (%)
            <input inputMode="numeric" maxLength={3} value={line.peak ?? "100"} onChange={e=>update({...line,peak:e.target.value})}/>
          </label>
          <p>Weekdays 01:00–04:00 and 06:00–10:00 UTC except Chinese public holidays. Other calls cost half as much. Default assumes peak pricing.</p>
        </details>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button className="link" disabled={lines.length>=limit}
            onClick={()=>change([...lines,{...line}],lines.length)}>Duplicate</button>
          <button className="link" disabled={lines.length===1} onClick={()=>{
            if(confirm("Remove this workload?")) change(lines.filter((_,i)=>i!==active),Math.max(0,active-1));
          }}>Remove</button>
        </div>
      </article>
      <aside aria-live="polite">
        <small>MONTHLY ESTIMATE · USD · ALL WORKLOADS</small>
        <b>{result ? usd(result.monthly) : "—"}</b>
        {result && <>
          <div className="bar"><div style={{width:100*result.inputCost/result.monthly+"%"}}/></div>
          <div className="row"><span>Input tokens</span>{usd(result.inputCost)}</div>
          <div className="row"><span>Output tokens</span>{usd(result.outputCost)}</div>
          <div className="row annual">Annual estimate <strong>{usd(result.monthly*12)}</strong></div>
        </>}
        {rows.map((row,i)=><div className="row" key={i}>
          <span>{i+1} · {lines[i].model}</span>{row.cost ? usd(row.cost.monthly) : "Needs input"}
        </div>)}
        {plan && <div className="savings">
          <small>SAME MODELS · ESTIMATED SAVINGS</small>
          <h2>{usd(plan.saved)} / month</h2>
          <div className="row">Prompt caching <strong>{usd(plan.cache)}</strong></div>
          <div className="row">Batch processing <strong>{usd(plan.batch)}</strong></div>
          <div className="row subtotal">Optimised monthly cost <strong>{usd(plan.optimized)}</strong></div>
          <div className="row">Annual savings <strong>{usd(plan.annual)}</strong></div>
          {plan.saved===0 && <p>No savings from these assumptions. Check your hit rate and delay tolerance.</p>}
          <details open>
            <summary>How the estimate works</summary>
            <p>Compared with uncached, on-demand usage. Existing discounts may reduce actual savings. We compare caching alone with batching delayed calls and caching the rest.</p>
            {plan.rows.map((item,i)=><p key={i}><strong>{i+1} · {lines[i].model} · {usd(item.optimized)}/mo</strong><br/>{item.note}</p>)}
          </details>
          <details>
            <summary>Optional Meterline estimate</summary>
            <p>Assuming an extra 20% off the remaining bill, save another {usd(plan.commitment)} per month. Estimated contract cost {usd(plan.contract)}/mo. Excluded from headline savings.</p>
          </details>
        </div>}
        <button disabled={!result} onClick={()=>{
          try {
            localStorage.setItem(key+"-report",JSON.stringify(lines));
            save(lines); message("Snapshot saved in this browser.");
          } catch {message("Browser storage unavailable.");}
        }}>Save local snapshot ↓</button>
      </aside>
    </section>
    <p role="status">{status}</p>
    {previous && saved && <div className="row snapshot">
      <span>Saved · {saved.length} workload(s) · {usd(previous.monthly)}/mo</span>
      <button className="link" onClick={()=>{if(confirm("Replace all workloads with the saved snapshot?")) change(saved,0);}}>Restore inputs</button>
    </div>}
    <div className="row privacy">
      Clearing local data leaves public reports online.
      <button className="link" onClick={()=>{
        if(!confirm("Delete the local draft and saved snapshot?")) return;
        try {
          localStorage.removeItem(key);
          localStorage.removeItem(key+"-report");
          set([sample]); select(0); save(null); message("Local data cleared. Showing the example.");
        } catch {message("Browser storage could not be cleared.");}
      }}>Clear local data</button>
    </div>
    {result && <Share key={JSON.stringify(lines)} lines={lines}/>}
    <section id="recommendations" aria-labelledby="plan-title">
      <small>MODEL RECOMMENDATIONS</small>
      <h2 id="plan-title">Your lowest-cost options</h2>
      {alternatives ? <Recommendations plan={alternatives} lines={lines}/> :
        <p>Complete all workloads to see recommendations.</p>}
    </section>
    <section id="compare" aria-labelledby="comparison">
      <small>MODEL COMPARISON</small>
      <h2 id="comparison">Workload {active+1} · {line.task}</h2>
      <p>{line.quality} · {matches.length} of {models.length} models pass the task filter. Prices assume identical token counts. Selecting a model replaces this workload’s baseline.</p>
      <div className="evidence">
        <strong>{line.model} · {currentQuality.tier}</strong>
        <p>{currentQuality.profile?.rationale}</p>
        <a href={currentQuality.profile?.source}>Current model evidence ↗</a>
        <p>{currentQuality.check}</p>
      </div>
      <p>Frontier requires top-end evidence for the task. Good enough includes Balanced. Cheapest also includes Economy. Unrated entries lack sufficient evidence or confirmed availability. These judgments do not verify context limits or guarantee performance.</p>
      <label className="allModels"><input type="checkbox" checked={showAll}
        onChange={event=>toggleAll(event.target.checked)}/> Show all list prices, including excluded models</label>
      {selected && matches.length===0 && <p role="status">No verified matches for this requirement. Your current model is unchanged.</p>}
      {selected ? visible.map(({model,cost,quality}) => {
        const current = line.model === model.name;
        const difference = Math.abs(cost - selected.monthly);
        return <div className="candidate" key={model.name}>
          <button className="option" aria-pressed={current} disabled={!quality.eligible}
            onClick={()=>update(selectModel(line,model.name))}>
            <strong>{model.name}<br/><small>{model.provider} · {quality.tier}</small></strong>
            <span className="meter" aria-hidden="true"><span style={{width:100*cost/largest+"%"}}/></span>
            <strong>{usd(cost)}</strong>
            <span>{!quality.eligible ? "Excluded" : current ? "Selected" : difference < 1e-9 ? "Same cost" : usd(difference) + (cost < selected.monthly ? " less" : " more")}</span>
          </button>
          <details>
            <summary>Why {quality.tier} for {line.task}?</summary>
            <p>{quality.profile?.rationale}</p>
            <a href={quality.profile?.source}>Review source for {model.name} ↗</a>
          </details>
        </div>;
      }) : <p>Complete the workload above to compare costs.</p>}
    </section>
    <details id="rates" open>
      <summary>Standard rates per million tokens</summary>
      <p>Checked {checked}. DeepSeek direct has two models. Its off-peak rates are half the listed peak rates. DeepInfra hosts three DeepSeek alternatives at separate rates.</p>
      {providers.map(provider=><div key={provider}>
        <a href={sources[provider]}>{provider} pricing ↗</a>
        {models.filter(m=>m.provider===provider).map(m=><div key={m.name}>
          <div className="row">{m.name}<span>${m.input} input · ${m.output} output</span></div>
          {m.longPrompt && <p>Above {m.longPrompt.above} input tokens: ${m.longPrompt.input} input · ${m.longPrompt.output} output</p>}
        </div>)}
      </div>)}
      <p>Calls × (input tokens × input rate + output tokens × output rate) ÷ 1,000,000.</p>
      <p>Standard text rates exclude tools and taxes. Check model limits separately. Cache and batch scenarios are shown separately from list prices.</p>

    </details>
    <details id="rules">
      <summary>Cache and batch assumptions</summary>
      <p>Cache writes include the base input cost. Reads apply only to the shared prefix. Each workload starts with at least one miss. Implicit caches assume no storage fee. A dash means no verified saving is included. Prices use the standard input rate for the applicable prompt length.</p>
      {models.map(model=>{
        const {cache,batch}=pricingRules(model);
        return <p key={model.name}><strong>{model.name}</strong> · Cache {cache ?
          (cache.minimum>1 ? cache.minimum+" tokens minimum" : "use measured eligible tokens")+
          ", "+cache.lifetime+", "+cache.write+"× write, "+Number(cache.read.toFixed(5))+"× read" : "—"}
          {" · Batch "}{batch ? batch+"× input and output" : "—"}</p>;
      })}
    </details>
    <section id="faq">
      <h2>Frequently asked questions</h2>
      <details><summary>Is my data stored?</summary>Manual drafts and local snapshots stay in browser storage. Creating a public report saves structured usage and estimates online for anyone with the link. Submitting a description sends text to our server and, when enabled, Google Gemini. We keep request IDs and hashed network identifiers for usage limits. The offline example runs locally. Use Clear local data to remove drafts and local snapshots on this device.</details>
      <details><summary>How accurate is this?</summary>We multiply average token counts by published text rates. Actual bills can vary with tokenization, context length, discounts, tools and taxes.</details>
      <details><summary>What counts as one call?</summary>Count each billable model request. One chat or agent run can make several calls.</details>
      <details><summary>Where can I find token counts?</summary>Divide your monthly input and output token totals by the number of requests for that model. Use billed output including reasoning tokens when applicable.</details>
      <details><summary>Will a cheaper model work as well?</summary>Price alone cannot tell you. Test representative requests and compare accuracy, speed and failure rates before switching.</details>
    </section>
    <footer className="row">TokenTrim · Built for Meterline <a href="#calculator">Back to calculator ↑</a></footer>
    </>}
  </main>;
}
