import assert from "node:assert/strict";
import { act } from "react";
import { BillingSchedule, CostWaterfall, CriticalPath, ExperimentCard, type BillingPhase } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(name: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes(name) || b.getAttribute("aria-label") === name);
  assert.ok(el, name);
  return el;
}

test("billing reconciles the end minimum without inflating the first invoice", async t => {
  const env = setup();
  t.after(env.cleanup);
  const phase: BillingPhase = { start: "2026-01-01", months: 3, discount: 10, minimum: 400, items: [
    { id: "a", name: "A", price: 100, repeat: "monthly", timing: "advance" },
    { id: "b", name: "B", price: 50, repeat: "once", timing: "arrears" },
  ] };
  let next: BillingPhase | undefined;
  await act(async () => env.root.render(<BillingSchedule title="Plan" locale="en" value={phase} onChange={p => { next = p; }} />));
  assert.deepEqual(Array.from(document.querySelectorAll("output"), el => el.textContent), ["$90.00","$400.00"]);
  await click(button("Add product"));
  assert.equal(next?.items.length, 3);
  assert.deepEqual(next?.items.slice(0,2), phase.items);
  assert.equal(next?.discount, 10);
});

test("waterfall switches rank and never counts a child twice", async t => {
  const env = setup();
  t.after(env.cleanup);
  const leaf = { id: "a", name: "Model", cost: 5, input: 2, output: 0, duration: 100, kind: "model" as const };
  await act(async () => env.root.render(<CostWaterfall title="Run" motion="none" steps={[leaf,
    { ...leaf, id: "b", name: "Worker", cost: 2, input: 20, kind: "agent", children: [{ ...leaf, id: "c", name: "Call", cost: 2, input: 20 }] },
  ]} />));
  const stats = () => Array.from(document.querySelectorAll("dd"), el => el.textContent);
  assert.deepEqual(stats(), ["$7.00","22","Model · $5.00"]);
  await click(button("Tokens"));
  await click(button("Worker"));
  assert.deepEqual(stats(), ["$7.00","22","Worker · 20"]);
  assert.doesNotMatch(document.body.textContent!, /Call/);
});

test("critical branches share ties, respect slack and reject invalid graphs", async t => {
  const env = setup();
  t.after(env.cleanup);
  const span = { id: "a", label: "A", agent: "QA", duration: 3000 };
  const render = (after: string[]) => act(async () => env.root.render(<CriticalPath title="Run" spans={[
    { ...span, id: "c", label: "C", after }, span, { ...span, id: "b", label: "B", duration: 2000 },
  ]} />));
  await render(["a","b"]);
  const sliders = () => document.querySelectorAll("[role=slider]");
  await press(sliders()[1], "ArrowLeft");
  assert.match(document.querySelector("output")!.textContent!, /3 · 5.0 秒/);
  await press(sliders()[1], "ArrowLeft");
  assert.match(document.querySelector("output")!.textContent!, /2 · 5.0 秒/);
  await click(button("重置"));
  assert.match(document.querySelector("output")!.textContent!, /6.0 秒/);
  for (const invalid of ["missing","c"]) {
    await render([invalid]);
    assert.ok(document.querySelector("[role=alert]"));
  }
});

test("experiment compares a lower target and lets the user select any variant", async t => {
  const env = setup();
  t.after(env.cleanup);
  let winner = "";
  await act(async () => env.root.render(<ExperimentCard title="Test" metrics={[{ id: "x", label: "Rate", lowerIsBetter: true }, { id: "y", label: "Revenue" }]}
    variants={[{ id: "A", label: "First", values: { x: 10, y: 10 } }, { id: "B", label: "Second", values: { x: 8, y: 8 } }]}
    onWinnerChange={id => { winner = id; }} />));
  assert.match(button("Test").textContent!, /B · -20%/);
  await click(button("Test"));
  await click(button("Revenue"));
  assert.match(button("Test").textContent!, /A · 0%/);
  await click(button("Rate"));
  await click(button("First"));
  assert.equal(winner, "A");
  await press(button("First"), "Escape");
  assert.equal(button("Test").getAttribute("aria-expanded"), "false");
});
