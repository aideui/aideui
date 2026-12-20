import assert from "node:assert/strict";
import { act } from "react";
import { AgentFlameGraph, AgentMetroMap, AgentOverlapMap, AgentQueue } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(name: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent === name || b.getAttribute("aria-label") === name);
  assert.ok(el, name);
  return el;
}

test("flame switches inclusive widths, zooms and retries only the selected span", async t => {
  const env = setup();
  t.after(env.cleanup);
  let retry = "";
  const child = { id: "a", label: "A", failed: true, ms: 5, tokens: 10, cost: 1 };
  await act(async () => env.root.render(<AgentFlameGraph title="Run" root={{ id: "root", label: "Run", ms: 10, tokens: 10, cost: 4, children: [child] }} onRetry={s => { retry = s.id; }} />));
  assert.equal(button("A").style.width, "50%");
  await click(button("费用"));
  assert.equal(button("A").style.width, "25%");
  await click(button("A"));
  await click(button("重试"));
  assert.equal(retry, "a");
  await click(button("Run"));
  assert.doesNotMatch(document.body.textContent!, /重试/);
});

test("metro shares a station, respects reduced motion and sends both decisions", async t => {
  const env = setup();
  t.after(env.cleanup);
  const decisions: boolean[] = [];
  await act(async () => env.root.render(<AgentMetroMap title="Run" motion="none"
    stops={[{ id: "a", label: "A", x: 10, y: 40 }, { id: "b", label: "B", x: 50, y: 50, status: "waiting" }]}
    lines={["L1","L2"].map(id => ({ id, label: id, running: true, stops: ["a","b"] }))}
    onDecision={(_, ok) => decisions.push(ok)} />));
  assert.equal(document.querySelector("animateMotion"), null);
  await click(button("B"));
  assert.match(document.body.textContent!, /L1 · L2/);
  await click(button("拒绝"));
  await click(button("批准"));
  assert.deepEqual(decisions, [false, true]);
});

test("overlap prioritizes decisions and closes details on escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentOverlapMap title="Team" agents={[{ id: "a", name: "A", model: "M", side: "left" }]}
    conflicts={[{ id: "i", label: "Info", agents: ["a"], detail: "Note", severity: "info" },
      { id: "d", label: "Decide", agents: ["a"], detail: "Merge", severity: "decision" }]} />));
  assert.equal(document.querySelector("button"), button("Decide"));
  await click(button("Decide"));
  assert.match(document.body.textContent!, /Merge/);
  await press(button("Decide"), "Escape");
  assert.doesNotMatch(document.body.textContent!, /Merge/);
});

test("queue sorts urgent jobs first, pins changes and bounds workers", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (finished: boolean) => act(async () => env.root.render(<AgentQueue title="Jobs" motion="none"
    jobs={[{ id: "1", title: "Normal", status: "waiting" }, { id: "2", title: "High", high: true, status: finished ? "done" : "waiting" }]}
    workers={1} onWorkersChange={() => {}} paused onPausedChange={() => {}} depth={[1,2]} throughput={1} waitP95={2} />));
  await render(false);
  assert.ok(button("减少工作位").disabled);
  assert.equal(document.querySelector("button[aria-pressed]"), button("High · 排队"));
  await click(button("High · 排队"));
  await render(true);
  assert.match(document.body.textContent!, /High · 完成/);
});
