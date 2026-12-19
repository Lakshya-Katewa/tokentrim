// Run only against a fresh disposable loopback database named tokentrim_gate_test.
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFile} from "node:fs/promises";
const exec = promisify(execFile);
const sql = async query => (await exec("psql",[
  "-XAtq","-v","ON_ERROR_STOP=1","-h","127.0.0.1","-U","postgres",
  "-d","tokentrim_gate_test","-c",query
])).stdout.trim();

await sql("create role anon; create role authenticated; create role service_role bypassrls;");
for (const file of ["202612180001_initial","202612180002_usage_gate","202612180003_lead_delivery"]) {
  await sql(await readFile("supabase/migrations/"+file+".sql","utf8"));
}
const call=(action,ip,id="gen_random_uuid()",recipient=ip,model="gemini-3.1-flash-lite")=>
  sql(`set role service_role; select public.reserve_usage('${action}',repeat(md5('${ip}'),2),${id},repeat(md5('${recipient}'),2),'${model}')`);
for(const role of ["anon","authenticated"]) {
  assert.equal(await sql(`select has_function_privilege('${role}','public.reserve_usage(text,text,uuid,text,text)','execute')`),"f");
}
assert.equal(await call("probe",1),"gate_v1");
await sql(await readFile("supabase/migrations/202612190001_scoped_usage_locks.sql","utf8"));
assert.equal(await call("probe",1),"gate_v2");
for(const role of ["anon","authenticated"])
  assert.equal(await sql(`select has_function_privilege('${role}','public.reserve_usage(text,text,uuid,text,text)','execute')`),"f");
assert.equal(await call("intake",1,undefined,1,"different"),"invalid");
const id="'10000000-0000-4000-8000-000000000001'";
assert.equal(await call("intake",1,id),"allowed");
assert.equal(await call("intake",2,id),"duplicate");
for(let i=0;i<2;i++) assert.equal(await call("intake",1),"allowed");
assert.equal(await call("intake",1),"rate");
await sql("update public.quota_buckets set window_start=window_start-interval '11 minutes'");
for(let i=0;i<3;i++) assert.equal(await call("intake",1),"allowed");
await sql("update public.quota_buckets set window_start=window_start-interval '11 minutes'");
assert.equal(await call("intake",1),"rate");
for(let i=2;i<=6;i++) assert.equal(await call("intake",i),"allowed");
const ledger="tokentrim_private.ai_reservations";
assert.equal(await sql("select count(*) from "+ledger),"11");
// Simultaneous real connections, including requests competing for the last slot.
const results=await Promise.all(Array.from({length:25},(_,i)=>call("intake",100+i)));
assert.equal(results.filter(x=>x==="allowed").length,1);
assert.equal(results.filter(x=>x==="budget").length,24);
assert.equal(await sql("select sum(micro_usd) from "+ledger),"4440000");
await sql("update "+ledger+" set reserved_at=clock_timestamp()-interval '24 hours 1 minute'");
assert.equal(await call("intake",55),"budget");
await sql("update "+ledger+" set reserved_at=clock_timestamp()-interval '24 hours 6 minutes'");
assert.equal(await call("intake",55),"allowed");
assert.equal(await call("intake",56,id),"duplicate");
for(let i=0;i<3;i++) assert.equal(await call("leads",i,undefined,"same"),"allowed");
assert.equal(await call("leads",99,undefined,"same"),"rate");
assert.equal(await call("reports",1),"allowed");
console.log("Postgres gate passed: 25 contenders, one reservation, 24 denials, $4.44 held.");

const reportId="10000000-0000-4000-8000-000000000002";
await sql("insert into public.reports(id,engine_version,catalog_version,snapshot) values('"+reportId+"','1','1','{}')");
const lead=(action="reserve",patch={},key=id)=>sql(`set role service_role;select public.lead_delivery('${action}',${key},'${JSON.stringify({
  reportId,email:"test@example.test",intent:"report",consent:false,...patch})}'::jsonb)`);
for(const role of ["anon","authenticated"])
  assert.equal(await sql(`select has_function_privilege('${role}','public.lead_delivery(text,uuid,jsonb)','execute')`),"f");
assert.equal(await lead("probe"),"leads_v1");
const race=await Promise.all(Array.from({length:12},()=>lead()));
assert.equal(race.filter(x=>x==="send").length,1);
assert.equal(await sql("select count(*) from public.leads"),"1");
assert.equal(await sql("select count(*) from public.deliveries"),"1");
assert.equal(await lead("reserve",{email:"another@example.test"}),"conflict");
assert.equal(await lead("retryable"),"retryable");
assert.equal(await lead(),"send");
assert.equal(await lead("accepted",{messageId:reportId}),"accepted");
assert.equal(await lead(),"accepted");
assert.equal(await lead("reserve",{intent:"callback"},"gen_random_uuid()"),"invalid");
assert.equal(await lead("reserve",{intent:"callback",consent:true},"gen_random_uuid()"),"recorded");
assert.equal(await sql("select count(*) from public.leads where consent_at is not null"),"1");
assert.equal(await sql("select count(*) from public.deliveries"),"1");
console.log("Lead gate passed: one send for 12 concurrent requests, isolated consent and idempotent retry.");

// Count only live events even when more than one cleanup batch has expired.
await sql(`insert into public.quota_buckets
  select 'leads',repeat(md5(i::text),2),now()-interval '2 days',now()-interval '1 day',1
  from generate_series(1000,1199) i`);
assert.equal(await call("leads",901),"allowed");
assert.equal(await sql("select count(*) from public.quota_buckets where expires_at<=now()"),"136");
const reports=await Promise.all(Array.from({length:35},()=>call("reports",902)));
assert.equal(reports.filter(x=>x==="allowed").length,30);
assert.equal(reports.filter(x=>x==="rate").length,5);
assert.equal(await call("reports",903),"allowed");
const recipients=await Promise.all(Array.from({length:10},(_,i)=>call("leads",910+i,undefined,"shared")));
assert.equal(recipients.filter(x=>x==="allowed").length,3);
assert.equal(recipients.filter(x=>x==="rate").length,7);
// Inspect locks within the same transaction, without wall-clock assumptions.
const locks=await sql(`begin; set role service_role;
  select public.reserve_usage('reports',repeat('a',64),gen_random_uuid());
  select count(*) from pg_locks where pid=pg_backend_pid() and locktype='advisory'
    and classid=842716303 and objsubid=2;
  select count(*) from pg_locks where pid=pg_backend_pid() and locktype='advisory'
    and objsubid=1;
  rollback;`);
assert.equal(locks,"allowed\n1\n0");
console.log("Scoped locks, independent networks, recipient contention and bounded expiry passed.");
