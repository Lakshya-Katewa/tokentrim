import {z} from "zod";
import {checked, models, suggestedEasy, type Draft} from "../engine/baseline.ts";
import {reviewedWorkloads} from "./workload.ts";

export const reportRequest=z.strictObject({
  requestId:z.uuidv4(), version:z.literal(1), catalog:z.iso.date(), workloads:reviewedWorkloads
});

export function reportInput(lines:Draft[]) {
  return {version:1,catalog:checked,workloads:lines.map(line=>({
    provider:models.find(m=>m.name===line.model)?.provider,model:line.model,
    task:line.task,quality:line.quality,monthlyRequests:Number(line.calls),
    inputTokens:Number(line.input),outputTokens:Number(line.output),
    repeatedPrefix:Number(line.prefix),batchEligible:Number(line.batch),
    cacheHits:Number(line.hits??0),easyShare:Number(line.easy??suggestedEasy(line.task)),
    peakShare:Number(line.peak??100),strategy:line.strategy??"auto"
  }))};
}
