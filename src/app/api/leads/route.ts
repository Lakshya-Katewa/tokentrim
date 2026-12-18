import {handleLead,mailReady} from "../../../server/leads";

export async function POST(request:Request) {
  return handleLead(request);
}

export async function GET() {
  const {SUPABASE_URL:url,SUPABASE_SECRET_KEY:key}=process.env;
  let ready=false;
  if(url && /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) && key?.startsWith("sb_secret_")) {
    try {
      const response=await fetch(new URL("/rest/v1/rpc/lead_delivery",url),{
        method:"POST",redirect:"error",signal:AbortSignal.timeout(4000),cache:"no-store",
        headers:{apikey:key,"Content-Type":"application/json"},
        body:JSON.stringify({p_action:"probe",p_id:null,p_data:{}})
      });
      ready=response.ok && await response.json()==="leads_v1";
    } catch { /* Keep the public link usable during database outages. */ }
  }
  return Response.json({ready,enabled:ready && mailReady()},{headers:{"Cache-Control":"no-store"}});
}
