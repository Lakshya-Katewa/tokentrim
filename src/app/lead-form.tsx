"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {bands,leadRequest,offer} from "../contracts/lead";

export function LeadForm({reportId,saved}:{reportId:string;saved:number}) {
  const extra=offer(saved);
  const [ready,setReady]=useState<boolean|null>(null);
  const [attempt,retry]=useState(0);
  const [enabled,enable]=useState(false);
  const [intent,select]=useState<"report"|"callback"|"price_alert">("report");
  const [busy,setBusy]=useState(false);
  const [state,setState]=useState("");
  const token=useRef("");
  const form=useRef<HTMLFormElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),8000);
    let active=true;
    fetch("/api/leads",{signal:controller.signal,cache:"no-store"}).then(r=>{
      if(!r.ok) throw new Error("Contact check failed");
      return r.json();
    })
      .then(data=>{if(!active) return;enable(data.enabled===true);setReady(data.ready===true);})
      .catch(()=>{if(active) setReady(false);})
      .finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
  },[attempt]);
  function reset() {
    token.current="";
    setState("");
  }
  const callback=intent==="callback";
  const report=intent==="report";
  const messages:Record<string,string>={
    recorded:callback?"Callback requested. No meeting has been booked.":"Interest recorded. Automated alerts are not active yet.",
    accepted:"The email provider accepted your report. Check your inbox and spam folder.",
    unknown:"Delivery is unconfirmed. Please keep the link and check your inbox before requesting another email.",
    retryable:"The email service is temporarily unavailable. Retry with the same details or copy the link.",
    rejected:"Email could not be sent. You can still copy the link.",
    rate:"Request limit reached. Try again later.",
    invalid_fields:"Check the email address, field lengths and consent.",
    mail_unavailable:"Email is unavailable. Copy your report link instead.",
    unavailable:"We couldn’t confirm this request. Retry without changing the details."
  };
  const done=["accepted","recorded","unknown","rejected"].includes(state);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy || done) return;
    const data=new FormData(event.currentTarget);
    token.current ||= crypto.randomUUID();
    const parsed=leadRequest.safeParse({requestId:token.current,reportId,intent,email:data.get("email"),
      consent:data.has("consent"),company:data.get("company")||undefined,
      role:data.get("role")||undefined,spendBand:data.get("spendBand")||undefined});
    if(!parsed.success) {setState("invalid_fields");return;}
    setBusy(true);
    try {
      const response=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(parsed.data),signal:AbortSignal.timeout(27000)});
      const result=await response.json();
      setState(Object.hasOwn(messages,result.state)?result.state:"unavailable");
      if(["accepted","recorded"].includes(result.state)) form.current?.reset();
    } catch {setState("unavailable");}
    finally {setBusy(false);}
  }
  if(ready===null) return <p role="status">Checking contact options…</p>;
  if(!ready) return <div>
    <p role="status">Contact options are temporarily unavailable. Keep the report link above.</p>
    <button onClick={()=>{setReady(null);retry(n=>n+1);}}>Retry contact options</button>
  </div>;
  return <section className="lead">
    <h2>{extra==="callback"?"Explore your savings with Meterline":extra==="price_alert"?"Interested in lower prices?":"Email your report"}</h2>
    {extra && <div className="workloads">
      <button disabled={busy} aria-pressed={report} onClick={()=>{if(!report){reset();select("report");}}}>Email report</button>
      <button disabled={busy} aria-pressed={!report} onClick={()=>{if(report){reset();select(extra);}}}>
        {extra==="callback"?"Request a callback":"Price-drop interest"}
      </button>
    </div>}
    {report && !enabled ? <p>Email delivery is currently unavailable. You can copy the report link above.</p> :
      <form ref={form} key={intent} onSubmit={submit} onChange={reset}>
        <p>We store your contact details privately with this request. They never appear in the public report.</p>
        {!done && <fieldset disabled={busy}>
          <label>Email address<input type="email" name="email" autoComplete="email" required maxLength={254}/></label>
          <details>
            <summary>Optional company details</summary>
            <label>Company<input name="company" maxLength={150} autoComplete="organization"/></label>
            <label>Role<input name="role" maxLength={100} autoComplete="organization-title"/></label>
            <label>Monthly LLM spend<select name="spendBand">
              <option value="">Prefer not to say</option>{bands.map(b=><option key={b}>{b}</option>)}
            </select></label>
          </details>
          {!report && <label><input name="consent" type="checkbox" required/> {callback?
            "I agree to be contacted by email to arrange a Meterline callback.":
            "I agree to be emailed about model price drops. This records interest only."}</label>}
          <button disabled={busy}>{busy?"Submitting…":state==="retryable"?"Retry email":report?"Send report":callback?"Request callback":"Register interest"}</button>
        </fieldset>}
        <p role="status">{busy?"Submitting your request…":messages[state]}</p>
      </form>}
  </section>;
}
