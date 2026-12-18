import {createHash,randomUUID} from "node:crypto";
import {z} from "zod";
import {checked,summarize} from "../engine/baseline.ts";
import {recommend} from "../engine/recommend.ts";
import {reviewed,tiers} from "../engine/quality.ts";
import {savings,rulesDate} from "../engine/savings.ts";
import {reportRequest} from "../contracts/report.ts";
import {toDrafts} from "../contracts/workload.ts";
import {GateError,guardWrite,validatePost} from "./limits.ts";

const text=z.string().max(1500);
const n=z.number();
const tier=z.enum(tiers);
const quality=z.strictObject({eligible:z.boolean(),tier,check:text,profile:z.strictObject({
  scores:z.tuple([tier,tier,tier,tier,tier,tier]).readonly(),source:z.url({protocol:/^https$/}),rationale:text
}).optional()});
const amounts={monthly:n,cacheSaving:n,batchSaving:n,optimized:n};
const option=z.strictObject({...amounts,name:text,provider:text,current:z.boolean(),quality,
  reads:n,batched:n,note:text});
const split=z.strictObject({...amounts,hard:option,easy:option,easyCalls:n,hardCalls:n,extra:n});
const row=z.strictObject({current:option,chosen:option,options:z.array(option).max(3),
  status:z.enum(["route","retain","blocked","review","unmatched","conflict","keep","switch"]),
  split:split.nullable(),priced:z.union([option,split]),routingDelta:n,modelDelta:n,saved:n,extra:n});
const digits=z.string().regex(/^\d{1,10}$/);
// Historical names and prices may no longer be in the live catalog.
const line=z.strictObject({model:text,task:text,quality:text,calls:digits,input:digits,output:digits,
  prefix:digits,batch:digits,hits:digits,easy:digits,peak:digits,strategy:z.enum(["auto","retain"])});
const snapshot=z.strictObject({
  version:z.literal(1),pricing:z.iso.date(),quality:z.iso.date(),rules:z.iso.date(),
  lines:z.array(line).min(1).max(10),baseline:n,sameModel:n,
  plan:z.strictObject({rows:z.array(row).min(1).max(10),optimized:n,saved:n,annual:n,
    modelDelta:n,routing:n,cache:n,batch:n,extra:n,contract:n})
}).refine(v=>v.lines.length===v.plan.rows.length);
const stored=z.strictObject({created_at:z.iso.datetime({offset:true}),snapshot});
type Env=Readonly<Record<string,string|undefined>>;
type Input=z.infer<typeof reportRequest>;

export function buildReport(input:Input) {
  const lines=toDrafts(input.workloads);
  return snapshot.parse({version:1,pricing:checked,quality:reviewed,rules:rulesDate,
    lines,baseline:summarize(lines).total!.monthly,sameModel:savings(lines).optimized,
    plan:recommend(lines)});
}

// A random client token maps to one opaque primary key. The token never enters the snapshot.
function idFor(token:string) {
  const bytes=createHash("sha256").update("report:v1:"+token.toLowerCase()).digest();
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  return bytes.subarray(0,16).toString("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/,"$1-$2-$3-$4-$5");
}

async function database(env:Env,send:typeof fetch,path:string,body?:unknown) {
  const {SUPABASE_URL:url,SUPABASE_SECRET_KEY:key}=env;
  if(!url || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !key?.startsWith("sb_secret_"))
    throw new GateError(503,"service_unavailable");
  return send(new URL("/rest/v1/reports"+path,url),{
    method:body?"POST":"GET",headers:{apikey:key,"Content-Type":"application/json",Prefer:"return=minimal"},
    body:body?JSON.stringify(body):undefined,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(5000)
  });
}

export async function readReport(id:string,env:Env=process.env,send:typeof fetch=fetch) {
  if(!z.uuidv4().safeParse(id).success) return null;
  const response=await database(env,send,"?select=created_at,snapshot&id=eq."+id+"&limit=1");
  if(!response.ok) throw new GateError(503,"service_unavailable");
  return z.array(stored).max(1).parse(await response.json())[0]??null;
}

export async function createReport(request:Request,env:Env=process.env,send:typeof fetch=fetch) {
  const trace=randomUUID();
  const reply=(status:number,data:object)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Request-Id":trace}});
  try {
    const input=await validatePost(request,"reports",reportRequest,env);
    if(input.catalog!==checked) throw new GateError(409,"stale_catalog");
    const id=idFor(input.requestId);
    await guardWrite(request,"reports",input.requestId,env,send);
    let data=buildReport(input);
    const response=await database(env,send,"",{id,engine_version:"1",catalog_version:checked,snapshot:data});
    if(response.status===409) {
      const prior=await readReport(id,env,send);
      if(!prior) throw new GateError(503,"service_unavailable");
      if(prior.snapshot.pricing!==input.catalog || JSON.stringify(prior.snapshot.lines)!==JSON.stringify(data.lines))
        throw new GateError(409,"request_conflict");
      data=prior.snapshot;
    } else if(!response.ok) throw new GateError(503,"service_unavailable");
    return reply(201,{id,url:new URL("/r/"+id,env.APP_URL).href,baseline:data.baseline,
      optimized:data.plan.optimized,saved:data.plan.saved,annual:data.plan.annual});
  } catch(error) {
    if(error instanceof GateError) return reply(error.status,{error:error.message});
    return reply(503,{error:"service_unavailable"});
  }
}

export type StoredPlan=z.infer<typeof snapshot>["plan"];
