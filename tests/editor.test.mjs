import assert from "node:assert/strict";
import test from "node:test";
import {sample,summarize} from "../src/engine/baseline.ts";
import {editorErrors,normalizeCount,shareValue} from "../src/contracts/editor.ts";

test("normalize grouped counts without turning decimals into larger integers",()=>{
  for(const value of ["40,000","40 000","40\u202f000"," 40000 "]) assert.equal(normalizeCount(value),"40000");
  for(const value of ["4,00","40.5","12,345 678","1e5","-1"]) assert.equal(normalizeCount(value),value);
});
test("editor and calculator agree on valid calls, combined tokens and percentage bounds",()=>{
  for(const patch of [{},{calls:""},{calls:"0"},{calls:"1000000000"},{calls:"1000000001"},
    {input:"0",output:"0"},{input:"0",output:"200000"},{output:"199999"},
    {input:"1.5"},{prefix:"-1"},{hits:""},{batch:"101"},{easy:"100"},{peak:"120"}]){
    const line={...sample,...patch};
    assert.equal(Object.keys(editorErrors(line)).length===0,!!summarize([line]).total,JSON.stringify(patch));
  }
});
test("keep explicit zero routing and distinguish missing values from zero",()=>{
  const line={...sample,task:"Classification / extraction"};
  assert.equal(shareValue(line,"easy"),"20");
  assert.equal(shareValue({...line,easy:"0"},"easy"),"0");
  assert.deepEqual(Object.keys(editorErrors({...line,input:"",output:"0"})),["input"]);
  assert.deepEqual(Object.keys(editorErrors({...line,input:"0",output:"0"})),["input","output"]);
});
