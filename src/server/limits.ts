import {createHmac} from "node:crypto";
import {isIP} from "node:net";
import {z} from "zod";
import {intakeRequest} from "../contracts/intake.ts";

const model = "gemini-3.1-flash-lite";
const bodyCaps = {intake:8192,reports:32768,leads:4096};
type Action = keyof typeof bodyCaps;
type Env = Readonly<Record<string,string|undefined>>;
type Reservation = {
  p_action:Action; p_ip_hash:string; p_request_id:string;
  p_recipient_hash:string|null; p_model:string|null;
};

export class GateError extends Error {
  status:number;
  constructor(status:number,code:string) {
    super(code);
    this.status=status;
  }
}

function unavailable():never {
  throw new GateError(503,"service_unavailable");
}

// Trust the platform header only on Vercel, never a caller's X-Forwarded-For.
export function clientNetwork(headers:Headers,env:Env):string {
  if(env.VERCEL!=="1") {
    if(env.NODE_ENV==="development") return "local-development";
    return unavailable();
  }
  const raw=headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  if(isIP(raw)===4) return raw;
  if(isIP(raw)!==6 || raw.includes("%")) return unavailable();
  const ip=new URL("https://["+raw+"]").hostname.slice(1,-1);
  if(ip.startsWith("::ffff:")) {
    const [hi,lo]=ip.slice(7).split(":").map(part=>parseInt(part,16));
    return [hi>>8,hi&255,lo>>8,lo&255].join(".");
  }
  // Group IPv6 privacy addresses within a /64.
  const [left,right]=ip.split("::");
  const start=left ? left.split(":") : [];
  const end=right ? right.split(":") : [];
  return [...start,...Array(8-start.length-end.length).fill("0"),...end].slice(0,4).join(":");
}

async function readJson(request:Request,limit:number) {
  const invalid=()=>new GateError(400,"invalid_request");
  if(request.method!=="POST") throw new GateError(405,"method_not_allowed");
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")
    throw new GateError(415,"json_required");
  if((request.headers.get("content-encoding") ?? "identity") !== "identity")
    throw new GateError(415,"unsupported_encoding");
  const tooLarge=()=>new GateError(413,"body_too_large");
  if(Number(request.headers.get("content-length"))>limit) throw tooLarge();
  const reader=request.body?.getReader();
  if(!reader) throw invalid();
  const bytes=new Uint8Array(limit);
  let offset=0;
  try {
    for(;;) {
      const {value,done}=await reader.read();
      if(done) break;
      if(offset+value.length>limit) {
        void reader.cancel().catch(()=>{});
        throw tooLarge();
      }
      bytes.set(value,offset);
      offset+=value.length;
    }
    return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes.subarray(0,offset)));
  } catch(error) {
    if(error instanceof GateError) throw error;
    throw invalid();
  } finally {
    reader.releaseLock();
  }
}

export async function validatePost<T>(request:Request,action:Action,schema:z.ZodType<T>,env:Env):Promise<T> {
  if(!env.APP_URL || !URL.canParse(env.APP_URL) || !/^https?:\/\//.test(env.APP_URL)) return unavailable();
  if(request.headers.get("origin")!==new URL(env.APP_URL).origin)
    throw new GateError(403,"origin_denied");
  const parsed=schema.safeParse(await readJson(request,bodyCaps[action]));
  if(!parsed.success) throw new GateError(422,"invalid_fields");
  return parsed.data;
}

async function reserve(params:Reservation,env:Env,send:typeof fetch) {
  const url=env.SUPABASE_URL;
  const key=env.SUPABASE_SECRET_KEY;
  if(!url || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !key?.startsWith("sb_secret_"))
    return unavailable();
  const start=performance.now();
  let decision:unknown;
  try {
    const response=await send(new URL("/rest/v1/rpc/reserve_usage",url),{
      method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(3000),
      headers:{apikey:key,"Content-Type":"application/json"},
      body:JSON.stringify(params),
    });
    if(!response.ok) return unavailable();
    decision=await response.json();
  } catch {return unavailable();}
  if(decision==="rate" || decision==="budget") throw new GateError(429,decision);
  if(decision==="duplicate") throw new GateError(409,"already_reserved");
  if(decision!=="allowed" || performance.now()-start>3000) return unavailable();
}

export async function guardWrite(request:Request,action:Action,id:string,env:Env,
  send:typeof fetch=fetch,recipient?:string) {
  const salt=env.RATE_LIMIT_SECRET;
  if(!salt || salt.length<32 || (action==="leads" && !recipient?.trim())) return unavailable();
  const digest=(value:string)=>createHmac("sha256",salt).update(value).digest("hex");
  await reserve({
    p_action:action, p_request_id:id, p_ip_hash:digest("ip:"+clientNetwork(request.headers,env)),
    p_recipient_hash:action==="leads" ? digest("mail:"+recipient!.trim().toLowerCase()) : null,
    p_model:action==="intake" ? model : null,
  },env,send);
}

// Google Gemini available regions, checked 2026-12-19. Omit paid-only regions
// (EEA, CH, GB) and their EEA territories. Missing location fails closed.
const freeRegions = new Set((
  "AL DZ AS AD AO AI AQ AG AR AM AW AU AZ BS BH BD BB BZ BJ BM BT BO BA BW BR IO VG BN BF BI "+
  "CV KH CM CA BQ KY CF TD CL CX CC CO KM CK CR CI CW CD DJ DM DO EC EG SV GQ ER SZ ET FK FO "+
  "FJ GA GM GE GH GI GL GD GU GT GG GN GW GY HT HM HN IN ID IQ IM IL JM JP JE JO KZ KE KI XK "+
  "KW KG LA LB LS LR LY MG MW MY MV ML MH MR MU MX FM MD MC MN ME MS MA MZ NA NR NP NC NZ NI "+
  "NE NG NU NF MK MP OM PK PW PS PA PG PY PE PH PN PR QA CG RW BL SH KN LC PM VC WS SM ST SA "+
  "SN RS SC SL SG SB SO ZA GS KR SS LK SD SR SY TW TJ TZ TH TL TG TK TO TT TN TM TC TV TR UG "+
  "UA AE US UM UY VI UZ VU VA VE VN WF EH YE ZM ZW"
).split(" "));

// The provider adapter must issue one text-only request with no retries or paid tools.
export async function withIntakeBudget<T>(request:Request,
  generate:(description:string,model:string,signal:AbortSignal)=>Promise<T>,
  env:Env=process.env,send:typeof fetch=fetch):Promise<T> {
  if(env.AI_ENABLED!=="true" || !env.LLM_API_KEY?.trim() || env.LLM_MODEL!==model ||
    (env.VERCEL==="1" && env.VERCEL_ENV!=="production")) return unavailable();
  if(env.VERCEL==="1" && !freeRegions.has(request.headers.get("x-vercel-ip-country")??""))
    throw new GateError(403,"region_unavailable");
  const input=await validatePost(request,"intake",intakeRequest,env);
  if(request.signal.aborted) return unavailable();
  await guardWrite(request,"intake",input.requestId,env,send);
  if(request.signal.aborted) return unavailable();
  return generate(input.description,model,AbortSignal.any([request.signal,AbortSignal.timeout(8000)]));
}
