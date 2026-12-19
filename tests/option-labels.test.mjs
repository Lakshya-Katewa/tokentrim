import test from "node:test";
import assert from "node:assert/strict";
import {optionLabel,costDifference} from "../src/app/option-labels.ts";
import {sample,qualities,tasks} from "../src/engine/baseline.ts";
import {recommend} from "../src/engine/recommend.ts";

const rank=patch=>recommend([{...sample,...patch}]).rows[0];
const badges=row=>row.options.map(option=>optionLabel(row,option));

test("highlight the optimised winner and explain the incremental saving",()=>{
  const row=rank({batch:"100"});
  assert.equal(row.chosen.name,"Mistral Small 4");
  assert.deepEqual(badges(row),["Recommended",null,null]);
  assert.equal(costDifference(row.current.optimized,row.chosen.optimized),"$645.00 less");
});
test("keep split roles separate from full model endorsements",()=>{
  const row=rank({easy:"20",strategy:"retain"});
  assert.equal(row.status,"route");
  assert.equal(optionLabel(row,row.split.easy),"Easy calls only");
  assert.equal(optionLabel(row,row.current),"Difficult calls");
  assert.ok(!badges(row).includes("Recommended"));
});
test("do not endorse a full switch under retention, large contexts or conflicts",()=>{
  for(const patch of [{strategy:"retain",easy:"0"},{input:"40000"},
    {model:"Ministral 3 (3B)",task:tasks[3],quality:qualities[0]}]){
    const row=rank(patch);
    assert.ok(["retain","review","conflict"].includes(row.status));
    assert.ok(!badges(row).includes("Recommended"));
  }
  assert.deepEqual(badges(rank({quality:qualities[0]})),[]);
});
test("distinguish a tie from small increases and savings",()=>{
  assert.equal(costDifference(2,2+1e-12),"Same cost");
  assert.equal(costDifference(1,1.005),"<$0.01 more");
  assert.equal(costDifference(2,1.999),"<$0.01 less");
  const keep=rank({model:"Qwen3.5 9B"});
  assert.equal(optionLabel(keep,keep.current),"Keep current");
});
