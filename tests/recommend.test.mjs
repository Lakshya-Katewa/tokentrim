import test from "node:test";
import assert from "node:assert/strict";
import {sample,tasks,qualities,models} from "../src/engine/baseline.ts";
import {recommend} from "../src/engine/recommend.ts";

const rank = patch=>recommend([{...sample,...patch}]).rows[0];
const near = (a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" vs "+b);

test("returns three distinct options while preserving the starting model",()=>{
  const line=Object.freeze({...sample});
  const row=recommend([line]).rows[0];
  assert.equal(row.current.name,line.model);
  assert.deepEqual(row.options.map(x=>x.name),["Qwen3.5 9B","Mistral Small 4","DeepSeek V3.2"]);
  assert.equal(row.saved,1303.5);
});
test("batch changes the winner despite a more expensive list price",()=>{
  const row=rank({batch:"100"});
  assert.equal(row.chosen.name,"Mistral Small 4");
  assert.equal(row.chosen.optimized,30);
  assert.equal(row.chosen.monthly,60);
});
test("a switch retires the original cache and batch savings",()=>{
  const result=recommend([{...sample,hits:"80",prefix:"100",batch:"25"}]);
  assert.equal(result.cache,0);
  assert.equal(result.batch,0);
  near(result.saved,1303.5);
  near(result.extra,833.25);
  near(result.contract,37.2);
});
test("quality floor is never relaxed when there are fewer than three options",()=>{
  assert.equal(rank({quality:qualities[0]}).status,"unmatched");
  const row=rank({task:tasks[5],quality:qualities[0]});
  assert.equal(row.options.length,2);
  assert.ok(row.options.every(c=>c.quality.tier==="Frontier"));
});
test("a cheap but ineligible baseline stays visible without a compliance claim",()=>{
  const row=rank({model:"Ministral 3 (3B)",task:tasks[3],quality:qualities[0]});
  assert.equal(row.status,"conflict");
  assert.equal(row.extra,0);
  assert.equal(row.chosen.quality.eligible,false);
});
test("keep the current model on a tie",()=>{
  const row=rank({model:"Ministral 3 (3B)",task:tasks[1],quality:qualities[2],output:"1000"});
  assert.equal(row.status,"keep");
  assert.equal(row.options[0].current,true);
  near(row.options[0].optimized,row.options[1].optimized);
});
test("large requests require manual review and invalid drafts block a plan",()=>{
  for(const patch of [{input:"32001"},{output:"4097"}]){
    const row=rank(patch);
    assert.equal(row.status,"review");
    assert.equal(row.extra,0);
  }
  assert.throws(()=>recommend([sample,{...sample,input:""}]));
});
test("all catalog baselines reconcile for every quality and task across jobs",()=>{
  for(const task of tasks) for(const quality of qualities) for(const model of models){
    const job={...sample,model:model.name,task,quality,prefix:"90",hits:"85",batch:"40"};
    const r=recommend([sample,job]);
    near(r.saved,r.cache+r.batch+r.modelDelta);
    near(r.saved+r.optimized,r.rows.reduce((sum,row)=>sum+row.current.monthly,0));
    near(r.annual,12*r.saved);
    for(const row of r.rows){
      assert.ok(row.extra>=0);
      assert.ok(row.options.every(x=>x.quality.eligible));
      if(!row.chosen.current) assert.equal(row.chosen.reads,0);
    }
  }
});
