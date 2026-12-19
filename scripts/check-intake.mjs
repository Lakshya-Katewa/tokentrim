import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const live = process.argv.includes("--live");
const base = "https://tokentrim-indol.vercel.app";
const description = "We run a support bot on Claude Sonnet 4.6 with 40k API calls a month. Input averages 2,000 tokens and output 500. We also classify 200k tickets monthly on Gemini with a nightly job.";
const browser = await chromium.launch({channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:390,height:850},serviceWorkers:"block"});
  page.setDefaultTimeout(20000);
  const click = name => page.getByRole("button",{name,exact:true}).click();
  const input = page.getByLabel("Workload description");
  const errors = new Map([[504,/Extraction timed out/],[429,/Usage limit reached/],
    [502,/couldn’t parse/],[403,/location or site/],[503,/AI extraction is unavailable/] ]);
  let status = 0, requests = 0;
  await page.route("**/*",route=>{
    const req=route.request();
    if(req.method()==="GET") return route.continue();
    if(req.url()!==base+"/api/intake" || req.method()!=="POST") return route.abort();
    requests++;
    if(live) return requests===1 ? route.continue() : route.abort();
    return route.fulfill({status,json:{}});
  });
  await page.goto(base,{waitUntil:"networkidle"});
  await click("Describe workload");
  await input.fill(description);
  const submit=()=>click("Review extracted workloads");
  const unchanged=async()=>assert.equal(await page.evaluate(()=>localStorage.getItem("tokentrim-v1")),null);
  if(!live){
    for(const [code,message] of errors){
      status=code;
      await submit();
      await page.getByText(message).waitFor();
      assert.equal(await input.inputValue(),description);
      await unchanged();
    }
    assert.equal(requests,errors.size);
    await click("Switch to manual entry");
    await page.locator("#calls").waitFor();
    console.log("Simulated intake failures and manual recovery passed.");
  } else {
    const start=Date.now();
    const response=page.waitForResponse(r=>r.url()===base+"/api/intake");
    await submit();
    const r=await response;
    console.log("Intake HTTP",r.status(),"after",Date.now()-start,"ms");
    assert.equal(r.status(),200);
    const cards=page.locator(".draftFields");
    await cards.nth(1).waitFor();
    assert.equal(await cards.count(),2);
    await unchanged();
    const field=(index,key)=>cards.nth(index).locator('[id$="-'+key+'"]');
    for(const [key,value] of Object.entries({provider:"Anthropic",model:"Claude Sonnet 4.6",
      monthlyRequests:"40000",inputTokens:"2000",outputTokens:"500"}))
      assert.equal(await field(0,key).inputValue(),value,key);
    for(const [key,value] of Object.entries({provider:"Google",model:"",monthlyRequests:"",batchEligible:""}))
      assert.equal(await field(1,key).inputValue(),value,key);
    await page.getByRole("button",{name:"Remove"}).last().click();
    await field(0,"quality").selectOption("Good enough is fine");
    await field(0,"repeatedPrefix").fill("0");
    await field(0,"batchEligible").fill("0");
    await page.locator(".confirmDraft select").selectOption("replace");
    await click("Use these workloads and calculate");
    const receipt=page.locator("aside b").filter({hasText:"$540.00"});
    await receipt.waitFor();
    await page.reload();
    await receipt.waitFor();
    assert.equal(requests,1);
    console.log("Two drafts, ambiguous ticket count, $540 reviewed total and reload passed.");
  }
} finally {
  await browser.close();
}
