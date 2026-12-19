import test from "node:test";
import assert from "node:assert/strict";
import {estimate,models,sample,selectModel,qualities,tasks} from "../src/engine/baseline.ts";
import {assess} from "../src/engine/quality.ts";
import {recommend} from "../src/engine/recommend.ts";
import {savings} from "../src/engine/savings.ts";

// Independent rate-card transcription, cents per million tokens, 2026-12-19.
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

// Published USD per million tokens, independent of the pricing rule multipliers.
// Each entry gives the minimum eligible prefix, write rate and read rate.
// A minimum of 1 represents measured eligible tokens without a published floor.
const cacheCards = {
  "Claude Opus 5":[512,6.25,.50], "Claude Sonnet 4.6":[1024,3.75,.30],
  "Claude Haiku 4.5":[4096,1.25,.10], "Claude Fable 5.2":[512,10,.20],
  "Claude Sonnet 5.5":[512,2.50,.10], "Claude Haiku 5.5":[512,.125,.01],
  "gpt-6.3-astra":[1024,10,.40], "gpt-6.2-sol":[1024,2.50,.10],
  "gpt-6.1-terra":[1024,1.25,.05], "gpt-6-luna":[1024,.125,.01],
  "Gemini 4 Carbon":[4096,4,.20], "Gemini 4 Neon":[4096,3,.15],
  "Mistral Large 4":[64,.70,.07],
  "deepseek-v4-pro":[1,1.32,.044], "deepseek-flash":[1,.30,.006],
  "DeepSeek V4 Pro (DeepInfra)":[1,1.30,.10], "DeepSeek V3.2":[1,.26,.13],
  "DeepSeek V4 Flash 0731":[1,.06,.015],
  "Kimi K3.1 Pro":[1,2,.20], "Muse Spark Open 816B A42B":[1,1.25,.15],
};

test("cache costs reconcile with 800k reads and 200k writes at each eligibility boundary",()=>{
  for(const model of Object.keys(cards)){
    const [minimum,write,read]=cacheCards[model]??[4096];
    const job={...sample,model,calls:"1000000",output:"1",prefix:"100",hits:"80",batch:"0"};
    const quote=input=>savings([{...job,input:String(input)}]);
    assert.equal(quote(minimum-1).cache,0,model);
    const result=quote(minimum);
    if(!cacheCards[model]) assert.equal(result.cache,0,model);
    else near(result.optimized,minimum*(.8*read+.2*write)+cards[model][1]/100);
  }
});

test("long Haiku prompts and blended direct DeepSeek calls use the correct read and miss prices",()=>{
  const job={...sample,calls:"1000000",output:"0",prefix:"100",hits:"80",batch:"0"};
  near(savings([{...job,model:"Claude Haiku 5.5",input:"100001"}]).optimized,100001*(.8*.05+.2*.625));
  near(savings([{...job,model:"deepseek-v4-pro",input:"500",peak:"40"}]).optimized,
    500*(.8*(.4*.044+.6*.022)+.2*(.4*1.32+.6*.66)));
});

test("batch rates apply to both token directions only on eligible providers",()=>{
  for(const {name:model,provider} of models){
    const [input,output]=cards[model];
    const job={...sample,model,calls:"1000000",input:"3",output:"7",batch:"100",hits:"0"};
    const factor=["Anthropic","OpenAI","Google","Mistral"].includes(provider) ? 0.5 : 1;
    near(savings([job]).optimized,(3*input+7*output)*factor/100);
  }
});

test("report serialization preserves calculator results across models, tasks and quality levels",async()=>{
  const {reportInput,reportRequest}=await import("../src/contracts/report.ts");
  const {buildReport}=await import("../src/server/reports.ts");
  const scenarios=[
    ["1","0","1","100","auto"], ["7","2048","512","0","retain"], ["99999","4096","4096","43","auto"],
    ["1000000000","100001","0","50","retain"], ["500","200000","0","90","auto"],
  ];
  function check(lines){
    const input=reportRequest.parse({...reportInput(lines),requestId:crypto.randomUUID()});
    const snapshot=buildReport(input);
    assert.deepEqual(snapshot.plan,recommend(lines));
    near(snapshot.baseline,lines.reduce((sum,line)=>sum+estimate(line).monthly,0));
    near(snapshot.sameModel,savings(lines).optimized);
  }
  const group=[];
  for(const {name:model} of models) for(const task of tasks) for(const quality of qualities){
    for(const [calls,input,output,batch,strategy] of scenarios){
      const line={...sample,model,task,quality,calls,input,output,batch,
        strategy,prefix:"100",hits:"98",peak:"0",easy:"40"};
      check([line]);
      group.push(line);
      if(group.length===10) check(group.splice(0));
    }
  }
  if(group.length) check(group);
});
