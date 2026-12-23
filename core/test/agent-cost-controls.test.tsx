import assert from "node:assert/strict";
import { act, useState } from "react";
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
  await click(document.querySelector<HTMLButtonElement>('button[aria-label="Worker"]')!);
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

test("billing catalog inserts the selected product and exposes duration choices", async t => {
  const env = setup();
  t.after(env.cleanup);
  const phase: BillingPhase = { start: "2026-01-31", months: 1, items: [] };
  let next: BillingPhase | undefined;
  await act(async () => env.root.render(<BillingSchedule title="Plan" locale="en" value={phase} onChange={p => { next = p; }}
    catalog={[{ name: "Workspace", price: 99, repeat: "monthly", timing: "advance" }]} />));
  assert.match(document.body.textContent!, /28 Feb 2026/);
  await click(button("Add product"));
  const option = document.querySelector('[role="option"]');
  assert.equal(option?.textContent, "Workspace");
  await click(option!);
  assert.equal(next?.items[0]?.price, 99);
  await click(button("1 month"));
  const month = Array.from(document.querySelectorAll('[role="option"]')).find(el => el.textContent === "3 months");
  assert.ok(month);
  await click(month);
  assert.equal(next?.months, 3);
});

test("critical lanes preserve waits, serialize spans and support keyboard navigation", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<CriticalPath title="test" lanes step={500} spans={[
    { id: "a", label: "A", agent: "one", duration: 2000 },
    { id: "b", label: "B", agent: "one", duration: 3000, wait: 1000 },
    { id: "c", label: "C", agent: "two", duration: 1000, after: ["b"] },
  ]} />));
  const list = document.querySelectorAll<HTMLElement>("[role=slider]");
  assert.match(document.querySelector("output")!.textContent!, /6.0 秒 \/ 7.0 秒/);
  await press(list[0], "ArrowRight");
  assert.equal(document.activeElement, list[1]);
  await act(async () => { list[1].dispatchEvent(new KeyboardEvent("keydown", { bubbles:true, key:"ArrowLeft", shiftKey:true })); });
  assert.match(document.querySelector("output")!.textContent!, /6.5 秒/);
  await press(list[1],"r");
  assert.equal(list[1].getAttribute("aria-valuenow"),"3000");
});

test("run order, credits, failed steps and single expanded detail", async t => {
  const env = setup();
  t.after(env.cleanup);
  const entry = { id: "a", name: "Start", kind: "model" as const, cost: .1, duration: 800, input: 200, output: 50 };
  await act(async () => env.root.render(<CostWaterfall title="Run" order="run" motion="none" steps={[
    entry, { ...entry, id: "b", name: "Credit", cost: -.05, error: "Refunded" },
    { ...entry, id: "c", name: "Finish", cost: .4, response: "Result" },
  ]} />));
  const rows = document.querySelectorAll<HTMLElement>("[role=treeitem]");
  assert.equal(document.querySelector("dd")!.textContent, "$0.45");
  const credit = rows[1].querySelector<HTMLElement>("[data-cost-bar]")!;
  assert.ok(Math.abs(parseFloat(credit.style.left)-100/9) < .01);
  assert.ok(Math.abs(parseFloat(credit.style.width)-100/9) < .01);
  assert.match(rows[0].ariaLabel!, /Start/);
  await press(rows[0],"ArrowDown");
  assert.equal(document.activeElement,rows[1]);
  await press(rows[1],"Enter");
  assert.match(rows[1].textContent!, /Refunded/);
  await press(rows[1],"End");
  await press(rows[2],"Enter");
  assert.match(rows[2].textContent!, /Result/);
  assert.doesNotMatch(rows[1].textContent!, /Refunded/);
  await press(rows[2],"Escape");
  assert.doesNotMatch(rows[2].textContent!, /Result/);
});

test("experiment switches metrics with wraparound and clears a chosen variant", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: string[] = [];
  await act(async () => env.root.render(<ExperimentCard title="Trial" defaultOpen locale="en"
    metrics={[{ id: "x", label: "Rate" }, { id: "y", label: "Bounce", lowerIsBetter: true }]}
    variants={[{id:"A",label:"Alpha",values:{x:10,y:12}},{id:"B",label:"Beta",values:{x:8,y:6}}]}
    onWinnerChange={id => changes.push(id)} onClearWinner={() => changes.push("undo")}
    action={{ label:"Apply",onClick:variant => changes.push(variant.label) }}/>));
  await press(button("Rate"),"ArrowLeft");
  assert.equal(document.activeElement,button("Bounce"));
  assert.match(button("Trial").textContent!,/B · -50%/);
  await click(button("Beta"));
  await click(button("Apply"));
  await click(button("Beta"));
  assert.deepEqual(changes,["B","Beta","undo"]);
  assert.equal(button("Beta").getAttribute("aria-checked"),"false");
});

test("billing restores focus when a product or adjustment is removed", async t => {
  const env=setup();
  t.after(env.cleanup);
  function Demo() {
    const [value,set]=useState<BillingPhase>({ start:"2026-01-01", months:"milestone", discount:10, minimum:6000, items:[
      {id:"setup",name:"初始化",price:4999,repeat:"once",timing:"advance"},
      {id:"extra",name:"附加",price:0,repeat:"monthly",timing:"advance"},
    ]});
    return <BillingSchedule motion="none" title="创建计费计划" value={value} onChange={set} />;
  }
  await act(async()=>env.root.render(<Demo/>));
  assert.equal(document.querySelector("section")?.dataset.motion,"none");
  const totals=()=>Array.from(document.querySelectorAll("output"),el=>el.textContent);
  assert.deepEqual(totals(),["US$4,499.10","US$6,000.00"]);
  await click(button("移除最低承诺"));
  assert.equal(document.activeElement,button("添加最低承诺"));
  await click(button("移除折扣 (%)"));
  assert.equal(document.activeElement,button("添加折扣"));
  assert.deepEqual(totals(),["US$4,999.00","US$4,999.00"]);
  await click(button("删除产品 1"));
  assert.equal(document.activeElement?.getAttribute("aria-label"),"产品 1");
  await click(button("删除产品 1"));
  assert.equal(document.activeElement,button("添加产品"));
});
