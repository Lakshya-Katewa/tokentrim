import test from "node:test";
import assert from "node:assert/strict";
import { estimate, example, models } from "../src/engine/baseline.ts";

test("prices input and output per million", () => {
  const result = estimate(example);
  assert.equal(result.inputCost, 600);
  assert.equal(result.outputCost, 750);
  assert.equal(result.monthly, 1350);
});
test("recalculates on model change", () =>
  assert.equal(estimate({...example, model: models[2].name}).monthly, 450));
test("keeps sub-cent amounts", () =>
  assert.equal(estimate({...example, calls:"1", input:"1", output:"0"}).monthly, 0.000003));
test("rejects unsupported models", () => assert.throws(() => estimate({...example, model:"unknown"})));
test("rejects empty, fractional, negative or excessive usage", () => {
  for (const change of [{calls:"0"}, {input:""}, {output:"-2"}, {calls:"2.5"}, {input:"200001"}, {input:"0",output:"0"}])
    assert.throws(() => estimate({...example, ...change}));
});
