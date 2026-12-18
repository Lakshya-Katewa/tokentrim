import {z} from "zod";
import {limit,models,providers,qualities,tasks,type Draft} from "../engine/baseline.ts";

export const providerId = z.enum(providers);
export const modelId = z.enum(models.map(m=>m.name));
export const percent = z.int().min(0).max(100);
export const tokens = z.int().min(0).max(200000);

// Numbers cross the wire. Only the existing editor/engine uses numeric strings.
export const fields = {
  provider:providerId,
  model:modelId,
  monthlyRequests:z.int().min(1).max(1_000_000_000),
  inputTokens:tokens,
  outputTokens:tokens,
  task:z.enum(tasks),
  quality:z.enum(qualities),
  repeatedPrefix:percent,
  batchEligible:percent,
};

type PartialValues = {
  provider:string|null; model:string|null; inputTokens:number|null; outputTokens:number|null;
};

export function checkPairing(value:PartialValues,ctx:z.RefinementCtx) {
  if (value.provider && value.model &&
      !models.some(m=>m.name===value.model && m.provider===value.provider)) {
    ctx.addIssue({code:"custom",path:["model"],message:"Model and billing provider do not match."});
  }
  if (value.inputTokens!==null && value.outputTokens!==null) {
    const total=value.inputTokens+value.outputTokens;
    if (total<1 || total>200000) {
      ctx.addIssue({code:"custom",path:["outputTokens"],message:"Use 1–200,000 combined tokens."});
    }
  }
}

export const reviewedLine = z.strictObject({
  ...fields, cacheHits:percent, easyShare:percent, peakShare:percent,
  strategy:z.enum(["auto","retain"]),
}).superRefine(checkPairing);

export const reviewedWorkloads = z.array(reviewedLine).min(1).max(limit);

export function toDrafts(value:unknown): Draft[] {
  return reviewedWorkloads.parse(value).map(line=>({
    model:line.model, calls:String(line.monthlyRequests), input:String(line.inputTokens),
    output:String(line.outputTokens), task:line.task, quality:line.quality,
    prefix:String(line.repeatedPrefix), batch:String(line.batchEligible),
    hits:String(line.cacheHits), easy:String(line.easyShare), peak:String(line.peakShare),
    strategy:line.strategy,
  }));
}
