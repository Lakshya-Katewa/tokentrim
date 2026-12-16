import test from "node:test";
import assert from "node:assert/strict";
import { sample, example, summarize, restoreDraft, tasks, qualities, limit } from "../src/engine/baseline.ts";

test("sums separate model costs without applying hypothetical discounts",()=>{
  const second={...sample,model:"Claude Haiku 4.5",prefix:"100",batch:"100"};
  const {total,rows}=summarize([sample,second]);
  assert.deepEqual(total,{inputCost:800,outputCost:1000,monthly:1800});
  assert.equal(rows[1].cost.monthly,450);
});
test("incomplete jobs survive storage and block partial totals",()=>{
  const jobs=restoreDraft(JSON.stringify([sample,{...sample,calls:"",task:tasks[2],quality:qualities[2],batch:"80"}]));
  assert.equal(jobs[1].calls,"");
  assert.equal(jobs[1].batch,"80");
  assert.equal(jobs[1].task,tasks[2]);
  assert.equal(jobs[1].quality,qualities[2]);
  const {total,rows}=summarize(jobs);
  assert.equal(total,null);
  assert.ok(rows[1].error);
  assert.equal(rows[0].cost.monthly,1350);
});
test("migrates a legacy single workload",()=>{
  const lines=restoreDraft(JSON.stringify(example));
  assert.equal(lines[0].prefix,"0");
  assert.equal(summarize(lines).total.monthly,1350);
});
test("rejects invalid percentages and unsupported choices",()=>{
  for (const change of [{batch:"101"},{prefix:""},{batch:"-1"},{prefix:"0.3"},{task:"invalid"},{quality:""}])
    assert.equal(summarize([{...sample,...change}]).total,null);
});
test("enforces draft size and rejects corrupted storage",()=>{
  assert.equal(summarize(Array(limit).fill(sample)).total.monthly,13500);
  for(const raw of ["[]","null","bad",JSON.stringify(Array(limit+1).fill(sample)),JSON.stringify({...sample,model:"retired"})])
    assert.throws(()=>restoreDraft(raw));
});
