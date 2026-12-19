import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) loadEnvFile(".env.local");
const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SECRET_KEY?.trim();
if (!url || !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) || !key?.startsWith("sb_secret_")) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.");
  process.exit(1);
}
try {
  const response = await fetch(new URL("/rest/v1/",url), {
    headers: {apikey:key, Accept:"application/openapi+json"},
    redirect:"error", signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    console.error("Supabase Data API returned HTTP",response.status);
    process.exitCode=1;
  } else {
    const schema = await response.json();
    if (!schema.swagger && !schema.openapi) throw new Error();
    console.log("Supabase Data API is reachable and accepted the secret key.");
  }
} catch {
  console.error("Unable to verify the Supabase Data API. Check the project URL, network and API settings.");
  process.exitCode=1;
}

if (process.exitCode !== 1 && process.argv.includes("--tables")) {
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!publicKey?.startsWith("sb_publishable_")) {
    console.error("Table check requires NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    process.exit(1);
  }
  for (const table of ["reports","leads","deliveries","quota_buckets"]) {
    const probe = async (apikey) => {
      const response = await fetch(new URL("/rest/v1/"+table+"?limit=0",url), {
        method:"HEAD", headers:{apikey}, redirect:"error", signal:AbortSignal.timeout(10000)
      });
      return response.status;
    };
    try {
      const server = await probe(key);
      const client = await probe(publicKey);
      console.log(table, "server", server, "anonymous", client);
      if (server !== 200 || ![401,403].includes(client)) process.exitCode=1;
    } catch {
      console.error("Unable to check",table);
      process.exitCode=1;
    }
  }
}

if (!process.exitCode && process.argv.includes("--gate")) {
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!publicKey?.startsWith("sb_publishable_")) {
    console.error("Gate check requires NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
    process.exit(1);
  }
  const probe = apikey => fetch(new URL("/rest/v1/rpc/reserve_usage", url), {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
    headers: {apikey, "Content-Type": "application/json"},
    body: JSON.stringify({p_action:"probe", p_ip_hash:null, p_request_id:null})
  });
  try {
    const server = await probe(key);
    const client = await probe(publicKey);
    console.log("Usage gate server", server.status, "anonymous", client.status);
    const version=server.ok ? await server.json() : null;
    if(version==="gate_v1") console.log("Shared quota lock active. Scoped locks require migration 202612190001.");
    if(version==="gate_v2") console.log("Scoped quota locks active.");
    if (!["gate_v1","gate_v2"].includes(version) || ![401,403,404].includes(client.status))
      throw new Error();
    console.log("Usage gate verified without reserving quota.");
  } catch {
    console.error("Unable to verify usage gate and anonymous denial. Check migration 202612180002 and grants.");
    process.exitCode = 1;
  }
}

if (!process.exitCode && process.argv.includes("--leads")) {
  const publicKey=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  try {
    if(!publicKey?.startsWith("sb_publishable_")) throw Error();
    const probe=apikey=>fetch(new URL("/rest/v1/rpc/lead_delivery",url),{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(10000),
      headers:{apikey,"Content-Type":"application/json"},
      body:JSON.stringify({p_action:"probe",p_id:null,p_data:{}})
    });
    const [server,client]=await Promise.all([probe(key),probe(publicKey)]);
    console.log("Lead gate server",server.status,"anonymous",client.status);
    if(!server.ok || await server.json()!=="leads_v1" || ![401,403,404].includes(client.status))
      throw Error();
  } catch {
    console.error("Check migration 202612180003 and its grants.");
    process.exitCode=1;
  }
}
