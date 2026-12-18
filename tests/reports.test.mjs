import assert from "node:assert/strict";
import test from "node:test";
import {models,sample} from "../src/engine/baseline.ts";
import {reportInput} from "../src/contracts/report.ts";
import {createReport,readReport,buildReport} from "../src/server/reports.ts";

const env={NODE_ENV:"development",APP_URL:"https://example.test",RATE_LIMIT_SECRET:"x".repeat(64),
  SUPABASE_URL:"https://fixture.supabase.co",SUPABASE_SECRET_KEY:"sb_secret_fixture"};
const input={requestId:crypto.randomUUID(),...reportInput([sample])};
function submit(send,data=input) {
  return createReport(new Request(env.APP_URL+"/api/reports",{method:"POST",body:JSON.stringify(data),
    headers:{origin:env.APP_URL,"Content-Type":"application/json"}}),env,send);
}
function mock() {
  const rows=new Map();
  const send=async (url,opts)=>{
    if(url.pathname.endsWith("reserve_usage")) return Response.json("allowed");
    assert.equal(url.pathname,"/rest/v1/reports");
    if(opts.method==="POST"){
      const {id,snapshot}=JSON.parse(opts.body);
      if(rows.has(id)) return new Response(null,{status:409});
      rows.set(id,{snapshot,created_at:new Date().toISOString()});
      return new Response(null,{status:201});
    }
    assert.equal(url.searchParams.get("select"),"created_at,snapshot");
    const item=rows.get(url.searchParams.get("id").slice(3));
    return Response.json(item?[item]:[]);
  };
  return {rows,send};
}
test("recompute the baseline and serialize only public fields",async()=>{
  const {rows,send}=mock();
  const response=await submit(send);
  assert.equal(response.status,201);
  const data=await response.json();
  assert.equal(data.baseline,1350);
  assert.equal(data.url,env.APP_URL+"/r/"+data.id);
  assert.ok(!JSON.stringify(rows.get(data.id)).includes(input.requestId));
  assert.notEqual(data.id,input.requestId);
});
test("reject private fields, forged totals, stale prices and mismatched billing before reservation",async()=>{
  let calls=0;
  for(const extra of [{email:"secret@example.test"},{description:"secret"},{saved:10},
    {workloads:[{...input.workloads[0],provider:"Google"}]}])
    assert.equal((await submit(()=>calls++,{...input,...extra})).status,422);
  assert.equal((await submit(()=>calls++,{...input,catalog:"2025-01-01"})).status,409);
  assert.equal(calls,0);
});
test("concurrent retries return one immutable report and reject token reuse with changes",async()=>{
  const {rows,send}=mock();
  const responses=await Promise.all([submit(send),submit(send)]);
  assert.deepEqual(await responses[0].json(),await responses[1].json());
  assert.equal(rows.size,1);
  assert.equal((await submit(send,{...input,...reportInput([{...sample,calls:"1"}])})).status,409);
});
test("changing live prices cannot alter historical results",async()=>{
  const {send}=mock();
  const {id}=await (await submit(send)).json();
  const model=models.find(m=>m.name===sample.model);
  const before=model.input;
  try {
    model.input=before+1;
    assert.notEqual(buildReport(input).baseline,1350);
    assert.equal((await readReport(id,env,send)).snapshot.baseline,1350);
  } finally {model.input=before;}
});
test("reject invalid IDs before fetching and hide unknown reports",async()=>{
  assert.equal(await readReport("bad",env,()=>assert.fail()),null);
  assert.equal(await readReport(crypto.randomUUID(),env,mock().send),null);
});
test("enforce quotas and fail closed on storage errors",async()=>{
  assert.equal((await submit(async()=>Response.json("rate"))).status,429);
  const response=await submit(async url=>url.pathname.endsWith("reserve_usage")?
    Response.json("allowed"):new Response("secret",{status:500}));
  assert.equal(response.status,503);
  assert.ok(!(await response.text()).includes("secret"));
});
test("validate all model snapshots including retained split routes",()=>{
  for(const model of models) {
    const data=buildReport(reportInput([{...sample,model:model.name,easy:"20",strategy:"retain"}]));
    assert.equal(data.plan.rows[0].current.name,model.name);
  }
});
