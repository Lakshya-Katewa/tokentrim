import test from "node:test";
import assert from "node:assert/strict";
import { models, restoreDraft, sample } from "../src/engine/baseline.ts";
import { savings } from "../src/engine/savings.ts";

const job = {...sample, prefix:"100",hits:"80"};
const quote = patch => savings([{...job,...patch}]);
function near(actual,expected) {
  assert.ok(Math.abs(actual-expected)<1e-8, actual+" vs "+expected);
}
test("80% reads less cold writes on $600 input, output unchanged",()=>{
  near(quote({}).cache,600*(.8*.9-.2*.25));
  near(quote({}).optimized,948);
});
test("one call cannot hit its own prefix",()=>assert.equal(quote({calls:"1",hits:"100"}).saved,0));
test("skip costly writes and insufficient prefixes",()=>{
  assert.equal(quote({hits:"10"}).saved,0);
  assert.equal(quote({input:"1023"}).saved,0);
  assert.ok(quote({input:"1024"}).saved>0);
});
test("Mistral rounds down to full 64-token blocks",()=>{
  near(quote({model:"Mistral Large 4",input:"127"}).cache,64*.7*.9*.08);
});
test("DeepSeek off-peak scales both cache rates",()=>{
  near(quote({model:"deepseek-flash",peak:"0"}).cache,160*(.15-.003));
});
test("batch only applies to eligible input and output",()=>{
  near(quote({prefix:"0",batch:"25"}).batch,168.75);
});
test("no overlap: $301.50 cache on 75% plus $168.75 batch on 25%",()=>{
  const r=quote({batch:"25"});
  near(r.cache,301.5);
  near(r.batch,168.75);
  near(r.optimized,879.75);
  near(r.annual,5643);
  near(r.contract,703.8);
});
test("all batch eliminates reads, one remaining call gets no hits",()=>{
  assert.equal(quote({batch:"100"}).cache,0);
  assert.equal(quote({batch:"90",calls:"10"}).cache,0);
});
test("retain cache-only when cheaper than batch",()=>{
  const r=quote({batch:"100",output:"0"});
  assert.equal(r.batch,0);
  near(r.optimized,198);
});
test("invalid assumptions block totals and saved hit rates round trip",()=>{
  assert.throws(()=>quote({hits:"101"}));
  assert.equal(restoreDraft(JSON.stringify([job]))[0].hits,"80");
});
test("multiple lines conserve spend across the catalog",()=>{
  for(const model of models) for(const batch of ["0","50","100"]){
    const r=savings([job,{...job,model:model.name,batch,input:"5000"}]);
    near(r.optimized+r.saved,r.rows[0].monthly+r.rows[1].monthly);
    for(const row of r.rows) {
      assert.ok(row.reads+row.batched<=100000);
      assert.ok(row.optimized>=0 && row.optimized<=row.monthly);
    }
  }
});

test("DeepInfra cache rates apply only to measured hits with no batch credit",()=>{
  for(const [model,input,read] of [["DeepSeek V4 Pro (DeepInfra)",1.3,.1],["DeepSeek V3.2",.26,.13],["DeepSeek V4 Flash 0731",.06,.015]]){
    const r=quote({model,peak:"0",batch:"100"});
    near(r.cache,160*(input-read));
    assert.equal(r.batch,0);
  }
});
