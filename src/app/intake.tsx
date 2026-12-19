"use client";
import {useEffect,useRef,useState,useImperativeHandle,type Ref} from "react";
import {limit,type Draft} from "../engine/baseline";
import {cardsFrom,inspectCard,type Card} from "../contracts/review";
import {toDrafts} from "../contracts/workload";
import {ReviewCard} from "./review-card";

const example="Our chat bot makes 40k monthly API calls on Claude Sonnet 4.6 with 2,000 input and 500 output tokens per call. Good enough is fine. No shared prefix or batch traffic.";
const sample={provider:"Anthropic",model:"Claude Sonnet 4.6",monthlyRequests:40000,inputTokens:2000,
  outputTokens:500,task:"Chat",quality:"Good enough is fine",repeatedPrefix:0,batchEligible:0,
  inferredFields:[],volumeUnit:"api_calls"};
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
  const modified=useRef(false);
  const [choice,choose]=useState("");
  const [busy,wait]=useState(false);
  const [slow,setSlow]=useState(false);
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
  function close(applied=false,back=false) {
    if(!applied && modified.current && !confirm("Discard your review edits? Your description and current calculator workloads will be kept.")) return;
    modified.current=false;
    cancel();
    setCards([]);
    choose("");
    onReview(false);
    show(false);
    if(applied) write("");
    if(back) openDescription();
    else requestAnimationFrame(()=>manual.current?.focus());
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
    setSlow(false);
    const reminder=setTimeout(()=>{if(pending.current===controller)setSlow(true);},4500);
    warn("");
    const timer=setTimeout(()=>controller.abort(),13000);
    try {
      const response=await fetch("/api/intake",{method:"POST",signal:controller.signal,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({description:text,requestId:crypto.randomUUID()})});
      if(pending.current!==controller) return;
      if(!response.ok) {
        warn(response.status===504 ? "Extraction timed out. Your text is still here. Try again or use manual entry." :
          response.status===413 ? "This description is too large. Shorten it before trying again." :
          response.status===429 ? "Usage limit reached. Try again later or use manual entry." :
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
      clearTimeout(reminder);
      clearTimeout(timer);
      if(pending.current===controller) {pending.current=null; wait(false);}
    }
  }
  const checks=cards.map(inspectCard);
  const problems=checks.reduce((sum,c)=>sum+c.problems,0);
  const estimates=checks.reduce((sum,c)=>sum+c.estimates,0);
  function jumpToProblem() {
    document.querySelector<HTMLElement>('.draftFields [aria-invalid="true"]:enabled')?.focus();
  }
  function arrange(next:Card[],index:number) {
    modified.current=true;
    setCards(next);
    requestAnimationFrame(()=>document.getElementById("review-"+next[index].id)?.focus());
  }
  const total=cards.length+(choice==="append"?count:0);
  const ready=choice && total<=limit && checks.every(c=>c.result.success);
  return <div className="intake">
    {!cards.length ? <>
      <div className="workloads" role="group" aria-label="Entry method">
        <button ref={manual} aria-pressed={!open} onClick={openManual}>Manual entry</button>
        <button aria-pressed={open} onClick={openDescription}>Describe workload</button>
      </div>
      {open && <section className="draftPanel describePanel" aria-labelledby="describe-title">
        <small>01 · DESCRIBE YOUR WORKLOAD</small>
        <div className="row"><h2 id="describe-title">What do you use AI for?</h2>
          <button className="link" disabled={busy} onClick={()=>{
            if(text.trim() && text!==example && !confirm("Replace your description with the sample?")) return;
            write(example);warn("");description.current?.focus();
          }}>Load sample</button></div>
        <p id="description-help">Include the model, monthly API calls and average input and output tokens. Leave gaps if you’re unsure. You can fill them in during review.</p>
        <textarea ref={description} aria-label="Workload description" aria-describedby="description-help data-terms"
          maxLength={2000} rows={5} value={text} readOnly={busy}
          placeholder="We run a support bot on Claude Sonnet 4.6 with 40k monthly API calls. Each call averages 2,000 input and 500 output tokens…"
          onChange={e=>{write(e.target.value);warn("");}}/>
        <div className="counter"><span>Up to {limit} workloads</span><span>{text.length} / 2,000</span></div>
        <p id="data-terms">For professional use by adults (18+) in supported regions. TokenTrim sends submitted text to Google Gemini. Google may use free-tier data for product improvement and human review. Omit personal and confidential details. <a href="https://ai.google.dev/gemini-api/terms">Google’s data terms ↗</a></p>
        <div className="entryActions">
          <button disabled={busy || !text.trim()} onClick={extract}>
            {busy?"Extracting workloads…":"Review extracted workloads"}
          </button>
          {busy ? <button className="link" onClick={()=>{cancel();description.current?.focus();}}>Cancel extraction</button> :
            <button className="link" onClick={()=>review({workloads:[sample]},true)}>Try offline example</button>}
        </div>
        <div role="status" className={error?"entryError":""}>
          {busy && <><progress aria-label="Extracting workloads"/>{slow?"Still waiting for Gemini. You can cancel and keep your text.":"Preparing your draft for review…"}</>}
          {error && <>{error} <button className="link" onClick={()=>{openManual();manual.current?.focus();}}>Switch to manual entry</button></>}
        </div>
      </section>}
    </> : <>
      <section className="reviewIntro">
        <small>02 · {demo?"OFFLINE EXAMPLE":"REVIEW YOUR DRAFT"}</small>
        <h2 tabIndex={-1} ref={heading}>Check {cards.length} workload{cards.length===1?"":"s"} before calculating</h2>
        <p className="sourceText">{demo?example:text}</p>
        <div className="reviewSummary">
          <span role="status">{problems} missing or invalid · {estimates} estimated</span>
          {problems>0 && <button className="link" onClick={jumpToProblem}>Go to first issue ↓</button>}
        </div>
        <p>Estimated values were inferred or couldn’t be verified against your description. Check them against your usage records.</p>
        <button className="link" onClick={()=>close(false,true)}>Back to description</button>
      </section>
      {cards.map((card,index)=><ReviewCard key={card.id} card={card} index={index} check={checks[index]}
        edit={next=>{
          modified.current=true;
          setCards(cards.map(c=>c===card?next:c));
        }}
        move={index===0?undefined:()=>{
          const next=[...cards];
          next.splice(index,1);
          next.splice(index-1,0,card);
          arrange(next,index-1);
        }}
        remove={cards.length===1?undefined:()=>arrange(cards.filter(c=>c!==card),Math.min(index,cards.length-2))}
      />)}
      <section className="draftPanel confirmDraft">
        <small>03 · CONFIRM CHANGES</small>
        <h2>Apply reviewed workloads</h2>
        <p>Cache hits and easy routing start at 0%. Peak traffic starts at 100%. You can adjust these in Advanced settings.</p>
        <label>How should we update your calculator?
          <select value={choice} onChange={e=>choose(e.target.value)}>
            <option value="">Choose how to apply…</option>
            <option value="replace">Replace current {count} · {cards.length} total</option>
            <option value="append">Append to current {count} · {count+cards.length} total</option>
          </select>
        </label>
        <p role="status">{total>limit?"Maximum 10 workloads. Remove a job or choose Replace.":
          problems>0?"Complete the highlighted fields to continue.":
          choice==="replace"?"This will replace your existing calculator draft.":
          choice==="append"?"Your current workloads will stay in the calculator.":"Your current draft is unchanged."}</p>
        {problems>0 && <button className="link" onClick={jumpToProblem}>Fix remaining fields ↑</button>}
        <button disabled={!ready} onClick={()=>{
          if(!ready) return;
          apply(toDrafts(checks.map(c=>c.result.data)),choice==="append");
          close(true);
        }}>Use these workloads and calculate</button>
        <button className="link" onClick={()=>close()}>Cancel review and keep current workloads</button>
      </section>
    </>}
  </div>;
}
