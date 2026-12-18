import {test} from "node:test";
import assert from "node:assert/strict";
import {offer,leadRequest} from "../src/contracts/lead.ts";
import {handleLead,mailReady} from "../src/server/leads.ts";
import {sample} from "../src/engine/baseline.ts";
import {reportInput} from "../src/contracts/report.ts";
import {buildReport} from "../src/server/reports.ts";

const env={NODE_ENV:"development",APP_URL:"https://example.test",RATE_LIMIT_SECRET:"x".repeat(64),
  SUPABASE_URL:"https://fixture.supabase.co",SUPABASE_SECRET_KEY:"sb_secret_fixture",
  MAIL_ENABLED:"true",MAIL_FROM:"reports@example.test",RESEND_API_KEY:"re_fixture"};
const input={requestId:crypto.randomUUID(),reportId:crypto.randomUUID(),email:" A@example.test ",
  company:"<private>",intent:"report",consent:false};
async function run(patch={},options={}) {
  const calls=[];
  const send=async(url,init)=>{
    const path=new URL(url).pathname;
    const body=init.body && JSON.parse(init.body);
    calls.push({path,body,headers:init.headers});
    if(path.endsWith("reserve_usage")) return Response.json(options.gate??"allowed");
    if(path.endsWith("reports")) {
      const snapshot=buildReport(reportInput([sample]));
      snapshot.plan.saved=options.saved??2000;
      return Response.json(options.missing?[]:[{created_at:new Date().toISOString(),snapshot}]);
    }
    if(path.endsWith("lead_delivery")) {
      if(body.p_action==="reserve") return Response.json(options.reserve??"send");
      if(options.lost) throw Error();
      return Response.json(body.p_action);
    }
    if(path==="/v3/smtp/email") return Response.json({messageId:"<test@relay.example.test>"},{status:options.status??201});
    if(path==="/emails"){
      if(options.timeout) throw Error("private");
      return Response.json({id:crypto.randomUUID()},{status:options.status??200});
    }
    throw Error();
  };
  const result=await handleLead(new Request(env.APP_URL+"/api/leads",{method:"POST",
    headers:{origin:env.APP_URL,"Content-Type":"application/json"},body:JSON.stringify({...input,...patch})}),
    {...env,...options.env},send);
  return {state:(await result.json()).state,status:result.status,calls,mail:calls.filter(c=>c.path==="/emails")};
}
test("use strict unrounded thresholds",()=>{
  assert.deepEqual([0,49.999,50,1000,1000.001].map(offer),["price_alert","price_alert",null,null,"callback"]);
});
test("reject header injection, oversized fields, arbitrary bands and missing consent",()=>{
  for(const patch of [{email:"a@example.test\n"},{company:"x".repeat(151)},{role:"a\rb"},
    {spendBand:"invalid"},{intent:"callback"},{intent:"price_alert"},{consent:true},{saved:9999}])
    assert.equal(leadRequest.safeParse({...input,...patch}).success,false);
});
test("disabled or unverified mail does not store contact data",async()=>{
  assert.equal(mailReady({...env,MAIL_FROM:"onboarding@resend.dev"}),false);
  assert.equal((await run({},{env:{MAIL_ENABLED:"false"}})).calls.length,0);
});
test("send only fixed content and settle an accepted email",async()=>{
  const {state,calls,mail}=await run();
  assert.equal(state,"accepted");
  assert.equal(mail.length,1);
  assert.equal(mail[0].headers["Idempotency-Key"],"tokentrim/report/"+input.requestId);
  assert.deepEqual(mail[0].body.to,["a@example.test"]);
  assert.ok(mail[0].body.html.includes(env.APP_URL+"/r/"+input.reportId));
  assert.ok(mail[0].body.text.includes("$1,350.00"));
  assert.ok(!JSON.stringify(mail[0].body).includes("private"));
  assert.ok(calls.at(-1).body.p_data.messageId);
});
test("do not send on duplicate, rate denial, missing report or conflict",async()=>{
  for(const options of [{reserve:"accepted"},{reserve:"unknown"},{reserve:"conflict"},{gate:"rate"},{missing:true}])
    assert.equal((await run({},options)).mail.length,0);
});
test("record follow-up only with consent and a matching report, independent of mail",async()=>{
  for(const [intent,saved] of [["callback",1100],["price_alert",0]]) {
    const result=await run({intent,consent:true},{saved,reserve:"recorded",env:{MAIL_ENABLED:"false"}});
    assert.equal(result.state,"recorded");
    assert.equal(result.mail.length,0);
    assert.equal((await run({intent,consent:true},{saved:100})).status,422);
  }
});
test("distinguish retryable failures and uncertain acceptance",async()=>{
  for(const [options,state] of [[{status:429},"retryable"],[{status:400},"rejected"],[{timeout:true},"unknown"],[{lost:true},"unknown"]]){
    const result=await run({},options);
    assert.equal(result.state,state);
    assert.equal(result.mail.length,1);
  }
});
test("Brevo uses a verified mailbox configuration, a stable UUID and no Resend credentials",async()=>{
  const config={MAIL_PROVIDER:"brevo",BREVO_API_KEY:"fixture",MAIL_FROM:"sender@example.test"};
  const result=await run({},{env:config});
  assert.equal(result.state,"accepted");
  const outbound=result.calls.filter(c=>c.path==="/v3/smtp/email");
  assert.equal(outbound.length,1);
  const [{headers,body}]=outbound;
  assert.equal(headers["api-key"],"fixture");
  assert.equal(headers.Authorization,undefined);
  assert.equal(body.headers.idempotencyKey,input.requestId);
  assert.deepEqual(body.to,[{email:"a@example.test"}]);
  assert.equal(body.sender.email,config.MAIL_FROM);
  assert.ok(body.textContent.includes(input.reportId) && body.htmlContent.includes(input.reportId));
  assert.ok(!JSON.stringify(body).includes("private"));
  assert.equal(result.calls.at(-1).body.p_data.messageId,"<test@relay.example.test>");
});
test("never fall back to a different sender on ambiguous Brevo outcomes or missing configuration",async()=>{
  const config={MAIL_PROVIDER:"brevo",BREVO_API_KEY:"fixture"};
  assert.equal((await run({},{env:{MAIL_PROVIDER:"brevo"}})).calls.length,0);
  assert.equal((await run({},{env:{MAIL_PROVIDER:"other"}})).calls.length,0);
  const result=await run({},{env:config,status:503});
  assert.equal(result.state,"unknown");
  assert.equal(result.mail.length,0);
  assert.equal((await run({},{env:config,status:429})).state,"retryable");
});
