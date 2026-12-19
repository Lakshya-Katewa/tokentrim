import assert from "node:assert/strict";
import {z} from "zod";

// Read only a known public example. No credentials, writes or model calls.
const id=z.uuidv4().parse(process.argv[2]);
const url="https://tokentrim-indol.vercel.app/r/"+id;
const load=async target=>{
  const response=await fetch(target,{redirect:"error",signal:AbortSignal.timeout(20000)});
  assert.equal(response.status,200);
  return response;
};
const html=await (await load(url)).text();
assert.ok(!/sb_secret_|subject_hash|provider_message_id|RESEND_API_KEY/.test(html),"Check public payload for private fields");
const page=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
for(const marker of ["LLM cost report","Inputs and assumptions","Copy link","Print / Save PDF","Use these inputs"])
  assert.ok(page.includes(marker),"Missing "+marker);
const tags=page.match(/<(?:meta|link)\b[^>]+>/gi)??[];
for(const [key,value] of [
  ['rel="canonical"','href="'+url+'"'],
  ['name="robots"',"noindex"],
  ['property="og:image"','content="'+url+'/opengraph-image"'],
  ['name="twitter:card"','content="summary_large_image"']
]) assert.ok(tags.some(tag=>tag.includes(key)&&tag.includes(value)),"Missing metadata "+key);
const image=await load(url+"/opengraph-image");
assert.equal(image.headers.get("content-type")?.split(";")[0],"image/png");
const png=Buffer.from(await image.arrayBuffer());
assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
assert.equal(png.readUInt32BE(16),1200);
assert.equal(png.readUInt32BE(20),630);
console.log("Public HTML, canonical URL, noindex, social metadata and 1200 × 630 PNG verified.");
