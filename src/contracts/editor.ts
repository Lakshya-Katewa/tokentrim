import {suggestedEasy,type Draft} from "../engine/baseline.ts";

export const counts = {
  calls:"Monthly API calls", input:"Input tokens / call", output:"Output tokens / call"
};
export const shares = {
  prefix:"Input tokens in a repeated prefix",
  hits:"Expected cache hit rate",
  batch:"Calls that can wait 24 hours",
  easy:"Easy calls eligible for routing",
  peak:"Calls during peak hours"
};
export type ShareKey=keyof typeof shares;
type Field=keyof typeof counts | ShareKey;

// Only strip unambiguous thousands separators. Never turn a decimal into a count.
export function normalizeCount(raw:string) {
  const value=raw.trim();
  return /^\d{1,3}([, \u00a0\u202f])\d{3}(?:\1\d{3})*$/.test(value)
    ? value.replace(/[, \u00a0\u202f]/g,"") : value;
}

export function shareValue(line:Draft,key:ShareKey) {
  return line[key] ?? (key==="easy"?suggestedEasy(line.task):key==="peak"?"100":"0");
}

export function editorErrors(line:Draft) {
  const errors:Partial<Record<Field,string>>={};
  for(const key of Object.keys(counts) as (keyof typeof counts)[]) {
    const value=line[key];
    if(!value) errors[key]=key==="calls"?"Enter monthly calls.":"Enter tokens per call.";
    else if(!/^\d{1,10}$/.test(value)) errors[key]="Use a whole number up to 10 digits.";
    else if(key==="calls" && (+value<1 || +value>1e9)) errors[key]="Use 1 to 1,000,000,000 calls.";
    else if(key!=="calls" && +value>200000) errors[key]="Use at most 200,000 tokens.";
  }
  const total=Number(line.input)+Number(line.output);
  if(!errors.input && !errors.output && (total<1 || total>200000)) {
    errors.input="Use 1 to 200,000 tokens combined.";
    errors.output=errors.input;
  }
  for(const key of Object.keys(shares) as ShareKey[]) {
    const value=shareValue(line,key);
    if(!/^\d{1,3}$/.test(value) || +value>100) errors[key]="Enter a whole percentage from 0 to 100.";
  }
  return errors;
}
