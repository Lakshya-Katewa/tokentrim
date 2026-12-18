import test from "node:test";
import assert from "node:assert/strict";
import {intakeRequest,stageExtraction,responseSchema} from "../src/contracts/intake.ts";
import {toDrafts} from "../src/contracts/workload.ts";
import {estimate,models} from "../src/engine/baseline.ts";

const base={provider:"Anthropic",model:"Claude Sonnet 4.6",monthlyRequests:40000,
  inputTokens:2000,outputTokens:500,task:"Chat",quality:null,repeatedPrefix:null,
  batchEligible:null,inferredFields:[],volumeUnit:"api_calls"};
const stage=(...workloads)=>stageExtraction({workloads});

test("separate monthly API calls from tickets requiring review",()=>{
  const [first,second]=stage(base,{...base,provider:"Google",model:null,
    monthlyRequests:200000,volumeUnit:"items",task:"Classification / extraction"});
  assert.equal(first.monthlyRequests,40000);
  assert.equal(second.monthlyRequests,null);
  assert.ok(second.needsCallCount && second.missing.includes("model"));
  assert.throws(()=>toDrafts([first]));
});
test("distinguish missing, inferred and explicit zero",()=>{
  const [line]=stage({...base,repeatedPrefix:0,inferredFields:["inputTokens"]});
  assert.ok(!line.missing.includes("repeatedPrefix"));
  assert.deepEqual(line.inferredFields,["inputTokens"]);
  assert.ok(line.missing.includes("quality"));
});
test("reject DeepSeek host mixups and retired aliases",()=>{
  for(const model of ["DeepSeek V3.2","deepseek-v4-flash","deepseek-v4-flash-vision-exp"])
    assert.throws(()=>stage({...base,provider:"DeepSeek",model}));
  assert.equal(stage({...base,provider:"DeepInfra",model:"DeepSeek V3.2"}).length,1);
});
test("reject injected prices, invalid types, bad percentages and invalid totals",()=>{
  for(const patch of [{monthlyCost:0},{monthlyRequests:"40000"},{monthlyRequests:1.5},
    {inputTokens:-1},{batchEligible:101},{task:"unknown"},{quality:"perfect"},
    {inputTokens:200000},{outputTokens:0,inputTokens:0},{inputTokens:Infinity}]){
    assert.throws(()=>stage({...base,...patch}));
  }
});
test("reject duplicate, unknown or missing inferred fields",()=>{
  for(const inferredFields of [["inputTokens","inputTokens"],["discount"],["quality"]])
    assert.throws(()=>stage({...base,inferredFields}));
});
test("never silently truncate excessive jobs or accept partial invalid output",()=>{
  assert.throws(()=>stage());
  assert.throws(()=>stage(...Array(11).fill(base)));
  assert.throws(()=>stage(base,{...base,model:"unknown"}));
  assert.equal(stage(...Array(10).fill(base)).length,10);
});
test("reviewed numeric fields map to the existing calculator and bill $540",()=>{
  const {volumeUnit,inferredFields,...rest}=base;
  assert.ok(volumeUnit && inferredFields);
  const job={...rest,quality:"Good enough is fine",batchEligible:0,repeatedPrefix:0,
    cacheHits:0,easyShare:0,peakShare:100,strategy:"auto"};
  assert.equal(estimate(toDrafts([job])[0]).monthly,540);
  for(const patch of [{price:1},{provider:"Mistral"},{model:null},{cacheHits:101},{outputTokens:200000}])
    assert.throws(()=>toDrafts([{...job,...patch}]));
});
test("intake request limits and request id",()=>{
  const id={requestId:"103ee302-cbd9-4ad1-94ec-3532db84f9d8"};
  assert.ok(intakeRequest.safeParse({...id,description:"x".repeat(2000)}).success);
  for(const description of ["","  ","x".repeat(2001)])
    assert.ok(!intakeRequest.safeParse({...id,description}).success);
  assert.ok(!intakeRequest.safeParse({requestId:"no",description:"hello"}).success);
});
test("generated response schema uses the actual model catalog",()=>{
  const line=responseSchema.properties.workloads.items;
  assert.deepEqual(line.properties.model.anyOf[0].enum,models.map(m=>m.name));
  assert.equal(line.additionalProperties,false);
  assert.equal(responseSchema.$schema,undefined);
});
