import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = "https://tokentrim-indol.vercel.app/";
async function fetchPage() {
  const response = await fetch(url, {signal: AbortSignal.timeout(20000)});
  assert.equal(response.status, 200, "Expected a publicly accessible page");
  assert.equal(new URL(response.url).hostname, new URL(url).hostname, "Unexpected redirect");
  return response.text();
}
const local = process.argv.includes("--local");
const html = local ? await readFile(".next/server/app/index.html","utf8") : await fetchPage();
const page = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
for (const marker of ["TokenTrim","Find savings in","Calculate my costs","Describe in English","Potential savings","Your cost comparison","ESTIMATED REDUCTION","How these savings add up","Add workload","Quality requirement","$1,350.00"]) {
  assert.ok(page.includes(marker), "Missing calculator content: "+marker);
}
assert.ok((page.match(/<optgroup\b/g) ?? []).length >= 7, "Expected seven provider groups");
console.log("Calculator HTML verified at",local ? "local production build" : url);
