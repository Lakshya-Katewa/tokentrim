import assert from "node:assert/strict";
import test from "node:test";
import {periodFigures,reduction} from "../src/app/dashboard-values.ts";
import {recommend} from "../src/engine/recommend.ts";
import {sample,summarize} from "../src/engine/baseline.ts";

test("monthly and annual dashboard figures reconcile across multiple workloads",()=>{
  const lines=[sample,{...sample,easy:"20",strategy:"retain",prefix:"100",hits:"80",batch:"25"}];
  const baseline=summarize(lines).total.monthly;
  const plan=recommend(lines);
  for(const annual of [false,true]){
    const period=periodFigures(plan,baseline,annual);
    assert.equal(period.current,2700*(annual?12:1));
    assert.ok(Math.abs(period.current-period.proposed-period.saved)<1e-8);
    assert.ok(Math.abs(period.sources.reduce((sum,s)=>sum+s.amount,0)-period.saved)<1e-8);
    assert.equal(period.percent,reduction(plan.saved,baseline));
    assert.ok(period.sources.every(s=>s.width>=0 && s.width<=100));
  }
});
test("saved totals survive period switches and signed contributions retain their sign",()=>{
  const figures={modelDelta:-1,routing:0,cache:2,batch:3,optimized:6,saved:4,annual:48};
  const yearly=periodFigures(figures,10,true);
  assert.equal(yearly.sources[0].amount,-12);
  assert.equal(yearly.sources[3].width,100);
  assert.equal(yearly.saved,48);
  assert.equal(yearly.percent,"40%");
});
test("avoid misleading percentages for zero, tiny and near-total reductions",()=>{
  assert.equal(reduction(0,0),"—");
  assert.equal(reduction(0,10),"0%");
  assert.equal(reduction(.001,10),"<0.1%");
  assert.equal(reduction(9.9999,10),">99.9%");
  const zero={modelDelta:0,routing:0,cache:0,batch:0,optimized:10,saved:0,annual:0};
  assert.ok(periodFigures(zero,10,false).sources.every(s=>s.width===0));
});
