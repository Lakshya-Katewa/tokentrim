"use client";
import {useEffect,useRef,useState,useImperativeHandle,type Ref} from "react";
import {limit,models,providers,qualities,tasks,type Draft} from "../engine/baseline";
import {cardsFrom,editCard,validateCard,type Card} from "../contracts/review";
import {toDrafts} from "../contracts/workload";
import {fieldNames} from "../contracts/intake";

const example="Our chat bot makes 40k monthly API calls on Claude Sonnet 4.6 with 2,000 input and 500 output tokens per call. Good enough is fine. No shared prefix or batch traffic.";
const sample={provider:"Anthropic",model:"Claude Sonnet 4.6",monthlyRequests:40000,inputTokens:2000,
  outputTokens:500,task:"Chat",quality:"Good enough is fine",repeatedPrefix:0,batchEligible:0,
  inferredFields:[],volumeUnit:"api_calls"};
const labels={provider:"Billing provider",model:"Model",monthlyRequests:"Monthly API calls",
  inputTokens:"Input tokens / call",outputTokens:"Output tokens / call",task:"Task type",
  quality:"Quality requirement",repeatedPrefix:"Repeated prefix (%)",batchEligible:"Batch eligible (%)"};
export type EntryControls={english:()=>void;manual:()=>void};
type Props={controls:Ref<EntryControls>;count:number; onReview:(active:boolean)=>void; apply:(drafts:Draft[],append:boolean)=>void};

