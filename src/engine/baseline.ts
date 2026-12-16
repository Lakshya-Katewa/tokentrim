export const source = "https://platform.claude.com/docs/en/about-claude/pricing";
export const checked = "2026-12-16";
export const models = [
  { name: "Claude Opus 5", input: 5, output: 25 },
  { name: "Claude Sonnet 4.6", input: 3, output: 15 },
  { name: "Claude Haiku 4.5", input: 1, output: 5 },
];

export type Workload = { model: string; calls: string; input: string; output: string };
export const example: Workload = {
  model: models[1].name, calls: "100000", input: "2000", output: "500",
};

export function estimate(line: Workload) {
  const model = models.find(item => item.name === line.model);
  if (!model) throw new Error("Select a supported model.");
  const { calls, input, output } = line;
  if (![calls, input, output].every(value => typeof value === "string" && /^\d{1,10}$/.test(value))) {
    throw new Error("Enter whole numbers in all three fields.");
  }
  if (+calls < 1 || +calls > 1e9) throw new Error("Enter 1 to 1 billion monthly calls.");
  if (+input + +output < 1 || +input + +output > 200000)
    throw new Error("Use 1 to 200,000 combined tokens for this standard-rate estimate.");
  const inputCost = +calls * +input * model.input / 1e6;
  const outputCost = +calls * +output * model.output / 1e6;
  return { inputCost, outputCost, monthly: inputCost + outputCost, model };
}
