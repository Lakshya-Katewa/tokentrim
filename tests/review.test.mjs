import test from "node:test";
import assert from "node:assert/strict";
import {cardsFrom,editCard,validateCard} from "../src/contracts/review.ts";
import {toDrafts} from "../src/contracts/workload.ts";
import {summarize} from "../src/engine/baseline.ts";

const job={provider:"Anthropic",model:"Claude Sonnet 4.6",monthlyRequests:40000,inputTokens:2000,
  outputTokens:500,task:"Chat",quality:"Good enough is fine",repeatedPrefix:0,batchEligible:0,
  inferredFields:[],volumeUnit:"api_calls"};
const card=(extra={})=>cardsFrom({workloads:[{...job,...extra}]})[0];

test("recompute ambiguous calls even when metadata claims confirmation",()=>{
  const draft=card({volumeUnit:"items",needsCallCount:false,missing:[]});
  assert.equal(draft.values.monthlyRequests,"");
  assert.equal(validateCard(draft).success,false);
  const edited=editCard(draft,"monthlyRequests","40000");
  assert.ok(edited.edited.monthlyRequests);
  assert.equal(draft.values.monthlyRequests,"");
  assert.equal(summarize(toDrafts([validateCard(edited).data])).total.monthly,540);
});
test("clear incompatible models on provider change",()=>{
  const next=editCard(card(),"provider","Google");
  assert.equal(next.values.model,"");
  assert.equal(validateCard(next).success,false);
});
test("preserve zero percentages and reject blank, fractional or out-of-range input",()=>{
  assert.equal(card().values.batchEligible,"0");
  for(const value of ["","1.5","1e2","101","-1"," "])
    assert.equal(validateCard(editCard(card(),"batchEligible",value)).success,false);
});
test("reject invalid draft arrays and unexpected fields",()=>{
  assert.throws(()=>cardsFrom({workloads:[]}));
  assert.throws(()=>card({cost:10}));
  assert.throws(()=>cardsFrom({workloads:Array(11).fill(job)}));
});
