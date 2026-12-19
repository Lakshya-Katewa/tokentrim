"use client";
import {useEffect,useRef,useState} from "react";
import {z} from "zod";
import {LeadForm} from "./lead-form";
import {reportInput} from "../contracts/report";
import {restoreDraft,type Draft} from "../engine/baseline";
import {usd} from "./money";

export function LinkActions({url,printable=false}:{url:string;printable?:boolean}) {
  const [notice,setNotice]=useState("");
  const [native,setNative]=useState(false);
  const field=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>setNative(typeof navigator.share==="function"));
    return ()=>cancelAnimationFrame(frame);
  },[]);
  useEffect(()=>{
    if(!printable) return;
    let collapsed:HTMLDetailsElement[]=[];
    function expand() {
      if(collapsed.length) return;
      collapsed=Array.from(document.querySelectorAll<HTMLDetailsElement>(".reportPage .shortlist:not([open])"));
      for(const list of collapsed) list.open=true;
    }
    function restore() {
      for(const list of collapsed) list.open=false;
      collapsed=[];
    }
    window.addEventListener("beforeprint",expand);
    window.addEventListener("afterprint",restore);
    return ()=>{
      window.removeEventListener("beforeprint",expand);
      window.removeEventListener("afterprint",restore);
    };
  },[printable]);
  function selectLink() {
    field.current?.focus();
    field.current?.select();
    setNotice("Link selected. Copy it manually.");
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Report link copied.");
    } catch {selectLink();}
  }
  async function share() {
    setNotice("");
    try {
      await navigator.share({title:"TokenTrim · LLM cost report",url});
    } catch(error) {
      if(!(error instanceof Error && error.name==="AbortError")) selectLink();
    }
  }
  return <div className="linkActions">
    <div className="linkTools">
      <input ref={field} readOnly aria-label="Public report URL" value={url} onFocus={e=>e.target.select()}/>
      <button onClick={copy}>Copy link</button>
      {native && <button onClick={share}>Share</button>}
      {printable && <button onClick={()=>window.print()}>Print / Save PDF</button>}
    </div>
    <span role="status">{notice}</span>
  </div>;
}

const createdReport=z.object({
  id:z.uuidv4(),url:z.url({protocol:/^https?$/}),annual:z.number(),saved:z.number()
}).refine(data=>new URL(data.url).pathname==="/r/"+data.id);

export function Share({lines}:{lines:Draft[]}) {
  const token=useRef("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [report,save]=useState<{url:string;annual:number;id:string;saved:number}>();
  async function create() {
    if(busy) return;
    setBusy(true);
    setError("");
    try {
      token.current ||= crypto.randomUUID();
      const response=await fetch("/api/reports",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...reportInput(lines),requestId:token.current}),signal:AbortSignal.timeout(15000)});
      if(!response.ok) {
        setError(response.status===429?"Report limit reached. Try again in 10 minutes.":
          response.status===409?"Refresh the calculator before sharing this estimate.":
          response.status===422?"Check your workload values before sharing.":
          "Sharing is unavailable. Your local calculation is unchanged. Try again later.");
      } else save(createdReport.parse(await response.json()));
    } catch {setError("Couldn’t confirm creation. Retry to retrieve the same link.");}
    finally {setBusy(false);}
  }
  return <section className="draftPanel sharing">
    <small>PUBLIC REPORT</small>
    <h2>{report?"Your report is ready":"Share this estimate"}</h2>
    <p>Anyone with the link can see the models, usage, assumptions and costs. The report stays online after you edit or clear your local draft. Descriptions and contact details are excluded.</p>
    {report ? <>
      <a href={report.url}>Open report · {usd(report.annual)} estimated annual savings ↗</a>
      <LinkActions url={report.url}/>
      <LeadForm reportId={report.id} saved={report.saved}/>
    </> : <button disabled={busy} onClick={create}>{busy?"Creating report…":"Create shareable report"}</button>}
    <span role="status">{busy?" Saving a snapshot of this estimate…":""}</span>
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function Reuse({lines}:{lines:Draft[]}) {
  const [error,setError]=useState("");
  return <>
    <button onClick={()=>{
      if(!confirm("Replace your local calculator draft with these inputs and use current prices?")) return;
      try {
        const raw=JSON.stringify(lines);
        restoreDraft(raw);
        localStorage.setItem("tokentrim-v1",raw);
        // Force the calculator to reload its draft even when the router cached the page.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        location.assign("/#calculator");
      } catch {setError("Check browser storage and whether these models are still supported.");}
    }}>Use these inputs</button>
    <p role="status">{error}</p>
  </>;
}
