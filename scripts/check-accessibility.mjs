import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";

const base = process.argv[2] || "https://tokentrim-indol.vercel.app";
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const browser = await chromium.launch({ channel: "chrome" });
const failures = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push(error.message));
  await page.route("**/*", route => route.request().method() === "GET"
    ? route.continue() : route.abort());
  async function visit(path) {
    const response = await page.goto(new URL(path, base).href, { waitUntil: "networkidle" });
    assert.equal(response.status(), 200);
    await page.addScriptTag({ path: axe });
  }
  async function check(state) {
    for (const width of [1440, 768, 320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) failures.push({ state, width, overflow });
      if (width === 390 || width === 1440) {
        const issues = await page.evaluate(async () => (await window.axe.run()).violations.map(
          v => [v.id, v.nodes.length, v.nodes[0].target, v.nodes[0].failureSummary]));
        if (issues.length) failures.push({ state, width, issues });
      }
    }
    console.log("Checked", state);
  }
  const activate = async name => {
    const button = page.getByRole("button", { name, exact: true });
    await button.focus();
    await page.keyboard.press("Enter");
  };
  await visit("/");
  await check("calculator");
  await activate("+ Add workload");
  await page.locator(".advanced summary").first().press("Enter");
  await check("incomplete workload and advanced settings");
  await activate("Describe workload");
  await check("description");
  await activate("Try offline example");
  await page.locator(".reviewIntro h2:focus").waitFor({ timeout: 4000 });
  await check("offline review");
  await activate("Back to description");
  await page.locator("textarea:focus").waitFor({ timeout: 4000 });
  await visit("/r/19a69d1f-b7ee-4356-a9f0-4c037df7282e");
  assert.equal(await page.locator("#reportHeading").innerText(), "LLM cost report");
  await check("public report");
} finally {
  await browser.close();
  if (failures.length) console.error(JSON.stringify(failures));
}
assert.equal(failures.length, 0);
