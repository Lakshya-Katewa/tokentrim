import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {models,providers,example,estimate} from "../src/engine/baseline.ts";

test("catalog covers seven providers with distinct names and positive prices",()=>{
  assert.equal(providers.length,7);
  assert.equal(new Set(models.map(m=>m.name)).size,models.length);
  for(const provider of providers)
    assert.ok(models.filter(m=>m.provider===provider).length >= (provider==="DeepSeek"?2:3));
  for(const m of models) assert.ok(m.input>0 && m.output>0);
});
test("DeepSeek peak, blended and off-peak pricing",()=>{
  const line={...example,model:"deepseek-flash"};
  assert.equal(estimate(line).monthly,120);
  assert.equal(estimate({...line,peak:"50"}).monthly,90);
  assert.equal(estimate({...line,peak:"0"}).monthly,60);
  assert.throws(()=>estimate({...line,peak:"101"}));
  assert.equal(estimate({...example,peak:"0"}).monthly,1350);
});
test("Haiku long prompt changes both rates above threshold",()=>{
  const line={...example,model:"Claude Haiku 5.5",calls:"1000000",input:"100000"};
  assert.equal(estimate(line).monthly,10250);
  assert.equal(estimate({...line,input:"100001"}).monthly,51250.5);
});
test("pricing document matches the published catalog",()=>{
  const rendered=execFileSync(process.execPath,["--experimental-strip-types","scripts/pricing.mjs"],{encoding:"utf8"});
  assert.equal(rendered,readFileSync("PRICING_SOURCES.md","utf8"));
});

test("hosted DeepSeek has three distinct tariffs isolated from direct discounts",()=>{
  const hosted=models.filter(m=>m.provider==="DeepInfra");
  assert.equal(hosted.length,3);
  for(const model of hosted){
    const line={...example,model:model.name};
    assert.equal(estimate({...line,peak:"0"}).monthly,estimate({...line,peak:"100"}).monthly);
  }
  assert.deepEqual(models.filter(m=>m.provider==="DeepSeek").map(m=>m.name).sort(),
    ["deepseek-flash","deepseek-v4-pro"]);
});
