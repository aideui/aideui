import assert from "node:assert/strict";
import { act } from "react";
import { AgentSequence, AgentStateMachine, AgentTiming, AgentTree } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(name: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes(name) || b.getAttribute("aria-label") === name);
  assert.ok(el, name);
  return el;
}

test("sequence opens actor and message details including self calls", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentSequence title="Run" participants={[{ id: "p", name: "Lead", model: "M1" }]}
    messages={[{ id: "p", from: "p", to: "p", at: 0, label: "Plan", detail: "Draft", failed: true }]} />));
  await click(button("Lead"));
  assert.match(document.body.textContent!, /M1/);
  await click(button("Plan"));
  assert.match(document.body.textContent!, /Draft/);
  await press(button("Plan"), "Escape");
  assert.doesNotMatch(document.body.textContent!, /Draft/);
});

test("state machine limits decisions to current wait and exposes retry count", async t => {
  const env = setup();
  t.after(env.cleanup);
  const decisions: boolean[] = [];
  const render = (current: string) => act(async () => env.root.render(<AgentStateMachine title="Run"
    current={current} states={["A","B"].map((id, column) => ({ id, label: id, column, row: 0, duration: 500, visits: 2, waiting: true }))}
    transitions={[{ id: "loop", from: "A", to: "A", count: 1, detail: "Again" }]} onDecision={(_, ok) => decisions.push(ok)} />));
  await render("A");
  await click(button("A → A · 1×"));
  assert.match(document.body.textContent!, /Again/);
  await click(button("A"));
  await render("B");
  assert.doesNotMatch(document.body.textContent!, /批准/);
  await click(button("B"));
  await click(button("拒绝"));
  assert.deepEqual(decisions, [false]);
});

test("timing reveals intervals and handoffs only at their timestamps", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (now: number) => act(async () => env.root.render(<AgentTiming title="Run" now={now} duration={5000}
    lanes={[{ id: "a", name: "A", intervals: [] }, { id: "b", name: "B", intervals: [{ id: "t", start: 2000, end: 4000, kind: "tool", label: "Task" }] }]}
    handoffs={[{ id: "1", from: "a", to: "b", at: 2000 }]} />));
  await render(1999);
  assert.equal(document.querySelector("[role=img],button"), null);
  await render(2500);
  assert.ok(document.querySelector("[role=img]"));
  assert.equal(button("Task").style.width, "10%");
  await click(button("Task"));
  assert.match(document.querySelector("[role=tooltip]")!.textContent!, /Task/);
  await render(1000);
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("agent tree opens failed child detail and delegates retry", async t => {
  const env = setup();
  t.after(env.cleanup);
  const results: string[] = [];
  await act(async () => env.root.render(<AgentTree layout="tree" root={{ id: "a", name: "Lead", status: "running", children: [
    { id: "b", name: "Worker", status: "failed", model: "Test", detail: "Timeout" },
  ] }} onAction={(agent, action) => results.push(agent.id + action)} />));
  await click(button("折叠"));
  assert.doesNotMatch(document.body.textContent!, /Worker/);
  await click(button("展开"));
  await click(button("Worker"));
  assert.match(document.body.textContent!, /Timeout/);
  await click(button("重试"));
  assert.deepEqual(results, ["bretry"]);
});
