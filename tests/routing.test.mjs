import test from "node:test";
import assert from "node:assert/strict";
import {sample, models, tasks, qualities, restoreDraft} from "../src/engine/baseline.ts";
import {recommend} from "../src/engine/recommend.ts";

const pinned={...sample,easy:"20",strategy:"retain"};
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+" vs "+y);
const row=patch=>recommend([{...pinned,...patch}]).rows[0];

test("20% easy and 80% retained prices each request exactly once",()=>{
  const r=row({});
  assert.equal(r.status,"route");
  assert.equal(r.modelDelta,0);
  assert.equal(r.split.easyCalls,20000);
  assert.equal(r.split.hardCalls,80000);
  near(r.split.easy.optimized,9.30);
  near(r.split.hard.optimized,1080);
  near(r.saved,260.70);
});
test("losing split does not inflate full switch savings",()=>{
  const r=row({strategy:"auto"});
  assert.equal(r.status,"switch");
  assert.ok(r.split.optimized>r.priced.optimized);
  assert.equal(r.routingDelta,0);
  near(r.saved,1303.50);
});
test("reprice cache and batch for remaining traffic, apply contract last",()=>{
  const r=recommend([{...pinned,prefix:"100",hits:"80",batch:"25"}]);
  const split=r.rows[0].split;
  assert.equal(split.hard.reads,48000);
  assert.equal(split.hard.batched,20000);
  assert.equal(split.easy.reads,0);
  near(r.cache,241.2);
  near(r.batch,135);
  near(r.optimized,713.10);
  near(r.extra,166.65);
  near(r.contract,570.48);
});
test("zero, one and all calls respect the routing boundary",()=>{
  assert.equal(row({easy:"0"}).status,"retain");
  assert.equal(row({calls:"1"}).split,null);
  assert.equal(row({easy:"100"}).status,"switch");
  assert.equal(row({easy:"100"}).routingDelta,0);
});
test("no route circumvents eligibility or review limits",()=>{
  for(const input of [{quality:qualities[0]},{model:"Ministral 3 (3B)"},{output:"4097"}])
    assert.equal(row(input).split,null);
  assert.equal(row({task:tasks[3],quality:qualities[0]}).status,"blocked");
});
test("legacy classification defaults and explicit overrides survive reload",()=>{
  const legacy={...sample,task:tasks[1]};
  assert.equal(restoreDraft(JSON.stringify(legacy))[0].easy,"20");
  assert.equal(restoreDraft(JSON.stringify([{...legacy,easy:"0"}]))[0].easy,"0");
  assert.equal(restoreDraft(JSON.stringify([pinned]))[0].strategy,"retain");
  for (const change of [{easy:"101"},{easy:"-1"},{easy:"1.1"},{strategy:"invalid"}])
    assert.throws(()=>row(change));
});
test("all providers and quality floors conserve odd traffic and savings",()=>{
  for(const {name} of models) for(const task of tasks) for(const quality of qualities){
    const r=recommend([sample,{...pinned,model:name,task,quality,calls:"101",easy:"37",batch:"51",prefix:"100",hits:"90"}]);
    const job=r.rows[1];
    near(r.saved,r.routing+r.modelDelta+r.cache+r.batch);
    near(r.optimized+r.saved,1350+job.current.monthly);
    if(job.split){
      const {easy,hard,easyCalls,hardCalls}=job.split;
      assert.equal(easyCalls+hardCalls,101);
      assert.ok(easy.quality.eligible && hard.quality.eligible);
      assert.ok(easy.batched+hard.batched<=51);
      assert.ok(hard.reads+hard.batched<=hardCalls);
      assert.equal(easy.reads,0);
    }
  }
});
