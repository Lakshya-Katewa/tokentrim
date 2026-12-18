import {z} from "zod";
import {limit} from "../engine/baseline.ts";
import {fields,checkPairing} from "./workload.ts";

export const intakeRequest=z.strictObject({
  requestId:z.uuidv4(),
  description:z.string().trim().min(1).max(2000),
});

export const fieldNames=Object.keys(fields) as (keyof typeof fields)[];
const fieldName=z.enum(fieldNames);
const extractedShape=z.strictObject({
  provider:fields.provider.nullable(), model:fields.model.nullable(),
  monthlyRequests:fields.monthlyRequests.nullable(),
  inputTokens:fields.inputTokens.nullable(), outputTokens:fields.outputTokens.nullable(),
  task:fields.task.nullable(), quality:fields.quality.nullable(),
  repeatedPrefix:fields.repeatedPrefix.nullable(), batchEligible:fields.batchEligible.nullable(),
  inferredFields:z.array(fieldName).max(fieldNames.length),
  volumeUnit:z.enum(["api_calls","sessions","items","unknown"]),
});

const rawExtraction=z.strictObject({
  workloads:z.array(extractedShape).min(1).max(limit),
});

// Use only the structural schema for generation. Cross-field checks run locally.
const generated=z.toJSONSchema(rawExtraction,{target:"draft-7"});
delete generated.$schema;
export const responseSchema=generated;

const checkedLine=extractedShape.superRefine(checkPairing).superRefine((line,ctx)=>{
  if(new Set(line.inferredFields).size!==line.inferredFields.length ||
      line.inferredFields.some(field=>line[field]===null)){
    ctx.addIssue({code:"custom",path:["inferredFields"],message:"Invalid inferred field list."});
  }
});
export const extraction=z.strictObject({
  workloads:z.array(checkedLine).min(1).max(limit),
});

export function stageExtraction(value:unknown) {
  return extraction.parse(value).workloads.map(line=>{
    const ambiguous=line.volumeUnit!=="api_calls";
    const staged={...line,monthlyRequests:ambiguous ? null : line.monthlyRequests,
      inferredFields:line.inferredFields.filter(f=>!ambiguous || f!=="monthlyRequests")};
    return {
      ...staged,
      missing:fieldNames.filter(field=>staged[field]===null),
      needsCallCount:ambiguous,
    };
  });
}
