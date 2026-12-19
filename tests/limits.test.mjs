import test from "node:test";
import assert from "node:assert/strict";
import {clientNetwork,guardWrite,withIntakeBudget} from "../src/server/limits.ts";

const env = {
  VERCEL:"1", VERCEL_ENV:"production", APP_URL:"https://example.test",
  AI_ENABLED:"true", LLM_API_KEY:"fixture", LLM_MODEL:"gemini-3.1-flash-lite",
  RATE_LIMIT_SECRET:"a".repeat(64), SUPABASE_URL:"https://fixture.supabase.co",
  SUPABASE_SECRET_KEY:"sb_secret_fake"
};
const input = {requestId:crypto.randomUUID(),description:"private workload"};
const request = (body=JSON.stringify(input),headers={}) =>
  new Request(env.APP_URL+"/api/intake", {method:"POST",body,headers:{
    origin:env.APP_URL,"content-type":"application/json","x-vercel-forwarded-for":"203.0.113.7","x-vercel-ip-country":"IN",...headers
  }});
async function blocked(req,status,config=env,send) {
  let calls=0;
  await assert.rejects(withIntakeBudget(req,()=>calls++,config,send ?? (()=>calls++)),{status});
  assert.equal(calls,0);
}

test("reject disabled, preview, missing credentials, bad config and model drift",async()=>{
  for(const override of [{AI_ENABLED:"false"},{VERCEL_ENV:"preview"},{LLM_API_KEY:""},
    {LLM_MODEL:"other"},{RATE_LIMIT_SECRET:"short"},{APP_URL:"bad"},{SUPABASE_URL:"https://invalid.test"}])
    await blocked(request(),503,{...env,...override});
});
test("ignore spoofed forwarding headers",async()=>{
  await blocked(request(undefined,{"x-vercel-forwarded-for":"","x-forwarded-for":"203.0.113.8"}),503);
});
test("group IPv6 networks and normalize mapped IPv4",()=>{
  const network=ip=>clientNetwork(new Headers({"x-vercel-forwarded-for":ip}),env);
  assert.equal(network("2001:db8::1"),network("2001:0db8:0:0:1:2:3:4"));
  assert.notEqual(network("2001:db8::1"),network("2001:db8:1::1"));
  assert.equal(network("::ffff:203.0.113.7"),network("203.0.113.7"));
});
test("enforce origin, POST, JSON and encoding",async()=>{
  await blocked(request(undefined,{origin:"https://other.test"}),403);
  await blocked(new Request(env.APP_URL,{headers:{origin:env.APP_URL,"x-vercel-ip-country":"IN"}}),405);
  await blocked(request(undefined,{"content-type":"text/plain"}),415);
  await blocked(request(undefined,{"content-encoding":"gzip"}),415);
});
test("bound declared and streamed bytes",async()=>{
  await blocked(request(undefined,{"content-length":"9999"}),413);
  await blocked(request("🦉".repeat(2100),{"content-length":"1"}),413);
});
test("reject malformed and invalid descriptions before reserving",async()=>{
  await blocked(request("{"),400);
  await blocked(request(JSON.stringify({...input,description:"x".repeat(2001)})),422);
});
test("map database denials and unknown decisions safely",async()=>{
  for(const [decision,status] of [["rate",429],["budget",429],["duplicate",409],["unknown",503]])
    await blocked(request(),status,env,async()=>Response.json(decision));
});
test("fail closed on database errors",async()=>{
  for(const send of [async()=>Response.error(),async()=>new Response("bad"),async()=>{throw Error()}])
    await blocked(request(),503,env,send);
});
test("reserve before generation without transmitting the description or IP",async()=>{
  let payload;
  const result=await withIntakeBudget(request(),async(text,model,signal)=>{
    assert.equal(payload.p_request_id,input.requestId);
    assert.equal(payload.p_model,env.LLM_MODEL);
    assert.equal(text,input.description);
    assert.equal(model,env.LLM_MODEL);
    assert.equal(signal.aborted,false);
    return "ok";
  },env,async(url,options)=>{
    payload=JSON.parse(options.body);
    assert.match(payload.p_ip_hash,/^[a-f0-9]{64}$/);
    assert.doesNotMatch(options.body,/private workload|203\.0\.113/);
    return Response.json("allowed");
  });
  assert.equal(result,"ok");
});
test("hash equivalent recipient addresses consistently",async()=>{
  const hashes=[];
  for(const address of [" A@example.test ","a@example.test"])
    await guardWrite(request(),"leads",input.requestId,env,async(_,options)=>{
      assert.doesNotMatch(options.body,/@/);
      hashes.push(JSON.parse(options.body).p_recipient_hash);
      return Response.json("allowed");
    },address);
  assert.match(hashes[0],/^[a-f0-9]{64}$/);
  assert.equal(hashes[0],hashes[1]);
});
test("do not retry provider failures",async()=>{
  let attempts=0;
  await assert.rejects(withIntakeBudget(request(),async()=>{attempts++;throw Error("timeout")},
    env,async()=>Response.json("allowed")),/timeout/);
  assert.equal(attempts,1);
});
test("block paid-only, unsupported and unknown countries before reserving free-tier Gemini",async()=>{
  for(const country of ["GB","FR","CH","NO","DE","XX","","US, GB"])
    await blocked(request(undefined,{"x-vercel-ip-country":country}),403);
});
