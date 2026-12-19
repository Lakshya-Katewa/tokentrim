import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.argv[2] || "http://127.0.0.1:3141";
const browser = await chromium.launch({channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
  page.setDefaultTimeout(12000);
  const errors = [], reports = [], leads = [];
  const id = "672ab274-6589-4603-9468-62692931577e";
  let checks = 0;
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/leads" && request.method() === "GET") {
      if (++checks === 1) return; // Stall until the client aborts.
      return route.fulfill({json:{ready:true,enabled:true}});
    }
    if (request.method() === "GET") return route.continue();
    if (path === "/api/reports") {
      reports.push(request.postDataJSON().requestId);
      if (reports.length === 1) return route.fulfill({json:{}});
      return route.fulfill({status:201,json:{id,url:base+"/r/"+id,annual:1200,saved:100}});
    }
    if (path === "/api/leads") {
      leads.push(request.postDataJSON().requestId);
      if (leads.length === 1) return route.abort();
      return route.fulfill({json:{state:"accepted"}});
    }
    return route.abort();
  });
  const click = name => page.getByRole("button",{name,exact:true}).click();
  await page.goto(base,{waitUntil:"networkidle"});
  await click("Save local snapshot ↓");
  await page.evaluate(()=>localStorage.setItem("tokentrim-v1","{"));
  await page.reload({waitUntil:"networkidle"});
  await page.getByText(/Couldn’t restore the draft/).waitFor();
  await page.getByRole("button",{name:"Restore inputs"}).waitFor();
  await click("+ Add workload");
  await click("Fix workload 2");
  await page.locator('#calls:focus[aria-invalid="true"]').waitFor();
  page.on("dialog", dialog => dialog.accept());
  await click("Load example");
  await click("Create shareable report");
  await page.getByText(/Couldn’t confirm creation/).waitFor();
  await click("Create shareable report");
  await page.getByText("Checking contact options…").waitFor();
  await page.getByRole("button",{name:"Copy link"}).waitFor();
  await click("Retry contact options");
  const email = page.getByLabel("Email address");
  await email.fill("test@example.org");
  await click("Send report");
  await page.getByText(/Retry without changing/).waitFor();
  assert.equal(await email.inputValue(),"test@example.org");
  await click("Send report");
  await page.getByText(/provider accepted/).waitFor();
  for (const ids of [reports,leads]) {
    assert.equal(ids.length,2);
    assert.ok(ids[0]);
    assert.equal(ids[0],ids[1]);
  }
  await page.goto(base+"/r/invalid");
  await page.getByRole("heading",{name:"Report not found"}).waitFor();
  assert.deepEqual(errors,[]);
  console.log("Snapshot recovery, invalid input focus, simulated retries and missing report passed.");
} finally {
  await browser.close();
}
