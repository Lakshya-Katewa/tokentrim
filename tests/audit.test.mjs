import test from "node:test";
import assert from "node:assert/strict";
import {estimate,models,sample,selectModel,qualities,tasks} from "../src/engine/baseline.ts";
import {assess} from "../src/engine/quality.ts";
import {recommend} from "../src/engine/recommend.ts";
import {savings} from "../src/engine/savings.ts";

// Independent rate-card transcription, cents per million tokens, 2026-12-18.
// Deliberately not generated from the implementation or its Markdown export.
const cards = {
  "Claude Opus 5":[500,2500], "Claude Sonnet 4.6":[300,1500],
  "Claude Haiku 4.5":[100,500], "Claude Fable 5.2":[800,4000],
  "Claude Sonnet 5.5":[200,1000], "Claude Haiku 5.5":[10,50],
  "gpt-6.3-astra":[800,4000], "gpt-6.2-sol":[200,1000],
  "gpt-6.1-terra":[100,500], "gpt-6-luna":[10,50],
  "Gemini 4 Carbon":[400,2000], "Gemini 4 Neon":[300,1500],
  "Gemini 3.5 Flash-Lite":[30,250], "Mistral Large 4":[70,210],
  "Mistral Small 4":[15,60], "Ministral 3 (3B)":[10,10],
  "deepseek-v4-pro":[132,396], "deepseek-flash":[30,120],
  "DeepSeek V4 Pro (DeepInfra)":[130,260], "DeepSeek V3.2":[26,38],
  "DeepSeek V4 Flash 0731":[6,18],
  "Kimi K3.1 Pro":[200,1000], "Muse Spark Open 816B A42B":[125,425],
  "Qwen3.5 9B":[17,25],
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<0.00001, a+" vs "+b);

test("standard and maximum-volume bills match integer token arithmetic",()=>{
  assert.deepEqual(models.map(m=>m.name).sort(),Object.keys(cards).sort());
  for(const [model,[i,o]] of Object.entries(cards)){
    for(const calls of ["1","73251","1000000000"]){
      const job={...sample,model,calls,input:"99999",output:"1234"};
      const units=BigInt(calls)*(99999n*BigInt(i)+1234n*BigInt(o));
      near(estimate(job).monthly,Number(units)/1e8);
    }
  }
});

test("same-endpoint edits retain hits and manual switches clear them",()=>{
  const line=Object.freeze({...sample,prefix:"100",hits:"80"});
  assert.equal(selectModel(line,line.model).hits,"80");
  const changed=selectModel(line,"Claude Opus 5");
  assert.equal(changed.hits,"0");
  assert.equal(changed.prefix,"100");
  assert.equal(savings([changed]).cache,0);
});

test("no phantom savings from regrouping fractional workloads",()=>{
  const line={...sample,model:"Ministral 3 (3B)",strategy:"retain"};
  const r=recommend([{...line,calls:"12345"},{...line,calls:"99999"}]);
  assert.equal(r.saved,0);
  assert.equal(r.annual,0);
});

test("reject non-string peak percentages even when coercible",()=>{
  for(const peak of [0,50,[25],true]) assert.throws(()=>estimate({...sample,peak}));
});

test("Kimi eligibility stays limited to reviewed tasks",()=>{
  const eligible=tasks.filter(task=>assess("Kimi K3.1 Pro",task,qualities[1]).eligible);
  assert.deepEqual(eligible,["Code generation","Agentic / multi-step"]);
});

test("seeded scenarios reconcile recommendations with independently summed components",()=>{
  let seed=20261218;
  const draw=max=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed%max;};
  const pick=items=>items[draw(items.length)];
  const share=()=>String(draw(101));
  for(let n=0;n<500;n++){
    const jobs=Array.from({length:1+draw(4)},()=>({
      model:pick(models).name,task:pick(tasks),quality:pick(qualities),
      calls:String(1+draw(1000000)),input:String(1+draw(30000)),output:String(draw(3500)),
      easy:share(),batch:share(),hits:share(),peak:share(),prefix:share(),strategy:pick(["auto","retain"])
    }));
    const r=recommend(jobs);
    const base=jobs.reduce((t,j)=>t+estimate(j).monthly,0);
    near(r.saved,r.cache+r.batch+r.modelDelta+r.routing);
    near(r.optimized+r.saved,base);
    near(r.optimized+r.extra,savings(jobs).optimized);
    near(r.contract,r.optimized*.8);
    for(const row of r.rows){
      assert.ok(row.priced.optimized>=0 && row.priced.optimized<=row.current.optimized);
      assert.ok(row.options.every((x,i)=>x.quality.eligible && (!i || row.options[i-1].optimized<=x.optimized+1e-9)));
      if(row.status==="route"){
        near(row.priced.optimized,row.split.hard.optimized+row.split.easy.optimized);
        assert.equal(row.modelDelta,0);
      } else assert.equal(row.routingDelta,0);
    }
  }
});
