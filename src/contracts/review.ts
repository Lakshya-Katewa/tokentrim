import {fieldNames, stageExtraction} from "./intake.ts";
import {normalizeCount} from "./editor.ts";
import {reviewedLine} from "./workload.ts";

type Field = typeof fieldNames[number];
export type Card = {
  id:number;
  original:ReturnType<typeof stageExtraction>[number];
  values:Record<Field,string>;
  edited:Partial<Record<Field,boolean>>;
};

// Recompute missing fields and ambiguous volume from the wire data.
export function cardsFrom(data:unknown):Card[] {
  const payload = structuredClone(data) as {workloads:Record<string,unknown>[]};
  for(const line of payload.workloads) {
    delete line.missing;
    delete line.needsCallCount;
  }
  return stageExtraction(payload).map((original,id)=>({
    id,original,edited:{},
    values:Object.fromEntries(fieldNames.map(key=>[key,String(original[key]??"")])) as Card["values"]
  }));
}

export function editCard(card:Card,key:Field,value:string):Card {
  const isCount=key==="monthlyRequests" || key==="inputTokens" || key==="outputTokens";
  const values={...card.values,[key]:isCount?normalizeCount(value):value};
  const edited={...card.edited,[key]:true};
  if(key==="provider") {
    values.model="";
    edited.model=true;
  }
  return {...card,values,edited};
}

export function validateCard({values}:Card) {
  const integer=(text:string)=>/^\d+$/.test(text) ? Number(text) : null;
  return reviewedLine.safeParse({...values,
    monthlyRequests:integer(values.monthlyRequests),inputTokens:integer(values.inputTokens),
    outputTokens:integer(values.outputTokens),repeatedPrefix:integer(values.repeatedPrefix),
    batchEligible:integer(values.batchEligible),cacheHits:0,easyShare:0,peakShare:100,strategy:"auto"
  });
}

export function inspectCard(card:Card) {
  const result=validateCard(card);
  const fields=fieldNames.map(key=>{
    const value=card.values[key];
    const issue=result.error?.issues.find(item=>item.path[0]===key);
    const badge=!value?"Missing":issue?"Invalid":card.edited[key]?"Edited":
      card.original.inferredFields.includes(key)?"Estimated":"Stated";
    const problem=badge==="Missing" || badge==="Invalid";
    return {key,value,badge,problem,issue};
  });
  return {result,fields,problems:fields.filter(f=>f.problem).length,
    estimates:fields.filter(f=>f.badge==="Estimated").length};
}
