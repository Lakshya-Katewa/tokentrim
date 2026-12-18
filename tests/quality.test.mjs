import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {models,tasks,qualities} from "../src/engine/baseline.ts";
import {assess,profiles,tiers,pilotChecks} from "../src/engine/quality.ts";

test("all six columns are aligned with the workload selector",()=>{
  assert.deepEqual(tasks,["Chat","Classification / extraction","Summarisation","Code generation","RAG / Q&A","Agentic / multi-step"]);
  assert.equal(pilotChecks.length,tasks.length);
});
test("every catalog entry has six reviewed tiers and an HTTPS reference",()=>{
  assert.deepEqual(Object.keys(profiles).sort(),models.map(m=>m.name).sort());
  for(const p of Object.values(profiles)){
    assert.equal(p.scores.length,tasks.length);
    assert.ok(p.scores.every(t=>tiers.includes(t)));
    assert.equal(new URL(p.source).protocol,"https:");
    assert.ok(p.rationale.trim());
  }
});
test("quality floors are nested and unrated options never pass",()=>{
  const allowed={Unrated:[false,false,false],Economy:[false,false,true],
    Balanced:[false,true,true],Frontier:[true,true,true]};
  for(const {name} of models) for(const task of tasks){
    const results=qualities.map(q=>assess(name,task,q));
    assert.deepEqual(results.map(r=>r.eligible),allowed[results[0].tier]);
  }
});
test("model strength is task specific",()=>{
  assert.equal(assess("Claude Haiku 5.5",tasks[1],qualities[1]).eligible,true);
  assert.equal(assess("Claude Haiku 5.5",tasks[3],qualities[1]).eligible,false);
});
test("missing inputs, uncertain availability and unknown IDs fail closed",()=>{
  for(const name of ["Kimi K3.1 Pro","unknown","constructor","__proto__"])
    assert.equal(assess(name,tasks[0],qualities[2]).eligible,false);
  assert.equal(assess("Claude Opus 5","unknown",qualities[2]).eligible,false);
  assert.equal(assess("Claude Opus 5",tasks[3],"").eligible,false);
});
test("tier documentation stays synchronized with code",()=>{
  const actual=execFileSync(process.execPath,["--experimental-strip-types","scripts/tiers.mjs"],{encoding:"utf8"});
  assert.equal(actual,readFileSync("MODEL_TIERS.md","utf8"));
});
