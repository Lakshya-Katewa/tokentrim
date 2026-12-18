import {models,tasks,qualities} from "../src/engine/baseline.ts";
import {assess,profiles,pilotChecks,reviewed} from "../src/engine/quality.ts";

const notes=[
  "# Task-specific model tiers", "",
  "Reviewed "+reviewed+". Each row links the evidence used for its six judgments. F = Frontier, B = Balanced, E = Economy, U = Unrated. Unrated covers insufficient evidence or uncertain availability. It never passes a quality floor.", "",
  "Frontier requires explicit top-end positioning or a leading result in the particular task. Balanced indicates a plausible generalist or a supported specialisation. Economy means a bounded pilot. These are engineering judgments, including transfers between related tasks. They do not establish production equivalence. We do not pool scores across suites, prompting setups or inference budgets.", "",
  "A strict filter can return no alternatives, especially for chat, extraction, summaries and grounded QA. Retain the baseline as a cost reference without declaring it compliant. This filter considers task quality only. Verify context, features, latency and accuracy before moving traffic.", "",
  "| Model | Chat | Extraction | Summary | Code | QA | Agents | Evidence and judgment |",
  "|---|---|---|---|---|---|---|---|",
];
for (const {name,provider} of models) {
  const p=profiles[name];
  notes.push("| "+provider+" · "+name+" | "+p.scores.map(t=>t[0]).join(" | ")+" | [Source]("+p.source+") "+p.rationale+" |");
}
notes.push("", "## Quality floors and pilot checks","");
for (const q of qualities) {
  const accepted=tasks.map(task=>models.filter(m=>assess(m.name,task,q).eligible).length);
  notes.push("- "+q+" — eligible model counts in table order: "+accepted.join(", ")+".");
}
notes.push("", "Frontier accepts F. Good enough accepts F or B. Cheapest accepts F, B or E.", "");
tasks.forEach((task,i)=>notes.push("- "+task+" — "+pilotChecks[i]));
console.log(notes.join("\n"));
