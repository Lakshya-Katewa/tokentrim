"use client";
import {WorkloadEditor} from "./workload-editor";
import {Share} from "./share";
import {Intake,type EntryControls} from "./intake";
import {assess} from "../engine/quality";
import {recommend} from "../engine/recommend";
import {Results} from "./results";
import {Recommendations} from "./recommendations";
import {usd} from "./money";
import {savings, pricingRules} from "../engine/savings";
import {useEffect, useRef, useState} from "react";
import {estimate, selectModel, sample, limit, restoreDraft, summarize, models, sources, providers, checked, type Draft} from "../engine/baseline";

const key = "tokentrim-v1";
export default function Home() {
  const editor=useRef<HTMLSelectElement>(null);
  const activeJob=useRef<HTMLButtonElement>(null);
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
      } catch {message("Couldn’t restore the draft. Showing example data. Changes may be lost on reload.");}
      try {
        const report = localStorage.getItem(key+"-report");
        if (report) save(restoreDraft(report));
      } catch {message("Some local data could not be restored. Check the workloads before sharing.");}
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
  function focusJob(findError=false) {
    requestAnimationFrame(()=>{
      const button=activeJob.current;
      const picker=button?.parentElement;
      if(button && picker) {
        const offset=button.getBoundingClientRect().left-picker.getBoundingClientRect().left;
        picker.scrollLeft+=offset-(picker.clientWidth-button.offsetWidth)/2;
      }
      if(findError) {
        const field=editor.current?.closest("article")?.querySelector<HTMLInputElement>('[aria-invalid="true"]:enabled');
        if(field) {
          const details=field.closest("details");
          if(details) details.open=true;
          field.focus();
          return;
        }
      }
      editor.current?.focus();
    });
  }
  function openJob(next:Draft[],index:number) {
    change(next,index);
    focusJob();
  }
  function update(next:Draft) {
    change(lines.map((item,i)=>i===active ? next : item),active);
  }
  const line=lines[active];
  const {rows,total:result}=summarize(lines);
  const incomplete=rows.findIndex(row=>!row.cost);
  const {cost:selected}=rows[active];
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
      {reviewing ? <h1 className="reviewTitle">Your workloads</h1> : <h2>Your workloads</h2>}<small>{models.length} MODELS · {providers.length} PROVIDERS</small>
    </div>
    <Intake controls={controls} count={lines.length} onReview={review} apply={(drafts,append)=>
      change(append?[...lines,...drafts]:drafts,append?lines.length:0)}/>
    {!reviewing && <>
    <p>{isExample
      ? "Example data. Replace the numbers with your own monthly usage."
      : "Select a workload to edit. The estimate combines all workloads."}</p>
    <div className="jobPicker" role="group" aria-label="Select a workload">
      {lines.map((item,i)=><button key={i} ref={i===active?activeJob:null} aria-pressed={i===active} onClick={()=>{select(i);focusJob();}}>
        <span>{i+1} · {item.task}</span>
        <strong>{item.model}</strong>
        <span>{rows[i].cost ? usd(rows[i].cost.monthly)+"/mo" : "Needs input"}</span>
      </button>)}
      <button disabled={lines.length>=limit} onClick={()=>openJob([...lines,
        {...sample,calls:"",input:"",output:""}],lines.length)}>{lines.length>=limit?"10 workload limit":"+ Add workload"}</button>
    </div>
    <section className="calculator">
      <WorkloadEditor key={active} line={line} index={active} editor={editor} update={update}
        duplicate={lines.length>=limit?undefined:()=>openJob([...lines,{...line}],lines.length)}
        remove={lines.length===1?undefined:()=>{
          if(confirm("Remove this workload?")) openJob(lines.filter((_,i)=>i!==active),Math.max(0,active-1));
        }}/>
      <aside aria-live="polite">
        <small>MONTHLY ESTIMATE · USD · ALL WORKLOADS</small>
        <b>{result ? usd(result.monthly) : "—"}</b>
        {!result && <p>Complete every workload to see the combined cost.</p>}
        {result && <>
          <div className="bar"><div style={{width:100*result.inputCost/result.monthly+"%"}}/></div>
          <div className="row"><span>Input tokens</span>{usd(result.inputCost)}</div>
          <div className="row"><span>Output tokens</span>{usd(result.outputCost)}</div>
          <div className="row annual">Annual estimate <strong>{usd(result.monthly*12)}</strong></div>
        </>}
        {rows.map((row,i)=><div className="row" key={i}>
          <span>{i+1} · {lines[i].model}</span>{row.cost ? usd(row.cost.monthly) :
            <button className="fixJob" onClick={()=>{select(i);focusJob(true);}}>Edit workload {i+1}</button>}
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
    <section id="recommendations" aria-labelledby="plan-title">
      <small>{isExample?"EXAMPLE":"SAVINGS PLAN"} · {lines.length} WORKLOAD{lines.length===1?"":"S"}</small>
      <h2 id="plan-title">Your cost comparison</h2>
      {alternatives && result ? <>
        <Results plan={alternatives} baseline={result.monthly} pricing={checked}/>
        <div className="planLinks"><a href="#calculator">↑ Edit workloads</a><a href="#compare">Compare model prices ↓</a></div>
        <Recommendations plan={alternatives} lines={lines}/>
        <div id="share-report"><Share key={JSON.stringify(lines)} lines={lines}/></div>
      </> : <div>
        <p>Complete all workloads to see recommendations.</p>
        {incomplete>=0 && <button onClick={()=>{select(incomplete);focusJob(true);}}>
          Fix workload {incomplete+1}
        </button>}
      </div>}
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
      <p>Checked {checked}. DeepSeek direct has two models. Its off-peak rates are half the listed peak rates. Set the share of calls during peak hours in Advanced settings. The default is 100% peak. DeepInfra hosts three DeepSeek alternatives at separate rates.</p>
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
      <p>Cache writes include the base input cost. Reads apply only to the shared prefix. Each workload starts with at least one miss. Use the share of tokens in an eligible, reusable prefix. We count cache savings only when reads outweigh write premiums. For OpenAI, automatic writes can increase actual costs even when projected savings are zero. Implicit caches assume no storage fee. A dash means no verified saving is included. Prices use the standard input rate for the applicable prompt length.</p>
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
