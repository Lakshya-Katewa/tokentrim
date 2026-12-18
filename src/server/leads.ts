import {randomUUID} from "node:crypto";
import {z} from "zod";
import {leadRequest,offer} from "../contracts/lead.ts";
import {GateError,guardWrite,validatePost} from "./limits.ts";
import {readReport} from "./reports.ts";
import {usd} from "../app/money.ts";

type Env=Readonly<Record<string,string|undefined>>;
type Lead=z.infer<typeof leadRequest>;
type Report=NonNullable<Awaited<ReturnType<typeof readReport>>>["snapshot"];

export function mailReady(env:Env=process.env) {
  const provider=env.MAIL_PROVIDER??"resend";
  const configured=provider==="brevo" ? !!env.BREVO_API_KEY?.trim() :
    provider==="resend" && !!env.RESEND_API_KEY?.startsWith("re_");
  return env.MAIL_ENABLED==="true" && configured &&
    z.email().safeParse(env.MAIL_FROM).success && !env.MAIL_FROM?.toLowerCase().endsWith("@resend.dev") &&
    (env.VERCEL!=="1" || env.VERCEL_ENV==="production");
}

async function deliver(input:Lead,report:Report,env:Env,send:typeof fetch) {
  const link=new URL("/r/"+input.reportId,env.APP_URL).href;
  const summary="Current monthly cost "+usd(report.baseline)+". Estimated savings "+
    usd(report.plan.saved)+" per month and "+usd(report.plan.annual)+" per year.";
  const note="Actual costs vary. Anyone with this link can see your usage and estimates.";
  const subject="Your TokenTrim cost report";
  const text=["TokenTrim",summary,link,note].join("\n\n");
  const html='<main style="font:16px/1.5 Arial;color:#103b37"><h1>TokenTrim</h1><p>'+summary+
    '</p><p><a href="'+link+'">View your cost report</a></p><p>'+note+'</p></main>';
  const brevo=env.MAIL_PROVIDER==="brevo";
  const headers:Record<string,string>={"Content-Type":"application/json"};
  const token=input.requestId.toLowerCase();
  if(brevo) headers["api-key"]=env.BREVO_API_KEY!;
  else {
    headers.Authorization="Bearer "+env.RESEND_API_KEY;
    headers["Idempotency-Key"]="tokentrim/report/"+token;
  }
  const body=brevo ? {
    sender:{name:"TokenTrim",email:env.MAIL_FROM},to:[{email:input.email}],
    headers:{idempotencyKey:token},subject,textContent:text,htmlContent:html
  } : {from:"TokenTrim <"+env.MAIL_FROM+">",to:[input.email],subject,text,html};
  try {
    const response=await send(brevo?"https://api.brevo.com/v3/smtp/email":"https://api.resend.com/emails",{
      method:"POST",signal:AbortSignal.timeout(8000),redirect:"error",cache:"no-store",
      headers,body:JSON.stringify(body)
    });
    if(response.status===429) return {action:"retryable"};
    if(response.status>=500) return {action:brevo?"unknown":"retryable"};
    if(!response.ok) return {action:"rejected"};
    const data=await response.json();
    const id=brevo ? z.string().min(1).max(150).regex(/^[^\p{Cc}]+$/u).safeParse(data.messageId) :
      z.uuid().safeParse(data.id);
    if(id.success) return {action:"accepted",messageId:id.data};
  } catch { /* A timeout can occur after provider acceptance. Do not resend. */ }
  return {action:"unknown"};
}

export async function handleLead(request:Request,env:Env=process.env,send:typeof fetch=fetch) {
  const trace=randomUUID();
  const reply=(status:number,state:string)=>Response.json({state},{status,
    headers:{"Cache-Control":"no-store","X-Request-Id":trace}});
  try {
    const input=await validatePost(request,"leads",leadRequest,env);
    if(input.intent==="report" && !mailReady(env)) return reply(503,"mail_unavailable");
    await guardWrite(request,"leads",input.requestId,env,send,input.email);
    const record=await readReport(input.reportId,env,send);
    if(!record) return reply(404,"missing");
    if(input.intent!=="report" && input.intent!==offer(record.snapshot.plan.saved))
      return reply(422,"invalid_fields");

    async function rpc(action:string,data:object) {
      const response=await send(new URL("/rest/v1/rpc/lead_delivery",env.SUPABASE_URL),{
        method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(4000),
        headers:{apikey:env.SUPABASE_SECRET_KEY!,"Content-Type":"application/json"},
        body:JSON.stringify({p_id:input.requestId,p_action:action,p_data:data})
      });
      if(!response.ok) throw new GateError(503,"service_unavailable");
      return response.json();
    }
    const state=await rpc("reserve",input);
    if(state==="conflict") return reply(409,state);
    if(state==="recorded" || state==="accepted") return reply(200,state);
    if(state==="unknown") return reply(202,state);
    if(state==="rejected") return reply(502,state);
    if(state!=="send" || input.intent!=="report") return reply(503,"service_unavailable");
    const result=await deliver(input,record.snapshot,env,send);
    try {
      if(await rpc(result.action,{messageId:result.messageId})!==result.action)
        return reply(202,"unknown");
    } catch {return reply(202,"unknown");}
    return reply(result.action==="accepted"?200:result.action==="unknown"?202:502,result.action);
  } catch(error) {
    if(error instanceof GateError) return reply(error.status,error.message);
    return reply(503,"service_unavailable");
  }
}