export function Intake({controls,count,onReview,apply}:Props) {
  const [open,show]=useState(false);
  const description=useRef<HTMLTextAreaElement>(null);
  function openDescription() {
    show(true);
    requestAnimationFrame(()=>{
      description.current?.focus({preventScroll:true});
      document.getElementById("calculator")?.scrollIntoView();
    });
  }
  const [text,write]=useState("");
  const [cards,setCards]=useState<Card[]>([]);
  const [choice,choose]=useState("");
  const [busy,wait]=useState(false);
  const [error,warn]=useState("");
  const [demo,setDemo]=useState(false);
  const pending=useRef<AbortController|null>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const manual=useRef<HTMLButtonElement>(null);
  useEffect(()=>()=>pending.current?.abort(),[]);
  function cancel() {
    pending.current?.abort();
    pending.current=null;
    wait(false);
    warn("");
  }
  function openManual() {
    cancel();
    show(false);
  }
  useImperativeHandle(controls,()=>({english:openDescription,manual:openManual}));
  function close() {
    cancel();
    setCards([]);
    choose("");
    onReview(false);
    show(false);
    write("");
    requestAnimationFrame(()=>manual.current?.focus());
  }
  function review(data:unknown,preview=false) {
    setCards(cardsFrom(data));
    setDemo(preview);
    warn("");
    onReview(true);
    requestAnimationFrame(()=>heading.current?.focus());
  }
  async function extract() {
    if(pending.current || !text.trim()) return;
    const controller=new AbortController();
    pending.current=controller;
    wait(true);
    warn("");
    const timer=setTimeout(()=>controller.abort(),13000);
    try {
      const response=await fetch("/api/intake",{method:"POST",signal:controller.signal,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({description:text,requestId:crypto.randomUUID()})});
      if(pending.current!==controller) return;
      if(!response.ok) {
        warn(response.status===429 ? "Usage limit reached. Try again later or use manual entry." :
          response.status===403 ? "AI is unavailable for this location or site. Use manual entry or the offline example." :
          response.status===503 ? "AI extraction is unavailable. Use manual entry or try the offline example." :
          "We couldn’t parse this description. Try editing it or use manual entry.");
        return;
      }
      const data=await response.json();
      if(pending.current===controller && !controller.signal.aborted) review(data);
    } catch {
      if(pending.current===controller) warn("Extraction failed or timed out. Try again or use manual entry.");
    } finally {
      clearTimeout(timer);
      if(pending.current===controller) {pending.current=null; wait(false);}
    }
  }
  const results=cards.map(validateCard);
  const total=cards.length+(choice==="append"?count:0);
  const ready=choice && total<=limit && results.every(result=>result.success);
  return <div className="intake">
    {!cards.length ? <>
      <div className="workloads" role="group" aria-label="Entry method">
        <button ref={manual} aria-pressed={!open} onClick={openManual}>Manual entry</button>
        <button aria-pressed={open} onClick={openDescription}>Describe workload</button>
      </div>
      {open && <div className="draftPanel">
        <div className="row"><h2>Describe your traffic</h2>
          <button className="link" disabled={busy} onClick={()=>{write(example);warn("");}}>Load sample</button></div>
        <p>Include the model, monthly API calls and average tokens per call. AI extraction is for professional use by adults (18+) in supported regions.</p>
        <p>Submitting sends your description to TokenTrim and Google Gemini. Google may use free-tier inputs and outputs for product improvement, including human review. Omit personal, confidential and sensitive data. <a href="https://ai.google.dev/gemini-api/terms">Google’s data terms ↗</a></p>
        <textarea ref={description} aria-label="Workload description" maxLength={2000} rows={5} value={text} disabled={busy}
          placeholder="We use Claude Sonnet 4.6 for 40k chat requests a month…"
          onChange={e=>{write(e.target.value);warn("");}}/>
        <div className="row"><span role="status">{busy?"Extracting workloads…":error}</span><span>{text.length}/2000</span></div>
        <button disabled={busy || !text.trim()} onClick={extract}>Review extracted workloads</button>
        {busy ? <button className="link" onClick={cancel}>Cancel extraction</button> :
          <button className="link" onClick={()=>review({workloads:[sample]},true)}>Try offline example</button>}
      </div>}
    </> : <>
      <h2 tabIndex={-1} ref={heading}>{demo?"Offline example":"Review extracted workloads"}</h2>
      <p>{demo?example:text}</p>
      <p>Check every value. Estimated fields need verification. Enter 0% if no traffic qualifies. Cache hits and easy routing start at 0%, peak traffic at 100%. Adjust these in the calculator.</p>
      {cards.map((card,index)=>{
        const options:Partial<Record<keyof Card["values"],readonly string[]>>={
          provider:providers,model:models.filter(m=>m.provider===card.values.provider).map(m=>m.name),
          task:tasks,quality:qualities};
        const result=results[index];
        const errors=result.error?.issues??[];
        return <div className="draftPanel" key={card.id}>
          <div className="row"><h2>Workload {index+1}</h2>
            <div className="workloads">
              {index>0 && <button onClick={()=>{
                const next=[...cards];
                next.splice(index,1);
                next.splice(index-1,0,card);
                setCards(next);
              }}>Move up</button>}
              {cards.length>1 && <button onClick={()=>setCards(cards.filter(c=>c!==card))}>Remove</button>}
            </div></div>
          {card.original.needsCallCount && <p>Confirm monthly billable API calls below. A session or ticket may involve multiple calls.</p>}
          <div className="draftFields">{fieldNames.map(key=>{
            const value=card.values[key];
            const issue=errors.find(issue=>issue.path[0]===key);
            const badge=!value?"Missing":issue?"Invalid":card.edited[key]?"Edited":
              card.original.inferredFields.includes(key)?"Estimated":"Stated";
            const update=(next:string)=>setCards(cards.map(c=>c===card?editCard(c,key,next):c));
            return <label key={key}>{labels[key]} <span data-state={badge}>{badge}</span>
              {options[key] ? <select value={value} disabled={key==="model" && !card.values.provider}
                onChange={e=>update(e.target.value)}>
                <option value="">Select…</option>
                {options[key].map(option=><option key={option}>{option}</option>)}
              </select> : <input inputMode="numeric" maxLength={10} value={value} aria-invalid={!!issue}
                onChange={e=>update(e.target.value)}/>}
              {issue && value && <span role="alert">{issue.code==="custom"?issue.message:
                key==="monthlyRequests"?"Enter 1–1,000,000,000 whole calls.":
                key.endsWith("Tokens")?"Enter 0–200,000 whole tokens.":"Enter a whole percentage from 0 to 100."}</span>}
            </label>;
          })}</div>
        </div>;
      })}
      <label>Apply reviewed workloads
        <select value={choice} onChange={e=>choose(e.target.value)}>
          <option value="">Choose how to apply…</option>
          <option value="replace">Replace current {count} · {cards.length} total</option>
          <option value="append">Append to current {count} · {count+cards.length} total</option>
        </select>
      </label>
      <p role="status">{total>limit?"Maximum 10 workloads. Remove a job or choose Replace.":
        results.some(r=>!r.success)?"Complete missing fields and fix invalid values before calculating.":""}</p>
      <button disabled={!ready} onClick={()=>{
        if(!ready) return;
        apply(toDrafts(results.map(r=>r.data)),choice==="append");
        close();
      }}>Use these workloads and calculate</button>
      <button className="link" onClick={close}>Cancel review and keep current workloads</button>
    </>}
  </div>;
}
