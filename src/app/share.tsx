"use client";
import {useRef,useState} from "react";
import {LeadForm} from "./lead-form";
import {reportInput} from "../contracts/report";
import {restoreDraft,type Draft} from "../engine/baseline";
import {usd} from "./money";

export function LinkActions({url}:{url:string}) {
  const [notice,setNotice]=useState("");
  const field=useRef<HTMLInputElement>(null);
  return <>
    <input ref={field} readOnly aria-label="Public report URL" value={url} onFocus={e=>e.target.select()}/>
    <div className="row">
      <button className="link" onClick={async()=>{
        try {await navigator.clipboard.writeText(url);setNotice("Copied.");}
        catch {field.current?.focus();field.current?.select();setNotice("Link selected. Copy it manually.");}
      }}>Copy link</button>
      <span role="status">{notice}</span>
    </div>
  </>;
}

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
      const data=await response.json();
      if(!response.ok) {
        setError(response.status===429?"Report limit reached. Try again in 10 minutes.":
          response.status===409?"Refresh the calculator before sharing this estimate.":
          response.status===422?"Check your workload values before sharing.":
          "Sharing is unavailable. Your local calculation is unchanged. Try again later.");
      } else save(data);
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
