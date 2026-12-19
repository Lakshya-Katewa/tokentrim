import type {StoredPlan} from "../server/reports.ts";
import {usd} from "./money.ts";

type Row=StoredPlan["rows"][number];

export const decisionLabels={
  switch:"Pilot a switch",keep:"Keep current model",retain:"Retain current model",
  route:"Pilot a split",review:"Check model limits",conflict:"Review cost and quality",
  blocked:"Check quality requirement",unmatched:"No qualifying model"
} satisfies Record<Row["status"],string>;

export function optionLabel(row:Row,option:Row["current"]) {
  if(row.status==="switch" && option.name===row.chosen.name) return "Recommended";
  if(row.status==="keep" && option.current) return "Keep current";
  if(row.status==="route" && option.name===row.split?.easy.name) return "Easy calls only";
  if(row.status==="route" && option.current) return "Difficult calls";
  if(option.current) return "Current";
  return null;
}

export function costDifference(current:number,alternative:number) {
  const difference=current-alternative;
  if(Math.abs(difference)<=1e-9) return "Same cost";
  return usd(Math.abs(difference))+(difference>0?" less":" more");
}
